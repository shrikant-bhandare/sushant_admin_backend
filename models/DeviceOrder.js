const mongoose = require('mongoose');

const deviceOrderSchema = new mongoose.Schema({
  deviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeviceInventory',
    required: true
  },
  deviceInfo: {
    brand: { type: String, required: true },
    model: { type: String, required: true },
    variant: { type: String },
    storage: { type: String },
    color: { type: String },
    condition: { type: String },
    price: { type: Number, required: true },
    category: { type: String }
  },
  customerInfo: {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    message: { type: String }
  },
  status: {
    type: String,
    enum: ['pending', 'contacted', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  type: {
    type: String,
    default: 'device-purchase'
  },
  notes: { type: String },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  contactedAt: { type: Date },
  confirmedAt: { type: Date },
  paidAt: { type: Date },
  shippedAt: { type: Date },
  deliveredAt: { type: Date },
  cancelledAt: { type: Date },
  cancellationReason: { type: String }
}, {
  timestamps: true
});

// Indexes for efficient querying
deviceOrderSchema.index({ status: 1 });
deviceOrderSchema.index({ createdAt: -1 });
deviceOrderSchema.index({ 'customerInfo.phone': 1 });
deviceOrderSchema.index({ 'customerInfo.email': 1 });

module.exports = mongoose.model('DeviceOrder', deviceOrderSchema);
