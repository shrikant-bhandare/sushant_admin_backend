const { default: mongoose } = require("mongoose");
const users = require("./users");
const { TaskStatus } = require("./taskStatus");

const TaskSchema = new mongoose.Schema({
  ticketId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Ticket",
    required: true,
  },
  //diagnosisReportId :
  taskType: { type: String, required: true },
  issueDescription: { type: String, required: true },
  part: {
    partId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "IPhonePart",
      default: null, // ✅ Initially, no part assigned
    },
    quantity: {
      type: Number,
      default: function () {
        return this.part.partId ? 1 : 0; // ✅ Default to 1 if part exists, else 0
      },
      min: [0, "Quantity cannot be negative"],
    },
    unitPrice: {
      type: Number,
      default: function () {
        return this.part.partId ? 0 : null; // ✅ Default 0 if part exists, else null
      },
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: [0, "Discount cannot be negative"],
      max: [100, "Discount cannot exceed 100%"],
    },
    discountAmount: { type: Number, default: 0 },
    taxPercentage: {
      type: Number,
      default: 0,
      min: [0, "Discount cannot be negative"],
      max: [100, "Discount cannot exceed 100%"],
    },
    taxAmount: { type: Number, default: 0 },
    amount: {
      type: Number,
      default: function () {
        return this.part.partId ? 0 : null; // ✅ Default to 0 if part exists, else null
      },
    },
  },
  status: {
    type: String,
    enum: Object.values(TaskStatus),
    default: TaskStatus.PENDING,
  },
  technician: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    default: null, // ✅ Technician is not assigned initially
  },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Task", TaskSchema);
