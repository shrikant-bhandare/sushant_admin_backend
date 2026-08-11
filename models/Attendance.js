const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ["Present", "Absent", "On Duty", "Leave"], required: true },
  checkIn: { type: String }, // e.g., "10:00 AM"
  checkOut: { type: String }, // e.g., "7:00 PM"
  remarks: { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Attendance", AttendanceSchema);
