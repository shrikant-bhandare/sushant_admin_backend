const express = require('express');
const router = express.Router();
const DeviceOrderController = require('../controllers/DeviceOrderController');
const authMiddleware = require('../middleware/auth');
const roleAuth = require('../middlewares/roleAuth');

/**
 * @swagger
 * tags:
 *   name: DeviceOrders
 *   description: Device purchase order management
 */

// Public route - Create order from website (no auth required)
router.post('/', DeviceOrderController.createDeviceOrder);

// Protected routes - require authentication
router.use(authMiddleware);

// Get all device orders
router.get('/',
  roleAuth(['admin', 'receptionist', 'sales-manager', 'inventory-manager']),
  DeviceOrderController.getAllDeviceOrders
);

// Get order statistics
router.get('/statistics',
  roleAuth(['admin', 'sales-manager', 'inventory-manager']),
  DeviceOrderController.getOrderStatistics
);

// Get specific order
router.get('/:id',
  roleAuth(['admin', 'receptionist', 'sales-manager', 'inventory-manager']),
  DeviceOrderController.getDeviceOrderById
);

// Update order status
router.patch('/:id/status',
  roleAuth(['admin', 'sales-manager', 'inventory-manager']),
  DeviceOrderController.updateDeviceOrderStatus
);

// Delete order
router.delete('/:id',
  roleAuth(['admin']),
  DeviceOrderController.deleteDeviceOrder
);

module.exports = router;
