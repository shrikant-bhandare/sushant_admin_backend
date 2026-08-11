const mongoose = require("mongoose");
const TaskSchema = new mongoose.Schema(
  {
    taskName: {
      type: String,
      required: true,
      trim: true,
    },
    ticketNumber: {
      type: String,
      required: true,
      trim: true,
    },
    taskDescription: {
      type: String,
      trim: true,
    },
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    priorityLevel: {
      type: String,
      enum: ["Low", "Medium", "High"],
      required: true,
    },
    note: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed", "Return"],
      default: "Pending",
      required: true,
    },
    saleOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SaleOrder",
      required: false,
    },
    parts: [
      {
        deviceType: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "DeviceType",
        },
        deviceModel: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "DeviceModel",
        },
        partType: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "PartType",
        },
        partId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Part",
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        orderStatus: {
          type: String,
          enum: ["Pending", "InProgress", "Approved"],
          default: "Pending",
        },
      },
    ],
    returnReason: {
      type: String,
      trim: true,
    },
    returnNote: {
      type: String,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Task", TaskSchema);