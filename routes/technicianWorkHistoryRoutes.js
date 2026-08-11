const express = require('express');
const router = express.Router();
const technicianWorkHistoryController = require('../controllers/technicianWorkHistoryController');

// GET /api/technician/work-history
router.get('/work-history', technicianWorkHistoryController.getTechnicianWorkHistory);

module.exports = router;
