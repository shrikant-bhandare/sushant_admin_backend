/**
 * Inventory Monitoring Routes
 * 
 * Routes for monitoring inventory, checking low stock,
 * and managing inventory notifications.
 */

const express = require('express');
const router = express.Router();
const InventoryMonitoringService = require('../services/inventoryMonitoringService');
const { verifyAccessToken } = require('../middlewares/verifyToken');

// All routes require authentication
router.use(verifyAccessToken());

// Manual inventory check endpoint
router.post('/check-low-stock', async (req, res) => {
  try {
    const result = await InventoryMonitoringService.checkLowStock();
    
    res.json({
      success: true,
      message: `Low stock check completed. ${result.alertsSent} alerts sent.`,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check low stock',
      error: error.message
    });
  }
});

// Get inventory statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await InventoryMonitoringService.getInventoryStats();
    
    if (!stats) {
      return res.status(500).json({
        success: false,
        message: 'Failed to get inventory statistics'
      });
    }
    
    res.json({
      success: true,
      message: 'Inventory statistics retrieved successfully',
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get inventory statistics',
      error: error.message
    });
  }
});

// Get parts needing restock
router.get('/restock-needed', async (req, res) => {
  try {
    const parts = await InventoryMonitoringService.getPartsNeedingRestock();
    
    res.json({
      success: true,
      message: 'Parts needing restock retrieved successfully',
      data: {
        count: parts.length,
        parts: parts
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get parts needing restock',
      error: error.message
    });
  }
});

// Inventory dashboard endpoint - comprehensive overview
router.get('/dashboard', async (req, res) => {
  try {
    const [stats, partsNeedingRestock] = await Promise.all([
      InventoryMonitoringService.getInventoryStats(),
      InventoryMonitoringService.getPartsNeedingRestock()
    ]);
    
    const dashboard = {
      overview: stats,
      alerts: {
        lowStockCount: stats?.lowStock || 0,
        outOfStockCount: stats?.outOfStock || 0,
        criticalParts: partsNeedingRestock.filter(part => part.currentStock === 0),
        warningParts: partsNeedingRestock.filter(part => part.currentStock > 0)
      },
      recentActivity: {
        lastCheck: new Date().toISOString(),
        partsNeedingAttention: partsNeedingRestock.length
      }
    };
    
    res.json({
      success: true,
      message: 'Inventory dashboard data retrieved successfully',
      data: dashboard
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get inventory dashboard data',
      error: error.message
    });
  }
});

module.exports = router;
