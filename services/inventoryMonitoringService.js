/**
 * Inventory Monitoring Service
 * 
 * This service monitors inventory levels and sends notifications
 * for low stock, stock updates, and other inventory events.
 */

const Part = require('../models/Part');
const { sendLowStockAlert } = require('../utils/notificationUtils');

class InventoryMonitoringService {
  
  // Check all parts for low stock and send alerts
  static async checkLowStock() {
    try {
      console.log('🔍 Checking inventory for low stock...');
      
      const parts = await Part.find({}).populate('deviceType deviceModel partType');
      let lowStockCount = 0;
      
      for (const part of parts) {
        const minStock = part.minStock || 10; // Default minimum stock is 10
        
        if (part.stock <= minStock && part.stock > 0) {
          // Send low stock alert
          await sendLowStockAlert(
            {
              partName: part.name,
              currentStock: part.stock,
              minStock: minStock,
              partId: part._id
            },
            {
              userId: null,
              userName: 'Inventory Monitor',
              userRole: 'system'
            }
          );
          
          lowStockCount++;
          console.log(`📦 Low stock alert sent for: ${part.name} (${part.stock} remaining)`);
        }
      }
      
      console.log(`✅ Low stock check completed. ${lowStockCount} alerts sent.`);
      return { success: true, alertsSent: lowStockCount };
      
    } catch (error) {
      console.error('❌ Error checking low stock:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Get inventory statistics
  static async getInventoryStats() {
    try {
      const totalParts = await Part.countDocuments({});
      const outOfStock = await Part.countDocuments({ stock: 0 });
      const lowStock = await Part.countDocuments({
        $expr: { $lte: ["$stock", "$minStock"] },
        stock: { $gt: 0 }
      });
      const healthyStock = totalParts - outOfStock - lowStock;
      
      return {
        totalParts,
        outOfStock,
        lowStock,
        healthyStock,
        lowStockPercentage: totalParts > 0 ? ((lowStock / totalParts) * 100).toFixed(2) : 0
      };
    } catch (error) {
      console.error('Error getting inventory stats:', error);
      return null;
    }
  }
  
  // Monitor and update part stock when it changes
  static async monitorPartStockChange(partId, oldStock, newStock, updatedBy) {
    try {
      const part = await Part.findById(partId);
      if (!part) return;
      
      const minStock = part.minStock || 10;
      
      // Check if stock went below minimum threshold
      if (oldStock > minStock && newStock <= minStock) {
        await sendLowStockAlert(
          {
            partName: part.name,
            currentStock: newStock,
            minStock: minStock,
            partId: part._id
          },
          updatedBy
        );
      }
      
    } catch (error) {
      console.error('Error monitoring part stock change:', error);
    }
  }
  
  // Get parts that need restocking
  static async getPartsNeedingRestock() {
    try {
      const parts = await Part.find({
        $expr: { $lte: ["$stock", "$minStock"] }
      })
      .populate('deviceType deviceModel partType')
      .sort({ stock: 1 }); // Sort by lowest stock first
      
      return parts.map(part => ({
        id: part._id,
        name: part.name,
        currentStock: part.stock,
        minStock: part.minStock || 10,
        deficit: (part.minStock || 10) - part.stock,
        deviceType: part.deviceType?.name,
        deviceModel: part.deviceModel?.name,
        partType: part.partType?.type,
        price: part.price
      }));
      
    } catch (error) {
      console.error('Error getting parts needing restock:', error);
      return [];
    }
  }
  
  // Schedule regular inventory checks (to be called by a cron job)
  static scheduleInventoryCheck() {
    // Check every hour during business hours (9 AM to 6 PM)
    const checkInterval = 60 * 60 * 1000; // 1 hour in milliseconds
    
    setInterval(async () => {
      const currentHour = new Date().getHours();
      
      // Only check during business hours (9 AM to 6 PM)
      if (currentHour >= 9 && currentHour <= 18) {
        await this.checkLowStock();
      }
    }, checkInterval);
    
    console.log('📅 Inventory monitoring scheduled - checking every hour during business hours');
  }
}

module.exports = InventoryMonitoringService;
