const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  serialNumber: String,
  issue: String,
  description: String,
  quantity: Number,
  unit: String,
  pricePerUnit: Number,
  discount: Number,
  warranty: String,
  warrantyStartDate: Date,
  warrantyEndDate: Date,
  warrantyPeriod: Number,
  warrantyType: String,
  warrantyStatus: String,
  tax: Number,
  amount: Number
});
// const AddressSchema = new mongoose.Schema({
  // address: String
  // addressLine1: String,
  // addressLine2: String,
  // apartment: String,
  // area: String,
  // city: String,
  // state: String,
  // pincode: String
// });

const SaleOrderSchema = new mongoose.Schema({
  customerName: String,
  serialNumber: String,
  phone: String,
  alternatePhone: String,
  date: Date,
  model: { type: mongoose.Schema.Types.ObjectId, ref: 'DeviceModel' }, // Reference to DeviceModel
  deviceBrand: { type: mongoose.Schema.Types.ObjectId, ref: 'DeviceType' }, // Reference to DeviceType
  technicianName: String,
  items: [ItemSchema],
  imeiNumber: String,
  assetsReceived: String,
  paymentType: String,
  preDiagnosed: String,
  color: String,
  ticketNumber: { type: String, unique: true, required: true },
  discount: Number,
  tax: Number,
  total: Number,
  advanced  : Number, // Advanced payment amount
  balance: Number, // Balance amount
  address : String,
  gstNumber: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, default: 'open' },
  is_delete: { type: Boolean, default: false },
  department: String,
  deletedAt: Date,
  deleteReason: String,
  deleteNote: String,
  diagnosticReportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DiagnosticReport', // Reference to the DiagnosticReport model
    required: false,
  },
  // Status timestamp fields
  completedAt: Date,
  paidAt: Date,
  // Return tracking fields
  returns: [{
    returnedAt: { type: Date, default: Date.now },
    returnReason: String,
    returnNote: String,
    returnHandledBy: String
  }],
  returnCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

module.exports = mongoose.models.SaleOrder || mongoose.model('SaleOrder', SaleOrderSchema);