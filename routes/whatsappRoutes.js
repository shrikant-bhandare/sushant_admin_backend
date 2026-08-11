const express = require('express');
const WhatsAppController = require('../controllers/WhatsAppController');
const { verifyAccessToken } = require('../middlewares/verifyToken');

const router = express.Router();

/**
 * WhatsApp Routes for Sushant Computerized Mobile Repaire Center Admin System
 * All routes require authentication
 */

// Initialize WhatsApp service
router.post('/initialize', verifyAccessToken(), WhatsAppController.initializeWhatsApp);

// Simple initialize WhatsApp service (minimal config)
router.post('/simple-initialize', verifyAccessToken(), WhatsAppController.simpleInitializeWhatsApp);

// Force initialize WhatsApp service (clears session)
router.post('/force-initialize', verifyAccessToken(), WhatsAppController.forceInitializeWhatsApp);

// Get WhatsApp service status
router.get('/status', verifyAccessToken(), WhatsAppController.getWhatsAppStatus);

// Get QR code for authentication
router.get('/qr-code', verifyAccessToken(), WhatsAppController.getQRCode);

// Message management endpoints
router.get('/messages/received', verifyAccessToken(), WhatsAppController.getReceivedMessages);
router.get('/messages/sent', verifyAccessToken(), WhatsAppController.getSentMessages);
router.get('/contacts', verifyAccessToken(), WhatsAppController.getContacts);
router.get('/conversation/:phoneNumber', verifyAccessToken(), WhatsAppController.getConversation);

// Send test message
router.post('/send-test', verifyAccessToken(), WhatsAppController.sendTestMessage);

// Send notification to specific user
router.post('/send-notification', verifyAccessToken(), WhatsAppController.sendNotification);

// Send bulk notifications
router.post('/send-bulk', verifyAccessToken(), WhatsAppController.sendBulkNotifications);

// Send notification to all users of specific role
router.post('/send-to-role', verifyAccessToken(), WhatsAppController.sendNotificationToRole);

// Get available message templates
router.get('/templates', verifyAccessToken(), WhatsAppController.getMessageTemplates);

// Persistent connection management
router.get('/status/detailed', verifyAccessToken(), WhatsAppController.getDetailedStatus);
router.post('/auto-reconnect', verifyAccessToken(), WhatsAppController.setAutoReconnect);
router.post('/force-reconnect', verifyAccessToken(), WhatsAppController.forceReconnect);
router.get('/connection-logs', verifyAccessToken(), WhatsAppController.getConnectionLogs);

// Advanced initialization methods
router.post('/initialize-with-fallback', verifyAccessToken(), WhatsAppController.initializeWithFallback);
router.post('/initialize/:method', verifyAccessToken(), WhatsAppController.initializeWithMethod);
router.get('/test-connection', verifyAccessToken(), WhatsAppController.testConnection);

// Logout WhatsApp service
router.post('/logout', verifyAccessToken(), WhatsAppController.logoutWhatsApp);

// Restart WhatsApp service
router.post('/restart', verifyAccessToken(), WhatsAppController.restartWhatsApp);

module.exports = router;
