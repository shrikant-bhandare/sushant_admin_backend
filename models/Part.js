const mongoose = require("mongoose");

const PartSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  deviceType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DeviceType",
    required: true,
  },
  deviceModel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DeviceModel",
    required: true,
  },
  partType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PartType",
    required: true,
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
  },
  price: {
    type: Number,
    required: true,
    default: 0.0,
  },
},
{
  timestamps: true,
});

module.exports = mongoose.model("Part", PartSchema);