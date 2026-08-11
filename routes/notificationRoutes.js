const express = require('express');
const router = express.Router();
const NotificationController = require('../controllers/NotificationController');
const { verifyAccessToken } = require('../middlewares/verifyToken');

// All routes require authentication
router.use(verifyAccessToken());

// User notification routes
router.get('/my-notifications', NotificationController.getUserNotifications);
router.get('/unread-count', NotificationController.getUnreadCount);
router.put('/:notificationId/read', NotificationController.markAsRead);
router.put('/mark-all-read', NotificationController.markAllAsRead);
router.put('/:notificationId/dismiss', NotificationController.dismissNotification);
router.post('/:notificationId/click', NotificationController.clickNotification);

// Admin routes (create notifications)
router.post('/create', NotificationController.createNotification);
router.get('/all', NotificationController.getAllNotifications);

// Test route for quick notification testing
router.post('/test', async (req, res) => {
  try {
    const result = await NotificationController.createAndSendNotification({
      title: 'Test Notification',
      message: `Test notification sent at ${new Date().toLocaleTimeString()}`,
      type: 'general',
      triggeredBy: {
        userId: req.user._id,
        userName: req.user.name,
        userRole: req.user.role
      },
      targetRoles: ['admin', 'manager', 'reception', 'technician'],
      priority: 'normal',
      requiresAction: false,
      actionUrl: '',
      relatedData: {
        entityType: 'test',
        entityData: { message: 'This is a test notification' }
      }
    });

    res.json({
      success: true,
      message: 'Test notification sent successfully!',
      result: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification',
      error: error.message
    });
  }
});

// Send Service Order to WhatsApp
router.post('/send-service-order', NotificationController.sendServiceOrderToWhatsApp);

// Send Invoice to WhatsApp
router.post('/send-invoice', NotificationController.sendInvoiceToWhatsApp);

// Send Invoice Link via WhatsApp (lightweight text message with clickable link)
router.post('/send-invoice-link', NotificationController.sendInvoiceLinkViaWhatsApp);

// Send Invoice to Email
router.post('/send-invoice-email', NotificationController.sendInvoiceToEmail);

module.exports = router;
