const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");

// Route to fetch dashboard highlights and cards
router.get("/dashboard-data", dashboardController.getDashboardData);

module.exports = router;
