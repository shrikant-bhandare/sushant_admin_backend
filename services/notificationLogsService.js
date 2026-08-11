const NotificationLog = require('../models/notificationLogs');
const NotificationTemplates = require('../models/notificationTemplates');
const mongoose = require('mongoose');

class NotificationLogsService {

  /**
   * Create a new notification log entry
   * @param {Object} logData - Log data
   * @returns {Promise<Object>} Created log
   */
  async createLog(logData) {
    try {
      const log = new NotificationLog(logData);
      const savedLog = await log.save();

      return {
        success: true,
        data: savedLog,
        message: 'Notification log created successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to create notification log',
        error: error
      };
    }
  }

  /**
   * Get all notification logs with optional filters
   * @param {Object} filters - Optional filters
   * @param {Object} options - Pagination and sorting options
   * @returns {Promise<Object>} Logs list
   */
  async getAllLogs(filters = {}, options = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const query = {};
      
      // Apply filters
      if (filters.code) {
        query.code = { $regex: filters.code, $options: 'i' };
      }
      if (filters.userId) {
        query.userId = filters.userId;
      }
      if (filters.read !== undefined) {
        query.read = filters.read;
      }
      if (filters.sent !== undefined) {
        query.sent = filters.sent;
      }
      if (filters.title) {
        query.title = { $regex: filters.title, $options: 'i' };
      }
      if (filters.dateFrom && filters.dateTo) {
        query.createdAt = {
          $gte: new Date(filters.dateFrom),
          $lte: new Date(filters.dateTo)
        };
      } else if (filters.dateFrom) {
        query.createdAt = { $gte: new Date(filters.dateFrom) };
      } else if (filters.dateTo) {
        query.createdAt = { $lte: new Date(filters.dateTo) };
      }

      const logs = await NotificationLog
        .find(query)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean();

      const total = await NotificationLog.countDocuments(query);

      return {
        success: true,
        data: {
          logs,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        },
        message: 'Notification logs retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve notification logs',
        error: error
      };
    }
  }

  /**
   * Get a single notification log by ID
   * @param {String} logId - Log ID
   * @returns {Promise<Object>} Log
   */
  async getLogById(logId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(logId)) {
        return {
          success: false,
          message: 'Invalid log ID'
        };
      }

      const log = await NotificationLog.findById(logId).lean();
      
      if (!log) {
        return {
          success: false,
          message: 'Notification log not found'
        };
      }

      return {
        success: true,
        data: log,
        message: 'Notification log retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve notification log',
        error: error
      };
    }
  }

  /**
   * Update a notification log
   * @param {String} logId - Log ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated log
   */
  async updateLog(logId, updateData) {
    try {
      if (!mongoose.Types.ObjectId.isValid(logId)) {
        return {
          success: false,
          message: 'Invalid log ID'
        };
      }

      const updatedLog = await NotificationLog.findByIdAndUpdate(
        logId,
        updateData,
        { new: true, runValidators: true }
      ).lean();

      if (!updatedLog) {
        return {
          success: false,
          message: 'Notification log not found'
        };
      }

      return {
        success: true,
        data: updatedLog,
        message: 'Notification log updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to update notification log',
        error: error
      };
    }
  }

  /**
   * Delete a notification log
   * @param {String} logId - Log ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteLog(logId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(logId)) {
        return {
          success: false,
          message: 'Invalid log ID'
        };
      }

      const deletedLog = await NotificationLog.findByIdAndDelete(logId);

      if (!deletedLog) {
        return {
          success: false,
          message: 'Notification log not found'
        };
      }

      return {
        success: true,
        data: deletedLog,
        message: 'Notification log deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to delete notification log',
        error: error
      };
    }
  }

  /**
   * Bulk delete logs
   * @param {Array} logIds - Array of log IDs
   * @returns {Promise<Object>} Deletion result
   */
  async bulkDeleteLogs(logIds) {
    try {
      const validIds = logIds.filter(id => mongoose.Types.ObjectId.isValid(id));
      
      if (validIds.length === 0) {
        return {
          success: false,
          message: 'No valid log IDs provided'
        };
      }

      const result = await NotificationLog.deleteMany({
        _id: { $in: validIds }
      });

      return {
        success: true,
        data: {
          deletedCount: result.deletedCount,
          requested: logIds.length,
          validIds: validIds.length
        },
        message: `${result.deletedCount} notification logs deleted successfully`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to delete notification logs',
        error: error
      };
    }
  }

  /**
   * Get logs by user ID
   * @param {String} userId - User ID
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Logs for specific user
   */
  async getLogsByUser(userId, options = {}) {
    try {
      return this.getAllLogs({ userId }, options);
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve logs by user',
        error: error
      };
    }
  }

  /**
   * Get logs by code
   * @param {String} code - Notification code
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Logs with specific code
   */
  async getLogsByCode(code, options = {}) {
    try {
      return this.getAllLogs({ code }, options);
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve logs by code',
        error: error
      };
    }
  }

  /**
   * Get unread notifications for a user
   * @param {String} userId - User ID
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Unread notifications
   */
  async getUnreadNotifications(userId, options = {}) {
    try {
      return this.getAllLogs({ userId, read: false }, options);
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve unread notifications',
        error: error
      };
    }
  }

  /**
   * Get unsent notifications
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Unsent notifications
   */
  async getUnsentNotifications(options = {}) {
    try {
      return this.getAllLogs({ sent: false }, options);
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve unsent notifications',
        error: error
      };
    }
  }

  /**
   * Mark notification as read
   * @param {String} logId - Log ID
   * @returns {Promise<Object>} Updated log
   */
  async markAsRead(logId) {
    try {
      return this.updateLog(logId, { read: true });
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to mark notification as read',
        error: error
      };
    }
  }

  /**
   * Mark notification as sent
   * @param {String} logId - Log ID
   * @returns {Promise<Object>} Updated log
   */
  async markAsSent(logId) {
    try {
      return this.updateLog(logId, { sent: true });
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to mark notification as sent',
        error: error
      };
    }
  }

  /**
   * Mark multiple notifications as read for a user
   * @param {String} userId - User ID
   * @param {Array} logIds - Optional array of specific log IDs
   * @returns {Promise<Object>} Update result
   */
  async markMultipleAsRead(userId, logIds = []) {
    try {
      const query = { userId };
      
      if (logIds.length > 0) {
        const validIds = logIds.filter(id => mongoose.Types.ObjectId.isValid(id));
        query._id = { $in: validIds };
      }

      const result = await NotificationLog.updateMany(
        query,
        { read: true }
      );

      return {
        success: true,
        data: {
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount
        },
        message: `${result.modifiedCount} notifications marked as read`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to mark notifications as read',
        error: error
      };
    }
  }

  /**
   * Get notification statistics for a user
   * @param {String} userId - User ID (optional)
   * @returns {Promise<Object>} Statistics
   */
  async getNotificationStats(userId = null) {
    try {
      const query = userId ? { userId } : {};

      const stats = await NotificationLog.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ['$read', 1, 0] } },
            unread: { $sum: { $cond: ['$read', 0, 1] } },
            sent: { $sum: { $cond: ['$sent', 1, 0] } },
            unsent: { $sum: { $cond: ['$sent', 0, 1] } }
          }
        }
      ]);

      const result = stats.length > 0 ? stats[0] : {
        total: 0,
        read: 0,
        unread: 0,
        sent: 0,
        unsent: 0
      };

      // Remove the _id field
      delete result._id;

      return {
        success: true,
        data: result,
        message: 'Notification statistics retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve notification statistics',
        error: error
      };
    }
  }

  /**
   * Clean up old logs (older than specified days)
   * @param {Number} daysOld - Number of days (default: 90)
   * @returns {Promise<Object>} Cleanup result
   */
  async cleanupOldLogs(daysOld = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const result = await NotificationLog.deleteMany({
        createdAt: { $lt: cutoffDate }
      });

      return {
        success: true,
        data: {
          deletedCount: result.deletedCount,
          cutoffDate
        },
        message: `${result.deletedCount} old notification logs cleaned up`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to cleanup old logs',
        error: error
      };
    }
  }
}

module.exports = new NotificationLogsService();