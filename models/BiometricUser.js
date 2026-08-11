const mongoose = require('mongoose');

const BiometricUserSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  employeeId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true,
    enum: ['Reception', 'Technician', 'Manager', 'Admin', 'Inventory', 'Diagnostic'],
    default: 'Reception'
  },
  designation: {
    type: String,
    required: true,
    trim: true
  },
  joinDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  biometricTemplates: [{
    fingerIndex: {
      type: Number,
      required: true,
      min: 1,
      max: 10
    },
    template: {
      type: String,
      required: true
    },
    quality: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    }
  }],
  workingHours: {
    startTime: {
      type: String,
      default: '09:00'
    },
    endTime: {
      type: String,
      default: '18:00'
    },
    workingDays: [{
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    }]
  },
  permissions: {
    canMarkAttendance: {
      type: Boolean,
      default: true
    },
    canViewOwnAttendance: {
      type: Boolean,
      default: true
    },
    canEditAttendance: {
      type: Boolean,
      default: false
    }
  },
  profileImage: {
    type: String,
    default: null
  },
  emergencyContact: {
    name: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    relationship: {
      type: String,
      trim: true
    }
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: {
      type: String,
      default: 'India'
    }
  },
  salary: {
    basic: {
      type: Number,
      default: 0
    },
    allowances: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastSync: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better performance
BiometricUserSchema.index({ employeeId: 1 });
BiometricUserSchema.index({ department: 1 });
BiometricUserSchema.index({ isActive: 1 });
BiometricUserSchema.index({ 'biometricTemplates.fingerIndex': 1 });

// Virtual for full name
BiometricUserSchema.virtual('fullName').get(function() {
  return this.name;
});

// Methods
BiometricUserSchema.methods.addBiometricTemplate = function(fingerIndex, template, quality = 0) {
  // Remove existing template for the same finger
  this.biometricTemplates = this.biometricTemplates.filter(t => t.fingerIndex !== fingerIndex);
  
  // Add new template
  this.biometricTemplates.push({
    fingerIndex,
    template,
    quality,
    enrolledAt: new Date()
  });
  
  return this.save();
};

BiometricUserSchema.methods.removeBiometricTemplate = function(fingerIndex) {
  this.biometricTemplates = this.biometricTemplates.filter(t => t.fingerIndex !== fingerIndex);
  return this.save();
};

BiometricUserSchema.methods.isWorkingDay = function(date = new Date()) {
  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
  return this.workingHours.workingDays.includes(dayName);
};

module.exports = mongoose.models.BiometricUser || mongoose.model('BiometricUser', BiometricUserSchema);