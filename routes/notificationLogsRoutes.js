const express = require("express");
const router = express.Router();
const notificationLogsController = require("../controllers/notificationLogsController");
const { body } = require('express-validator');

// Validation middleware for log creation/update
const logValidation = [
  body('code').notEmpty().withMessage('Code is required'),
  body('title').notEmpty().withMessage('Title is required'),
  body('body').notEmpty().withMessage('Body is required'),
  body('userId').notEmpty().withMessage('User ID is required'),
  body('read').optional().isBoolean().withMessage('Read must be a boolean'),
  body('sent').optional().isBoolean().withMessage('Sent must be a boolean')
];

// Get all notification logs
router.get("/", notificationLogsController.getAllLogs);

// Get notification statistics
router.get("/stats", notificationLogsController.getNotificationStats);

// Get unsent notifications
router.get("/unsent", notificationLogsController.getUnsentNotifications);

// Clean up old logs
router.delete("/cleanup", notificationLogsController.cleanupOldLogs);

// Bulk delete logs
router.delete("/bulk", notificationLogsController.bulkDeleteLogs);

// Get logs by code
router.get("/code/:code", notificationLogsController.getLogsByCode);

// Get logs by user
router.get("/user/:userId", notificationLogsController.getLogsByUser);

// Get unread notifications for user
router.get("/user/:userId/unread", notificationLogsController.getUnreadNotifications);

// Get user notification statistics
router.get("/user/:userId/stats", notificationLogsController.getNotificationStats);

// Mark multiple notifications as read for user
router.patch("/user/:userId/mark-read", notificationLogsController.markMultipleAsRead);

// Get log by ID
router.get("/:id", notificationLogsController.getLogById);

// Create new log
router.post("/", logValidation, notificationLogsController.createLog);

// Update log
router.put("/:id", logValidation, notificationLogsController.updateLog);

// Mark notification as read
router.patch("/:id/mark-read", notificationLogsController.markAsRead);

// Mark notification as sent
router.patch("/:id/mark-sent", notificationLogsController.markAsSent);

// Delete log
router.delete("/:id", notificationLogsController.deleteLog);

module.exports = router;
