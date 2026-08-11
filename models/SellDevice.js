const admin = require('firebase-admin');
const db = admin.firestore();

class SellDevice {
  constructor(data) {
    this.brand = data.brand;
    this.model = data.model;
    this.variant = data.variant;
    this.storage = data.storage;
    this.color = data.color;
    this.condition = data.condition;
    this.ageInMonths = data.ageInMonths;
    this.originalPrice = data.originalPrice;
    this.expectedPrice = data.expectedPrice;
    this.hasBox = data.hasBox;
    this.hasCharger = data.hasCharger;
    this.hasEarphones = data.hasEarphones;
    this.hasWarranty = data.hasWarranty;
    this.warrantyMonths = data.warrantyMonths;
    this.issues = data.issues || [];
    this.description = data.description;
    this.sellerInfo = data.sellerInfo;
    this.status = data.status || 'pending'; // pending, reviewed, quoted, completed, rejected
    this.createdAt = data.createdAt || admin.firestore.FieldValue.serverTimestamp();
    this.updatedAt = data.updatedAt || admin.firestore.FieldValue.serverTimestamp();
    this.adminNotes = data.adminNotes || '';
    this.quotedPrice = data.quotedPrice || null;
    this.reviewedBy = data.reviewedBy || null;
    this.reviewedAt = data.reviewedAt || null;
  }

  // Create new sell device entry
  static async create(data) {
    try {
      const sellDevice = new SellDevice(data);
      const docRef = await db.collection('sellDevices').add({
        ...sellDevice,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      return {
        id: docRef.id,
        ...sellDevice
      };
    } catch (error) {
      throw new Error(`Error creating sell device entry: ${error.message}`);
    }
  }

  // Get all sell device entries
  static async getAll(filters = {}) {
    try {
      let query = db.collection('sellDevices');

      // Apply filters
      if (filters.status) {
        query = query.where('status', '==', filters.status);
      }
      if (filters.brand) {
        query = query.where('brand', '==', filters.brand);
      }
      if (filters.dateFrom) {
        query = query.where('createdAt', '>=', new Date(filters.dateFrom));
      }
      if (filters.dateTo) {
        query = query.where('createdAt', '<=', new Date(filters.dateTo));
      }

      // Order by creation date (newest first)
      query = query.orderBy('createdAt', 'desc');

      const snapshot = await query.get();
      const sellDevices = [];

      snapshot.forEach(doc => {
        sellDevices.push({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate(),
          reviewedAt: doc.data().reviewedAt?.toDate()
        });
      });

      return sellDevices;
    } catch (error) {
      throw new Error(`Error fetching sell devices: ${error.message}`);
    }
  }

  // Get sell device by ID
  static async getById(id) {
    try {
      const doc = await db.collection('sellDevices').doc(id).get();
      
      if (!doc.exists) {
        return null;
      }

      return {
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
        reviewedAt: doc.data().reviewedAt?.toDate()
      };
    } catch (error) {
      throw new Error(`Error fetching sell device: ${error.message}`);
    }
  }

  // Update sell device entry
  static async updateById(id, updateData) {
    try {
      const updatePayload = {
        ...updateData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('sellDevices').doc(id).update(updatePayload);
      
      return await SellDevice.getById(id);
    } catch (error) {
      throw new Error(`Error updating sell device: ${error.message}`);
    }
  }

  // Update status
  static async updateStatus(id, status, adminNotes = '', quotedPrice = null, reviewedBy = null) {
    try {
      const updateData = {
        status,
        adminNotes,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      if (quotedPrice !== null) {
        updateData.quotedPrice = quotedPrice;
      }

      if (reviewedBy) {
        updateData.reviewedBy = reviewedBy;
        updateData.reviewedAt = admin.firestore.FieldValue.serverTimestamp();
      }

      await db.collection('sellDevices').doc(id).update(updateData);
      
      return await SellDevice.getById(id);
    } catch (error) {
      throw new Error(`Error updating sell device status: ${error.message}`);
    }
  }

  // Delete sell device entry
  static async deleteById(id) {
    try {
      await db.collection('sellDevices').doc(id).delete();
      return true;
    } catch (error) {
      throw new Error(`Error deleting sell device: ${error.message}`);
    }
  }

  // Get statistics
  static async getStatistics() {
    try {
      const snapshot = await db.collection('sellDevices').get();
      const stats = {
        total: 0,
        pending: 0,
        reviewed: 0,
        quoted: 0,
        completed: 0,
        rejected: 0,
        totalExpectedValue: 0,
        totalQuotedValue: 0,
        topBrands: {},
        recentEntries: []
      };

      const sellDevices = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        sellDevices.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate()
        });
      });

      stats.total = sellDevices.length;

      sellDevices.forEach(device => {
        // Count by status
        stats[device.status] = (stats[device.status] || 0) + 1;

        // Calculate total values
        if (device.expectedPrice) {
          stats.totalExpectedValue += parseFloat(device.expectedPrice);
        }
        if (device.quotedPrice) {
          stats.totalQuotedValue += parseFloat(device.quotedPrice);
        }

        // Count by brand
        if (device.brand) {
          stats.topBrands[device.brand] = (stats.topBrands[device.brand] || 0) + 1;
        }
      });

      // Get recent entries (last 5)
      stats.recentEntries = sellDevices
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

      return stats;
    } catch (error) {
      throw new Error(`Error fetching statistics: ${error.message}`);
    }
  }
}

module.exports = SellDevice;