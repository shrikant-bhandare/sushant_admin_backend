const BiometricDevice = require('../models/BiometricDevice');
const BiometricUser = require('../models/BiometricUser');
const Attendance = require('../models/Attendance');

class BiometricDeviceController {

  // ============= DEVICE MANAGEMENT =============

  // Create new device
  async createDevice(req, res) {
    try {
      const deviceData = {
        ...req.body,
        createdBy: req.user._id
      };

      const device = new BiometricDevice(deviceData);
      const savedDevice = await device.save();

      res.status(201).json({
        success: true,
        message: 'Biometric device created successfully',
        data: savedDevice
      });

    } catch (error) {
      console.error('Error creating device:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create device',
        error: error.message
      });
    }
  }

  // Get all devices
  async getAllDevices(req, res) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        deviceType, 
        manufacturer, 
        location, 
        status, 
        search 
      } = req.query;
      
      let query = { isActive: true };
      
      if (deviceType) query.deviceType = deviceType;
      if (manufacturer) query.manufacturer = manufacturer;
      if (location) query['location.name'] = { $regex: location, $options: 'i' };
      if (status) query['status.connectionStatus'] = status;
      
      if (search) {
        query.$or = [
          { deviceName: { $regex: search, $options: 'i' } },
          { deviceId: { $regex: search, $options: 'i' } },
          { serialNumber: { $regex: search, $options: 'i' } }
        ];
      }

      const devices = await BiometricDevice.find(query)
        .populate('createdBy', 'name email')
        .populate('lastModifiedBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await BiometricDevice.countDocuments(query);

      res.json({
        success: true,
        data: devices,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching devices:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch devices',
        error: error.message
      });
    }
  }

  // Get device by ID
  async getDeviceById(req, res) {
    try {
      const device = await BiometricDevice.findById(req.params.id)
        .populate('createdBy', 'name email')
        .populate('lastModifiedBy', 'name email');

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      res.json({
        success: true,
        data: device
      });

    } catch (error) {
      console.error('Error fetching device:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch device',
        error: error.message
      });
    }
  }

  // Update device
  async updateDevice(req, res) {
    try {
      const updates = {
        ...req.body,
        lastModifiedBy: req.user._id
      };
      delete updates._id;

      const device = await BiometricDevice.findByIdAndUpdate(
        req.params.id,
        updates,
        { new: true, runValidators: true }
      );

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      res.json({
        success: true,
        message: 'Device updated successfully',
        data: device
      });

    } catch (error) {
      console.error('Error updating device:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update device',
        error: error.message
      });
    }
  }

  // Delete device
  async deleteDevice(req, res) {
    try {
      const device = await BiometricDevice.findByIdAndUpdate(
        req.params.id,
        { 
          isActive: false,
          lastModifiedBy: req.user._id
        },
        { new: true }
      );

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      res.json({
        success: true,
        message: 'Device deactivated successfully'
      });

    } catch (error) {
      console.error('Error deleting device:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete device',
        error: error.message
      });
    }
  }

  // ============= DEVICE CONTROL =============

  // Test device connection
  async testConnection(req, res) {
    try {
      const { id } = req.params;
      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Simulate device connection test
      // In real implementation, this would connect to the actual device
      const connectionResult = await this.simulateDeviceConnection(device);

      await device.updateStatus(
        connectionResult.success ? 'connected' : 'error',
        connectionResult.error
      );

      res.json({
        success: connectionResult.success,
        message: connectionResult.message,
        data: {
          deviceId: device.deviceId,
          connectionString: device.getConnectionString(),
          responseTime: connectionResult.responseTime,
          deviceInfo: connectionResult.deviceInfo
        }
      });

    } catch (error) {
      console.error('Error testing connection:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to test connection',
        error: error.message
      });
    }
  }

  // Restart device
  async restartDevice(req, res) {
    try {
      const { id } = req.params;
      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Simulate device restart
      await device.updateStatus('maintenance', 'Device restarting...');
      
      setTimeout(async () => {
        await device.updateStatus('connected', null);
      }, 10000); // Simulate 10 second restart

      res.json({
        success: true,
        message: 'Device restart initiated',
        data: {
          deviceId: device.deviceId,
          estimatedTime: '10 seconds'
        }
      });

    } catch (error) {
      console.error('Error restarting device:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to restart device',
        error: error.message
      });
    }
  }

  // ============= DATA SYNCHRONIZATION =============

  // Sync users to device
  async syncUsersToDevice(req, res) {
    try {
      const { id } = req.params;
      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      const users = await BiometricUser.find({ isActive: true });
      
      // Simulate user sync
      const syncResult = {
        totalUsers: users.length,
        syncedUsers: users.length,
        failedUsers: 0,
        syncTime: new Date()
      };

      device.syncSettings.lastSync = new Date();
      device.syncSettings.pendingSync = 0;
      await device.save();

      res.json({
        success: true,
        message: 'Users synced successfully',
        data: syncResult
      });

    } catch (error) {
      console.error('Error syncing users:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to sync users',
        error: error.message
      });
    }
  }

  // Download attendance from device
  async downloadAttendance(req, res) {
    try {
      const { id } = req.params;
      const { startDate, endDate } = req.query;

      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      // Simulate attendance download
      const downloadResult = {
        deviceId: device.deviceId,
        totalRecords: Math.floor(Math.random() * 100) + 1,
        newRecords: Math.floor(Math.random() * 20),
        duplicateRecords: Math.floor(Math.random() * 5),
        downloadTime: new Date(),
        dateRange: { startDate, endDate }
      };

      res.json({
        success: true,
        message: 'Attendance downloaded successfully',
        data: downloadResult
      });

    } catch (error) {
      console.error('Error downloading attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download attendance',
        error: error.message
      });
    }
  }

  // ============= DEVICE STATISTICS =============

  // Get device statistics
  async getDeviceStats(req, res) {
    try {
      const totalDevices = await BiometricDevice.countDocuments({ isActive: true });
      const onlineDevices = await BiometricDevice.countDocuments({ 
        isActive: true, 
        'status.isOnline': true 
      });
      const offlineDevices = totalDevices - onlineDevices;

      const devicesByType = await BiometricDevice.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$deviceType', count: { $sum: 1 } } }
      ]);

      const devicesByLocation = await BiometricDevice.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$location.name', count: { $sum: 1 } } }
      ]);

      const maintenanceDue = await BiometricDevice.getMaintenanceDue();

      res.json({
        success: true,
        data: {
          summary: {
            total: totalDevices,
            online: onlineDevices,
            offline: offlineDevices,
            maintenanceDue: maintenanceDue.length
          },
          byType: devicesByType,
          byLocation: devicesByLocation,
          maintenanceDue: maintenanceDue
        }
      });

    } catch (error) {
      console.error('Error fetching device stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch device statistics',
        error: error.message
      });
    }
  }

  // Get device health report
  async getDeviceHealth(req, res) {
    try {
      const devices = await BiometricDevice.find({ isActive: true });
      
      const healthReport = devices.map(device => ({
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        deviceType: device.deviceType,
        location: device.location.name,
        status: device.status.connectionStatus,
        isOnline: device.status.isOnline,
        lastSeen: device.status.lastSeen,
        successRate: device.successRate,
        totalScans: device.statistics.totalScans,
        lastScanTime: device.statistics.lastScanTime,
        maintenanceDue: device.isMaintenanceDue(),
        batteryLevel: device.status.batteryLevel,
        firmwareVersion: device.firmware.version
      }));

      res.json({
        success: true,
        data: healthReport
      });

    } catch (error) {
      console.error('Error generating health report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate health report',
        error: error.message
      });
    }
  }

  // ============= DEVICE CONFIGURATION =============

  // Get device configurations
  async getDeviceConfig(req, res) {
    try {
      const { id } = req.params;
      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      res.json({
        success: true,
        data: {
          deviceId: device.deviceId,
          configuration: device.configuration,
          apiEndpoints: device.apiEndpoints,
          authentication: {
            username: device.authentication.username,
            // Don't send password in response
            hasPassword: !!device.authentication.password,
            hasApiKey: !!device.authentication.apiKey
          }
        }
      });

    } catch (error) {
      console.error('Error fetching device config:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch device configuration',
        error: error.message
      });
    }
  }

  // Update device configuration
  async updateDeviceConfig(req, res) {
    try {
      const { id } = req.params;
      const { configuration, apiEndpoints, authentication } = req.body;

      const device = await BiometricDevice.findById(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      if (configuration) {
        device.configuration = { ...device.configuration.toObject(), ...configuration };
      }

      if (apiEndpoints) {
        device.apiEndpoints = { ...device.apiEndpoints.toObject(), ...apiEndpoints };
      }

      if (authentication) {
        device.authentication = { ...device.authentication.toObject(), ...authentication };
      }

      device.lastModifiedBy = req.user._id;
      await device.save();

      res.json({
        success: true,
        message: 'Device configuration updated successfully',
        data: {
          deviceId: device.deviceId,
          configuration: device.configuration
        }
      });

    } catch (error) {
      console.error('Error updating device config:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update device configuration',
        error: error.message
      });
    }
  }

  // ============= HELPER METHODS =============

  async simulateDeviceConnection(device) {
    // Simulate different response times and success rates for different devices
    const responseTime = Math.floor(Math.random() * 1000) + 100; // 100-1100ms
    const success = Math.random() > 0.1; // 90% success rate

    await new Promise(resolve => setTimeout(resolve, responseTime));

    if (success) {
      return {
        success: true,
        message: 'Device connected successfully',
        responseTime,
        deviceInfo: {
          firmware: device.firmware.version || '1.0.0',
          serialNumber: device.serialNumber,
          deviceTime: new Date(),
          freeMemory: Math.floor(Math.random() * 50) + 50 + '%'
        }
      };
    } else {
      return {
        success: false,
        message: 'Connection failed',
        error: 'Device not responding',
        responseTime
      };
    }
  }

  // Record device scan
  async recordScan(req, res) {
    try {
      const { deviceId, userId, success, scanData } = req.body;

      const device = await BiometricDevice.findOne({ deviceId });
      if (!device) {
        return res.status(404).json({
          success: false,
          message: 'Device not found'
        });
      }

      await device.incrementScanCount(success);

      res.json({
        success: true,
        message: 'Scan recorded successfully',
        data: {
          deviceId: device.deviceId,
          totalScans: device.statistics.totalScans,
          successRate: device.successRate
        }
      });

    } catch (error) {
      console.error('Error recording scan:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to record scan',
        error: error.message
      });
    }
  }

}

module.exports = new BiometricDeviceController();