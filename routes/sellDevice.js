const express = require('express');
const router = express.Router();
const SellDeviceController = require('../controllers/SellDeviceController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middlewares/roleAuth');

// Public routes - for frontend form submission
router.post(
  '/submit',
  SellDeviceController.uploadFiles(),
  SellDeviceController.createSellDevice
);

// File serving route
router.get('/files/:filename', SellDeviceController.getFile);

// Admin/Inventory-Sales-Manager routes - require authentication
router.use(authMiddleware); // Apply authentication middleware to all routes below

// Get all sell device entries with filtering and pagination
router.get('/', 
  roleAuth(['admin', 'manager', 'sales-manager']),
  SellDeviceController.getAllSellDevices
);

// Get sell device statistics
router.get('/statistics', 
  roleAuth(['admin', 'manager', 'sales-manager']),
  SellDeviceController.getSellDeviceStatistics
);

// Get specific sell device entry
router.get('/:id', 
  roleAuth(['admin', 'manager', 'sales-manager']),
  SellDeviceController.getSellDeviceById
);

// Update sell device status (for admin review)
router.patch('/:id/status', 
  roleAuth(['admin', 'sales-manager']),
  SellDeviceController.updateSellDeviceStatus
);

// Update sell device entry
router.put('/:id', 
  roleAuth(['admin', 'sales-manager']),
  SellDeviceController.updateSellDevice
);

// Delete sell device entry
router.delete('/:id', 
  roleAuth(['admin']),
  SellDeviceController.deleteSellDevice
);

module.exports = router;