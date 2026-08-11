const Attendance = require("../models/Attendance");

exports.createAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.create(req.body);
    res.status(201).json({ success: true, message: "Attendance created successfully", data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create attendance", error: error.message });
  }
};

exports.getAttendance = async (req, res) => {
  try {
    const { userId, date } = req.query;
    const filter = {};
    if (userId) filter.userId = userId;
    if (date) filter.date = new Date(date);

    const attendance = await Attendance.find(filter).populate("userId", "name email");
    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch attendance", error: error.message });
  }
};

exports.updateAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!attendance) return res.status(404).json({ success: false, message: "Attendance not found" });

    res.status(200).json({ success: true, message: "Attendance updated successfully", data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update attendance", error: error.message });
  }
};

exports.deleteAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findByIdAndDelete(req.params.id);
    if (!attendance) return res.status(404).json({ success: false, message: "Attendance not found" });

    res.status(200).json({ success: true, message: "Attendance deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete attendance", error: error.message });
  }
};
