const { default: mongoose } = require("mongoose");
const task = require("./task");
const { TicketStatus } = require("./ticketStatus");

const TicketSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    ticketNo: { type: String, required: true, unique: true }, // Unique Ticket Number
    orderDate: { type: Date, required: true }, // Date of order
    orderTime: { type: String, required: true }, // Time of order
    deadlineOfWork: { type: Date, required: true }, // Work completion deadline

    deviceType: { type: String, required: true },
    deviceModel: { type: String, required: true },
    IMEINo: { type: String, required: true },
    serialNumber: { type: String, required: true },
    color: { type: String, trim: true },

    isDeviceDiagnosed: { type: Boolean, default: false }, // Whether device diagnosis is done
    isWorkApproved: { type: Boolean, default: false }, // Whether work is approved by the user

    assetsReceivedWithDevice: { type: [String], default: [] }, // List of assets received (e.g., charger, box)
    referenceNo: { type: String, default: null }, // Reference number (optional)

    status: {
      type: String,
      enum: Object.values(TicketStatus),
      default: TicketStatus.PENDING,
    },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ticket", TicketSchema);
