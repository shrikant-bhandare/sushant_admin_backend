const express = require('express');
const router = express.Router();
const DeviceInventoryController = require('../controllers/DeviceInventoryController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middlewares/roleAuth');

// Public routes - for website display
router.get('/public', DeviceInventoryController.getAllDevices);
router.get('/featured', DeviceInventoryController.getFeaturedDevices);
router.get('/category/:category', DeviceInventoryController.getDevicesByCategory);
router.get('/search', DeviceInventoryController.searchDevices);
router.get('/public/:id', DeviceInventoryController.getDeviceById);
router.get('/public/:id/recommended', DeviceInventoryController.getRecommendedDevices);

// Image serving route
router.get('/images/:filename', DeviceInventoryController.serveImage);

// Admin/Reception/Inventory-Sales-Manager routes - require authentication
router.use(authMiddleware); // Apply authentication middleware to all routes below

// Get all devices with filtering and pagination
router.get('/', 
  roleAuth(['admin', 'receptionist', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.getAllDevices
);

// Get device statistics
router.get('/statistics', 
  roleAuth(['admin', 'manager', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.getDeviceStatistics
);

// Create new device
router.post(
  '/',
  roleAuth(['admin', 'receptionist', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.uploadImages(),
  DeviceInventoryController.createDevice
);

// Get specific device
router.get('/:id', 
  roleAuth(['admin', 'receptionist', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.getDeviceById
);

// Update device
router.put(
  '/:id',
  roleAuth(['admin', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.uploadImages(),
  DeviceInventoryController.updateDevice
);

// Update device status
router.patch('/:id/status', 
  roleAuth(['admin', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.updateDeviceStatus
);

// Quick update device price
router.patch('/:id/price', 
  roleAuth(['admin', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.updateDevicePrice
);

// Delete device
router.delete('/:id', 
  roleAuth(['admin', 'inventory-manager']),
  DeviceInventoryController.deleteDevice
);

// Remove specific image from device
router.delete('/:id/images/:imageIndex', 
  roleAuth(['admin', 'inventory-manager', 'sales-manager']),
  DeviceInventoryController.removeDeviceImage
);

module.exports = router;