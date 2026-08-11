const mongoose = require('mongoose');

const deviceInventorySchema = new mongoose.Schema({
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
  variant: {
    type: String,
    trim: true,
    default: ''
  },
  storage: {
    type: String,
    required: true
  },
  color: {
    type: String,
    trim: true,
    default: ''
  },
  condition: {
    type: String,
    required: true,
    enum: ['excellent', 'very-good', 'good', 'fair', 'damaged']
  },
  category: {
    type: String,
    required: true,
    enum: ['sale', 'used', 'exchange']
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number,
    min: 0,
    default: null
  },
  description: {
    type: String,
    default: ''
  },
  specifications: {
    type: Map,
    of: String,
    default: new Map()
  },
  features: {
    type: [String],
    default: []
  },
  warrantyMonths: {
    type: Number,
    default: 0,
    min: 0
  },
  accessories: {
    type: [String],
    default: []
  },
  images: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    url: String
  }],
  featured: {
    type: Boolean,
    default: false
  },
  tags: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'sold'],
    default: 'active'
  },
  views: {
    type: Number,
    default: 0
  },
  addedBy: {
    type: String,
    default: 'system'
  }
}, {
  timestamps: true
});

// Indexes for better performance
deviceInventorySchema.index({ brand: 1, model: 1 });
deviceInventorySchema.index({ category: 1, status: 1 });
deviceInventorySchema.index({ price: 1 });
deviceInventorySchema.index({ featured: 1, status: 1 });
deviceInventorySchema.index({ createdAt: -1 });

// Instance methods
deviceInventorySchema.methods.incrementViews = function() {
  this.views = (this.views || 0) + 1;
  return this.save();
};

// Static methods
deviceInventorySchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalDevices: { $sum: 1 },
        activeCount: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
        },
        soldCount: {
          $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] }
        },
        inactiveCount: {
          $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] }
        },
        totalValue: { $sum: '$price' },
        avgPrice: { $avg: '$price' }
      }
    }
  ]);

  return stats[0] || {
    totalDevices: 0,
    activeCount: 0,
    soldCount: 0,
    inactiveCount: 0,
    totalValue: 0,
    avgPrice: 0
  };
};

deviceInventorySchema.statics.getFeatured = function(limit = 8) {
  return this.find({ featured: true, status: 'active' })
    .sort({ createdAt: -1 })
    .limit(limit);
};

deviceInventorySchema.statics.getByCategory = function(category, limit = 20) {
  return this.find({ category, status: 'active' })
    .sort({ createdAt: -1 })
    .limit(limit);
};

deviceInventorySchema.statics.search = function(query, category = null) {
  const searchConditions = {
    status: 'active',
    $or: [
      { brand: { $regex: query, $options: 'i' } },
      { model: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { features: { $in: [new RegExp(query, 'i')] } }
    ]
  };

  if (category && category !== 'all') {
    searchConditions.category = category;
  }

  return this.find(searchConditions)
    .sort({ createdAt: -1 });
};

deviceInventorySchema.statics.getRecommended = async function(deviceId, limit = 4) {
  const device = await this.findById(deviceId);
  if (!device) return [];

  return this.find({
    _id: { $ne: deviceId },
    status: 'active',
    $or: [
      { brand: device.brand },
      { category: device.category },
      { condition: device.condition }
    ]
  })
  .sort({ createdAt: -1 })
  .limit(limit);
};

const DeviceInventory = mongoose.model('DeviceInventory', deviceInventorySchema);

module.exports = DeviceInventory;