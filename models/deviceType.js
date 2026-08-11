const mongoose = require("mongoose");

const DeviceModelSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // Unique name for the device model
},
{
  timestamps: true,
});

module.exports = mongoose.model("DeviceType", DeviceModelSchema);
