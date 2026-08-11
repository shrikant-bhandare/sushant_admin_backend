/**
 * Customer Notification Routes
 * 
 * Routes for automated WhatsApp notifications to customers
 */

const express = require('express');
const router = express.Router();
const CustomerNotificationController = require('../controllers/CustomerNotificationController');
const { verifyAccessToken } = require('../middlewares/verifyToken');

/**
 * Customer Notification Routes for WhatsApp
 * 
 * These routes handle automated notifications throughout the sales order lifecycle
 */

// Send order created notification
router.post('/order-created', verifyAccessToken(), CustomerNotificationController.sendOrderCreatedNotification);

// Send diagnosis completed notification
router.post('/diagnosis-completed', verifyAccessToken(), CustomerNotificationController.sendDiagnosisCompletedNotification);

// Send repair started notification
router.post('/repair-started', verifyAccessToken(), CustomerNotificationController.sendRepairStartedNotification);

// Send repair completed notification
router.post('/repair-completed', verifyAccessToken(), CustomerNotificationController.sendRepairCompletedNotification);

// Send ready for pickup notification
router.post('/ready-for-pickup', verifyAccessToken(), CustomerNotificationController.sendReadyForPickupNotification);

// Send status update notification
router.post('/status-update', verifyAccessToken(), CustomerNotificationController.sendStatusUpdateNotification);

// Send reminder notification
router.post('/reminder', verifyAccessToken(), CustomerNotificationController.sendReminderNotification);

// Send bulk notifications
router.post('/bulk', verifyAccessToken(), CustomerNotificationController.sendBulkNotifications);

// Auto-trigger notification based on order status
router.post('/auto-trigger', verifyAccessToken(), CustomerNotificationController.autoTriggerNotification);

module.exports = router;
