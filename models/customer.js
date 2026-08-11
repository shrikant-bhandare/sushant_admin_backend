const mongoose = require("mongoose");

const CustomerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, default: null, unique: false, sparse: true }, // Remove unique constraint and add sparse
  phoneNumber: { type: String, required: true, unique: true },
  alternativePhoneNumber: { type: String },
  address: { type: String },
  gstNumber: {
    type: String,
    sparse: true, // Allow multiple null/undefined values but enforce uniqueness for actual values
    // validate: {
    //   validator: function(v) {
    //     if (!v) return true; // Allow empty/null values
    //     // GST number format validation: 2 digits + 5 letters + 4 digits + 1 letter + 1 digit/letter + Z + 1 digit/letter
    //     return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}$/.test(v);
    //   },
    //   message: 'GST number must be in valid format (15 characters)'
    // }
  },
  orders: [{ type: mongoose.Schema.Types.ObjectId, ref: "Order" }],
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  lastUpdated: { type: Date },
  devices: [
  {
    imei: { type: String },
    serialNumber: { type: String },
    deviceType: { type: mongoose.Schema.Types.ObjectId, ref: "DeviceType", required: true }, // Reference to DeviceType
    deviceModel: { type: mongoose.Schema.Types.ObjectId, ref: "DeviceModel", required: true }, // Reference to DeviceModel
  },
],
  saleOrders: [{ type: mongoose.Schema.Types.ObjectId, ref: "SaleOrder" }], // Added reference to SaleOrder
}, {
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" }
});

CustomerSchema.pre("save", function (next) {
  this.lastUpdated = Date.now();
  next();
});

module.exports = mongoose.model("Customer", CustomerSchema);
