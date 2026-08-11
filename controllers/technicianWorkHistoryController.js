const Task = require('../models/task');
const User = require('../models/users');

// GET /api/technician/work-history
// Query: technician, fromDate, toDate, page, pageSize
exports.getTechnicianWorkHistory = async (req, res) => {
  try {
    const { technician, fromDate, toDate, status, page = 1, pageSize = 20 } = req.query;
    const query = {};
    if (technician) query.technician = technician;
    if (status && status !== '') query.status = status;
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate);
      if (toDate) query.createdAt.$lte = new Date(toDate);
    }
    // Count total
    const totalRecords = await Task.countDocuments(query);
    // Fetch paginated
    const tasks = await Task.find(query)
      .populate('technician', 'name email')
      .populate('saleOrder', 'ticketNumber customerName status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(Number(pageSize));
    res.json({
      status: 'Success',
      data: tasks,
      pagination: {
        currentPage: Number(page),
        pageSize: Number(pageSize),
        totalPages: Math.ceil(totalRecords / pageSize),
        totalRecords
      }
    });
  } catch (e) {
    res.status(500).json({ status: 'Error', message: e.message });
  }
};