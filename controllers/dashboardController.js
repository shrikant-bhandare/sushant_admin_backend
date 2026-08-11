const SaleOrder = require("../models/SaleOrder");
const Task = require("../models/task");
const User = require("../models/users");
const Customer = require("../models/customer");

exports.getDashboardData = async (req, res) => {
  try {
    // Fetch total tickets
    const totalTickets = await SaleOrder.countDocuments({ is_delete: false });

    // Fetch total amount for completed tickets
    const totalAmount = await SaleOrder.aggregate([
      { $match: { is_delete: false, status: "Paid" } }, // Filter for completed tickets
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);

    // Fetch today's date range
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch completed tickets (today only)
    const completedTickets = await SaleOrder.countDocuments({ 
      status: "Paid", 
      is_delete: false,
      paidAt: { $gte: startOfDay, $lte: endOfDay }
    });

    // Fetch open tickets
    const openTickets = await SaleOrder.countDocuments({ status: "New", is_delete: false });

    // Fetch working tickets (tickets that are neither "open" nor "completed")
    const workingTickets = await SaleOrder.countDocuments({
      status: { $in: ["Open","New","In Progress"] },
      is_delete: false,
    });

    // Get status distribution for better accuracy
    const statusDistribution = await SaleOrder.aggregate([
      { $match: { is_delete: false } },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    console.log("Status Distribution:", statusDistribution);

    // Fetch total tasks
    const totalTasks = await Task.countDocuments();

    // Fetch total users
    const totalUsers = await User.countDocuments();

    const totalCustomers = await Customer.countDocuments();

    // Fetch today's ticket counts
    const todaysTickets = await SaleOrder.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay },
      is_delete: false,
    });

    // Fetch today's total amount for completed tickets
    const todaysTotalAmount = await SaleOrder.aggregate([
      { $match: { createdAt: { $gte: startOfDay, $lte: endOfDay }, is_delete: false, status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);
    console.log({totalAmount, todaysTotalAmount});
    // Fetch revenue data for the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const revenueData = await SaleOrder.aggregate([
      { $match: { 
        is_delete: false, 
        status: "Paid",
        createdAt: { $gte: sevenDaysAgo }
      }},
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          totalRevenue: { $sum: "$total" },
        },
      },
      { $sort: { _id: 1 } }, // Sort by date
    ]);

    // Fetch completed tickets data for the last 7 days
    const completedTicketsData = await SaleOrder.aggregate([
      {
        $match: { 
          status: "Completed", 
          is_delete: false,
          createdAt: { $gte: sevenDaysAgo }
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } }, // Sort by date
    ]);

    // Fetch all tickets data for the last 7 days
    const allTicketsData = await SaleOrder.aggregate([
      {
        $match: { 
          is_delete: false,
          createdAt: { $gte: sevenDaysAgo }
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } }, // Sort by date
    ]);

    console.log('Seven days ago:', sevenDaysAgo);
    console.log('Revenue data result:', revenueData);
    console.log('All tickets data result:', allTicketsData);
    console.log('Completed tickets data result:', completedTicketsData);

    // Fetch monthly performance data for the last 6 months
    const monthlyPerformanceData = await SaleOrder.aggregate([
      {
        $match: { is_delete: false },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m", date: "$paidAt" },
          },
          totalTickets: { $sum: 1 },
          completedTickets: {
            $sum: {
              $cond: [{ $eq: ["$status", "Paid"] }, 1, 0]
            }
          },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ["$status", "Paid"] }, "$total", 0]
            }
          }
        },
      },
      { $sort: { _id: 1 } }, // Sort by date
      { $limit: 6 } // Last 6 months
    ]);

    // Prepare highlights data
    const highlights = [
      { title: "Total Tickets", value: totalTickets, icon: "FaTicketAlt" },
      { title: "Total Amount", value: `${totalAmount[0]?.total || 0}`, icon: "FaDollarSign" },
      { title: "Paid Tickets", value: completedTickets, icon: "FaClipboardList" },
      { title: "Open Tickets", value: openTickets, icon: "FaClipboardList" },
      { title: "Working Tickets", value: workingTickets, icon: "FaTools" },
      { title: "Tasks", value: totalTasks, icon: "FaTasks" },
      { title: "Total Users", value: totalUsers, icon: "FaUserCheck" },
      { title: "Total Customers", value: totalCustomers, icon: "FaUserCheck" },
      { title: "Today's Tickets", value: todaysTickets, icon: "FaCalendarAlt" },
      { title: "Today's Total Amount", value: `${todaysTotalAmount[0]?.total || 0}`, icon: "FaDollarSign" },
    ];
    // ₹
    // Prepare cards data (example data, replace with actual logic if needed)
    const cards = [
      { title: "Check-ins", description: "Manage check-ins.", icon: "FaUserCheck", count: 123 },
      { title: "Appointments", description: "View and manage appointments.", icon: "FaClipboardList", count: 45 },
      { title: "Schedule", description: "View your schedule.", icon: "FaCalendarAlt", count: 12 },
    ];

    res.status(200).json({
      success: true,
      highlights,
      cards,
      graphs: {
        revenueData,
        completedTicketsData,
        allTicketsData,
        monthlyPerformanceData,
        statusDistribution,
      },
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard data.",
    });
  }
};
