const express = require("express");
const router = express.Router();
const pushNotificationController = require("../controllers/pushNotificationController");
const { body } = require('express-validator');

// Validation middleware for sending notification
const sendNotificationValidation = [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('code').notEmpty().withMessage('Notification code is required'),
  body('data').optional().isObject().withMessage('Data must be an object')
];

// Validation middleware for bulk notification
const bulkNotificationValidation = [
  body('userIds').isArray({ min: 1 }).withMessage('User IDs array is required'),
  body('code').notEmpty().withMessage('Notification code is required'),
  body('data').optional().isObject().withMessage('Data must be an object')
];

// Validation middleware for role-based notification
const roleNotificationValidation = [
  body('role').notEmpty().withMessage('Role is required'),
  body('code').notEmpty().withMessage('Notification code is required'),
  body('data').optional().isObject().withMessage('Data must be an object')
];

// Validation middleware for device token update
const deviceTokenValidation = [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('deviceToken').notEmpty().withMessage('Device token is required')
];

// Send push notification to a user
router.post("/send", sendNotificationValidation, pushNotificationController.sendPushNotification);

// Send bulk push notifications
router.post("/send-bulk", bulkNotificationValidation, pushNotificationController.sendBulkPushNotification);

// Send push notification by role
router.post("/send-by-role", roleNotificationValidation, pushNotificationController.sendNotificationByRole);

// Update device token
router.put("/device-token", deviceTokenValidation, pushNotificationController.updateDeviceToken);

module.exports = router;
