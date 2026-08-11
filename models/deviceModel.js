const mongoose = require("mongoose");

const deviceModelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  deviceType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DeviceType",
    required: true,
  },
},
{
  timestamps: true,
});

module.exports = mongoose.model("DeviceModel", deviceModelSchema);
