const mongoose = require('mongoose');

const BiometricDeviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  deviceName: {
    type: String,
    required: true,
    trim: true
  },
  deviceType: {
    type: String,
    required: true,
    enum: [
      'KTeco K40',
      'KTeco MB20', 
      'KTeco UFace',
      'Mantra MFS100',
      'Morpho MSO1300E',
      'StarTek FM220',
      'eSSL X990',
      'Mobile Camera Face',
      'Other'
    ]
  },
  manufacturer: {
    type: String,
    required: true,
    enum: ['KTeco', 'Mantra', 'Morpho', 'StarTek', 'eSSL', 'Mobile', 'Other']
  },
  biometricType: {
    type: String,
    required: true,
    enum: ['fingerprint', 'face', 'iris', 'palm', 'voice', 'hybrid']
  },
  connectionType: {
    type: String,
    required: true,
    enum: ['USB', 'Ethernet', 'WiFi', 'Bluetooth', 'Serial', 'Mobile']
  },
  ipAddress: {
    type: String,
    default: null,
    validate: {
      validator: function(v) {
        if (!v) return true; // Allow null/empty
        return /^(\d{1,3}\.){3}\d{1,3}$/.test(v);
      },
      message: 'Invalid IP address format'
    }
  },
  port: {
    type: Number,
    default: null,
    min: 1,
    max: 65535
  },
  serialNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  macAddress: {
    type: String,
    unique: true,
    sparse: true
  },
  location: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  configuration: {
    timeout: {
      type: Number,
      default: 10000, // milliseconds
      min: 1000,
      max: 60000
    },
    quality: {
      type: Number,
      default: 70,
      min: 1,
      max: 100
    },
    duplicateCheck: {
      type: Boolean,
      default: true
    },
    securityLevel: {
      type: Number,
      default: 3,
      min: 1,
      max: 9
    },
    autoOn: {
      type: Boolean,
      default: true
    },
    voice: {
      enabled: {
        type: Boolean,
        default: true
      },
      language: {
        type: String,
        default: 'English',
        enum: ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Other']
      },
      volume: {
        type: Number,
        default: 50,
        min: 0,
        max: 100
      }
    },
    display: {
      brightness: {
        type: Number,
        default: 80,
        min: 10,
        max: 100
      },
      screensaver: {
        type: Boolean,
        default: true
      },
      timeout: {
        type: Number,
        default: 30000
      }
    },
    network: {
      dhcp: {
        type: Boolean,
        default: true
      },
      dns1: String,
      dns2: String,
      gateway: String,
      subnet: String
    }
  },
  capacity: {
    maxUsers: {
      type: Number,
      default: 1000
    },
    maxTemplates: {
      type: Number,
      default: 10000
    },
    maxTransactions: {
      type: Number,
      default: 100000
    }
  },
  firmware: {
    version: {
      type: String,
      default: null
    },
    lastUpdated: {
      type: Date,
      default: null
    }
  },
  status: {
    isOnline: {
      type: Boolean,
      default: false
    },
    lastSeen: {
      type: Date,
      default: Date.now
    },
    connectionStatus: {
      type: String,
      enum: ['connected', 'disconnected', 'error', 'maintenance'],
      default: 'disconnected'
    },
    errorMessage: {
      type: String,
      default: null
    },
    batteryLevel: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    }
  },
  statistics: {
    totalScans: {
      type: Number,
      default: 0
    },
    successfulScans: {
      type: Number,
      default: 0
    },
    failedScans: {
      type: Number,
      default: 0
    },
    lastScanTime: {
      type: Date,
      default: null
    }
  },
  syncSettings: {
    autoSync: {
      type: Boolean,
      default: true
    },
    syncInterval: {
      type: Number,
      default: 300000, // 5 minutes in milliseconds
      min: 60000, // minimum 1 minute
      max: 3600000 // maximum 1 hour
    },
    lastSync: {
      type: Date,
      default: null
    },
    pendingSync: {
      type: Number,
      default: 0
    }
  },
  apiEndpoints: {
    enrollment: String,
    verification: String,
    userManagement: String,
    deviceControl: String,
    dataDownload: String
  },
  authentication: {
    username: {
      type: String,
      default: null
    },
    password: {
      type: String,
      default: null
    },
    apiKey: {
      type: String,
      default: null
    },
    certificate: {
      type: String,
      default: null
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  maintenanceSchedule: {
    lastMaintenance: Date,
    nextMaintenance: Date,
    maintenanceInterval: {
      type: Number,
      default: 30 // days
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
BiometricDeviceSchema.index({ deviceType: 1 });
BiometricDeviceSchema.index({ manufacturer: 1 });
BiometricDeviceSchema.index({ 'status.isOnline': 1 });
BiometricDeviceSchema.index({ 'status.connectionStatus': 1 });
BiometricDeviceSchema.index({ 'location.name': 1 });
BiometricDeviceSchema.index({ isActive: 1 });

// Virtual for device display name
BiometricDeviceSchema.virtual('displayName').get(function() {
  return `${this.deviceName} (${this.deviceType})`;
});

// Virtual for success rate
BiometricDeviceSchema.virtual('successRate').get(function() {
  if (this.statistics.totalScans === 0) return 0;
  return Math.round((this.statistics.successfulScans / this.statistics.totalScans) * 100);
});

// Methods
BiometricDeviceSchema.methods.updateStatus = function(status, errorMessage = null) {
  this.status.connectionStatus = status;
  this.status.lastSeen = new Date();
  this.status.isOnline = status === 'connected';
  this.status.errorMessage = errorMessage;
  return this.save();
};

BiometricDeviceSchema.methods.incrementScanCount = function(success = true) {
  this.statistics.totalScans += 1;
  if (success) {
    this.statistics.successfulScans += 1;
  } else {
    this.statistics.failedScans += 1;
  }
  this.statistics.lastScanTime = new Date();
  return this.save();
};

BiometricDeviceSchema.methods.getConnectionString = function() {
  switch (this.connectionType) {
    case 'Ethernet':
    case 'WiFi':
      return `${this.ipAddress}:${this.port || 80}`;
    case 'USB':
      return `USB:${this.serialNumber}`;
    case 'Bluetooth':
      return `BT:${this.macAddress}`;
    case 'Serial':
      return `COM:${this.port}`;
    default:
      return this.deviceId;
  }
};

BiometricDeviceSchema.methods.isMaintenanceDue = function() {
  if (!this.maintenanceSchedule.nextMaintenance) return false;
  return new Date() >= this.maintenanceSchedule.nextMaintenance;
};

BiometricDeviceSchema.methods.scheduleNextMaintenance = function() {
  const now = new Date();
  this.maintenanceSchedule.lastMaintenance = now;
  this.maintenanceSchedule.nextMaintenance = new Date(
    now.getTime() + (this.maintenanceSchedule.maintenanceInterval * 24 * 60 * 60 * 1000)
  );
  return this.save();
};

// Static methods
BiometricDeviceSchema.statics.getOnlineDevices = function() {
  return this.find({ 'status.isOnline': true, isActive: true });
};

BiometricDeviceSchema.statics.getDevicesByType = function(deviceType) {
  return this.find({ deviceType, isActive: true });
};

BiometricDeviceSchema.statics.getDevicesByLocation = function(location) {
  return this.find({ 'location.name': location, isActive: true });
};

BiometricDeviceSchema.statics.getMaintenanceDue = function() {
  const now = new Date();
  return this.find({
    isActive: true,
    'maintenanceSchedule.nextMaintenance': { $lte: now }
  });
};

// Pre-save middleware
BiometricDeviceSchema.pre('save', function(next) {
  // Set manufacturer based on device type
  if (this.isModified('deviceType')) {
    if (this.deviceType.includes('KTeco')) {
      this.manufacturer = 'KTeco';
    } else if (this.deviceType.includes('Mantra')) {
      this.manufacturer = 'Mantra';
    } else if (this.deviceType.includes('Morpho')) {
      this.manufacturer = 'Morpho';
    } else if (this.deviceType.includes('StarTek')) {
      this.manufacturer = 'StarTek';
    } else if (this.deviceType.includes('eSSL')) {
      this.manufacturer = 'eSSL';
    } else if (this.deviceType.includes('Mobile')) {
      this.manufacturer = 'Mobile';
    }
  }

  // Set biometric type based on device
  if (this.isModified('deviceType')) {
    if (this.deviceType.includes('UFace') || this.deviceType.includes('Mobile Camera')) {
      this.biometricType = 'face';
    } else if (this.deviceType.includes('hybrid')) {
      this.biometricType = 'hybrid';
    } else {
      this.biometricType = 'fingerprint';
    }
  }

  next();
});

module.exports = mongoose.models.BiometricDevice || mongoose.model('BiometricDevice', BiometricDeviceSchema);