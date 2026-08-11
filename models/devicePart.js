const { default: mongoose } = require("mongoose");

const DevicePartSchema = new mongoose.Schema({
  deviceName: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DeviceName",
    required: true,
  },
  price: { type: Number, required: true },
  stock: { type: Number, required: true },
  description: { type: String, trim: true },
  imageUrl: { type: String, trim: true },
},{
  timestamps: true,
});

module.exports = mongoose.model("DevicePart", DevicePartSchema);
