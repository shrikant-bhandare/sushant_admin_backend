const mongoose = require('mongoose');

const sellDeviceSchema = new mongoose.Schema({
  // Device Information
  brand: {
    type: String,
    required: true,
    trim: true
  },
  model: {
    type: String,
    required: true,
    trim: true
  },
  storage: {
    type: String,
    required: true
  },
  color: {
    type: String,
    trim: true
  },
  condition: {
    type: String,
    required: true,
    enum: ['excellent', 'very-good', 'good', 'fair', 'damaged']
  },
  purchaseYear: {
    type: Number
  },
  warrantyStatus: {
    type: String,
    enum: ['active', 'expired', 'no-warranty'],
    default: 'no-warranty'
  },
  accessories: {
    type: [String],
    default: []
  },
  issues: {
    type: String,
    default: ''
  },

  // Seller Information
  sellerInfo: {
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    expectedPrice: {
      type: Number,
      required: true,
      min: 0
    }
  },

  // Files
  photos: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number
  }],
  documents: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number
  }],

  // Admin Review
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'quoted', 'completed', 'rejected'],
    default: 'pending'
  },
  adminNotes: {
    type: String,
    default: ''
  },
  quotedPrice: {
    type: Number,
    min: 0,
    default: 0
  },
  reviewedBy: {
    type: String,
    default: ''
  },
  reviewedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better performance
sellDeviceSchema.index({ status: 1, createdAt: -1 });
sellDeviceSchema.index({ brand: 1, model: 1 });
sellDeviceSchema.index({ 'sellerInfo.email': 1 });
sellDeviceSchema.index({ createdAt: -1 });

// Static methods
sellDeviceSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalDevices: { $sum: 1 },
        pendingCount: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        reviewedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'reviewed'] }, 1, 0] }
        },
        quotedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'quoted'] }, 1, 0] }
        },
        completedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        rejectedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
        },
        totalQuotedValue: {
          $sum: { $cond: [{ $gt: ['$quotedPrice', 0] }, '$quotedPrice', 0] }
        },
        avgExpectedPrice: { $avg: '$sellerInfo.expectedPrice' }
      }
    }
  ]);

  return stats[0] || {
    totalDevices: 0,
    pendingCount: 0,
    reviewedCount: 0,
    quotedCount: 0,
    completedCount: 0,
    rejectedCount: 0,
    totalQuotedValue: 0,
    avgExpectedPrice: 0
  };
};

// Instance methods
sellDeviceSchema.methods.updateStatus = function(status, adminNotes = '', quotedPrice = 0, reviewedBy = '') {
  this.status = status;
  this.adminNotes = adminNotes;
  this.quotedPrice = quotedPrice;
  this.reviewedBy = reviewedBy;
  this.reviewedAt = new Date();
  return this.save();
};

const SellDevice = mongoose.model('SellDevice', sellDeviceSchema);

module.exports = SellDevice;