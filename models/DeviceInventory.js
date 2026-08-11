const admin = require('firebase-admin');
const db = admin.firestore();

class DeviceInventory {
  constructor() {
    this.collection = db.collection('device-inventory');
  }

  // Create new device for sale/exchange
  async create(deviceData) {
    try {
      const docRef = await this.collection.add({
        ...deviceData,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      const doc = await docRef.get();
      return {
        id: doc.id,
        ...doc.data()
      };
    } catch (error) {
      console.error('Error creating device:', error);
      throw error;
    }
  }

  // Get all devices with filtering
  async getAll(filters = {}) {
    try {
      let query = this.collection;

      // Apply filters
      if (filters.category) {
        query = query.where('category', '==', filters.category);
      }
      if (filters.brand) {
        query = query.where('brand', '==', filters.brand);
      }
      if (filters.status) {
        query = query.where('status', '==', filters.status);
      }
      if (filters.condition) {
        query = query.where('condition', '==', filters.condition);
      }
      if (filters.priceMin) {
        query = query.where('price', '>=', parseFloat(filters.priceMin));
      }
      if (filters.priceMax) {
        query = query.where('price', '<=', parseFloat(filters.priceMax));
      }

      // Apply date range filters
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        query = query.where('createdAt', '>=', fromDate);
      }
      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        toDate.setHours(23, 59, 59, 999);
        query = query.where('createdAt', '<=', toDate);
      }

      // Order by creation date
      query = query.orderBy('createdAt', 'desc');

      const snapshot = await query.get();
      const devices = [];

      snapshot.forEach(doc => {
        devices.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return devices;
    } catch (error) {
      console.error('Error getting devices:', error);
      throw error;
    }
  }

  // Get device by ID
  async getById(id) {
    try {
      const doc = await this.collection.doc(id).get();
      
      if (!doc.exists) {
        return null;
      }

      return {
        id: doc.id,
        ...doc.data()
      };
    } catch (error) {
      console.error('Error getting device by ID:', error);
      throw error;
    }
  }

  // Update device
  async updateById(id, updateData) {
    try {
      await this.collection.doc(id).update({
        ...updateData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return await this.getById(id);
    } catch (error) {
      console.error('Error updating device:', error);
      throw error;
    }
  }

  // Update device status
  async updateStatus(id, status, notes = '') {
    try {
      await this.collection.doc(id).update({
        status,
        statusNotes: notes,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return await this.getById(id);
    } catch (error) {
      console.error('Error updating device status:', error);
      throw error;
    }
  }

  // Delete device
  async deleteById(id) {
    try {
      await this.collection.doc(id).delete();
      return { success: true, id };
    } catch (error) {
      console.error('Error deleting device:', error);
      throw error;
    }
  }

  // Get featured devices for homepage
  async getFeatured(limit = 8) {
    try {
      const snapshot = await this.collection
        .where('status', '==', 'active')
        .where('featured', '==', true)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      const devices = [];
      snapshot.forEach(doc => {
        devices.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return devices;
    } catch (error) {
      console.error('Error getting featured devices:', error);
      throw error;
    }
  }

  // Get devices by category for sale page
  async getByCategory(category, limit = 20) {
    try {
      const snapshot = await this.collection
        .where('category', '==', category)
        .where('status', '==', 'active')
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      const devices = [];
      snapshot.forEach(doc => {
        devices.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return devices;
    } catch (error) {
      console.error('Error getting devices by category:', error);
      throw error;
    }
  }

  // Search devices
  async search(searchTerm, category = null) {
    try {
      let query = this.collection.where('status', '==', 'active');
      
      if (category) {
        query = query.where('category', '==', category);
      }

      const snapshot = await query.get();
      const devices = [];

      snapshot.forEach(doc => {
        const data = doc.data();
        const searchableText = `${data.brand} ${data.model} ${data.variant} ${data.description}`.toLowerCase();
        
        if (searchableText.includes(searchTerm.toLowerCase())) {
          devices.push({
            id: doc.id,
            ...data
          });
        }
      });

      return devices;
    } catch (error) {
      console.error('Error searching devices:', error);
      throw error;
    }
  }

  // Get statistics
  async getStatistics() {
    try {
      const snapshot = await this.collection.get();
      const stats = {
        totalDevices: 0,
        activeCount: 0,
        soldCount: 0,
        inactiveCount: 0,
        categoryBreakdown: {},
        brandBreakdown: {},
        conditionBreakdown: {},
        averagePrice: 0,
        totalValue: 0
      };

      let totalPrice = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        stats.totalDevices++;

        // Status breakdown
        if (data.status === 'active') stats.activeCount++;
        else if (data.status === 'sold') stats.soldCount++;
        else if (data.status === 'inactive') stats.inactiveCount++;

        // Category breakdown
        if (data.category) {
          stats.categoryBreakdown[data.category] = (stats.categoryBreakdown[data.category] || 0) + 1;
        }

        // Brand breakdown
        if (data.brand) {
          stats.brandBreakdown[data.brand] = (stats.brandBreakdown[data.brand] || 0) + 1;
        }

        // Condition breakdown
        if (data.condition) {
          stats.conditionBreakdown[data.condition] = (stats.conditionBreakdown[data.condition] || 0) + 1;
        }

        // Price calculations
        if (data.price && data.status !== 'sold') {
          totalPrice += data.price;
          stats.totalValue += data.price;
        }
      });

      // Calculate average price for active devices
      const activeDevices = stats.activeCount + stats.inactiveCount;
      stats.averagePrice = activeDevices > 0 ? totalPrice / activeDevices : 0;

      return stats;
    } catch (error) {
      console.error('Error getting statistics:', error);
      throw error;
    }
  }

  // Bulk update devices
  async bulkUpdate(deviceIds, updateData) {
    try {
      const batch = db.batch();

      deviceIds.forEach(id => {
        const deviceRef = this.collection.doc(id);
        batch.update(deviceRef, {
          ...updateData,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      });

      await batch.commit();
      return { success: true, updatedCount: deviceIds.length };
    } catch (error) {
      console.error('Error bulk updating devices:', error);
      throw error;
    }
  }

  // Get recommended devices based on current device
  async getRecommended(currentDeviceId, limit = 4) {
    try {
      const currentDevice = await this.getById(currentDeviceId);
      if (!currentDevice) return [];

      const snapshot = await this.collection
        .where('status', '==', 'active')
        .where('brand', '==', currentDevice.brand)
        .where('category', '==', currentDevice.category)
        .limit(limit + 1) // +1 to exclude current device
        .get();

      const devices = [];
      snapshot.forEach(doc => {
        if (doc.id !== currentDeviceId) {
          devices.push({
            id: doc.id,
            ...doc.data()
          });
        }
      });

      return devices.slice(0, limit);
    } catch (error) {
      console.error('Error getting recommended devices:', error);
      throw error;
    }
  }
}

module.exports = new DeviceInventory();