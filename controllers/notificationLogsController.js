const notificationLogsService = require('../services/notificationLogsService');
const { validationResult } = require('express-validator');

/**
 * Create a new notification log
 * POST /api/notification-logs
 */
exports.createLog = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { errors: errors.array() }
      });
    }

    const result = await notificationLogsService.createLog(req.body);
    
    if (result.success) {
      return res.status(201).json({
        statusCode: 201,
        status: "Notification log created successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get all notification logs
 * GET /api/notification-logs
 */
exports.getAllLogs = async (req, res) => {
  try {
    const { 
      page, 
      limit, 
      sortBy, 
      sortOrder, 
      code, 
      userId, 
      read, 
      sent, 
      title,
      dateFrom,
      dateTo 
    } = req.query;
    
    const filters = {};
    if (code) filters.code = code;
    if (userId) filters.userId = userId;
    if (read !== undefined) filters.read = read === 'true';
    if (sent !== undefined) filters.sent = sent === 'true';
    if (title) filters.title = title;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationLogsService.getAllLogs(filters, options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification logs retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get a single notification log by ID
 * GET /api/notification-logs/:id
 */
exports.getLogById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationLogsService.getLogById(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification log retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Update a notification log
 * PUT /api/notification-logs/:id
 */
exports.updateLog = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { errors: errors.array() }
      });
    }

    const { id } = req.params;
    const result = await notificationLogsService.updateLog(id, req.body);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification log updated successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Delete a notification log
 * DELETE /api/notification-logs/:id
 */
exports.deleteLog = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationLogsService.deleteLog(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification log deleted successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Bulk delete notification logs
 * DELETE /api/notification-logs/bulk
 */
exports.bulkDeleteLogs = async (req, res) => {
  try {
    const { logIds } = req.body;
    
    if (!logIds || !Array.isArray(logIds) || logIds.length === 0) {
      return res.status(400).json({
        statusCode: 400,
        status: "Log IDs array is required",
        data: {}
      });
    }

    const result = await notificationLogsService.bulkDeleteLogs(logIds);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification logs deleted successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get logs by user ID
 * GET /api/notification-logs/user/:userId
 */
exports.getLogsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page, limit, sortBy, sortOrder } = req.query;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationLogsService.getLogsByUser(userId, options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "User notification logs retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get logs by code
 * GET /api/notification-logs/code/:code
 */
exports.getLogsByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const { page, limit, sortBy, sortOrder } = req.query;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationLogsService.getLogsByCode(code, options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification logs by code retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get unread notifications for a user
 * GET /api/notification-logs/user/:userId/unread
 */
exports.getUnreadNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page, limit, sortBy, sortOrder } = req.query;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationLogsService.getUnreadNotifications(userId, options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Unread notifications retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get unsent notifications
 * GET /api/notification-logs/unsent
 */
exports.getUnsentNotifications = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder } = req.query;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationLogsService.getUnsentNotifications(options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Unsent notifications retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Mark notification as read
 * PATCH /api/notification-logs/:id/mark-read
 */
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationLogsService.markAsRead(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification marked as read successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Mark notification as sent
 * PATCH /api/notification-logs/:id/mark-sent
 */
exports.markAsSent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationLogsService.markAsSent(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification marked as sent successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Mark multiple notifications as read
 * PATCH /api/notification-logs/user/:userId/mark-read
 */
exports.markMultipleAsRead = async (req, res) => {
  try {
    const { userId } = req.params;
    const { logIds } = req.body;

    const result = await notificationLogsService.markMultipleAsRead(userId, logIds || []);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notifications marked as read successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get notification statistics
 * GET /api/notification-logs/stats
 * GET /api/notification-logs/user/:userId/stats
 */
exports.getNotificationStats = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await notificationLogsService.getNotificationStats(userId);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification statistics retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Clean up old logs
 * DELETE /api/notification-logs/cleanup
 */
exports.cleanupOldLogs = async (req, res) => {
  try {
    const { daysOld } = req.query;
    const result = await notificationLogsService.cleanupOldLogs(parseInt(daysOld) || 90);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Old notification logs cleaned up successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};