const pushNotificationService = require('../thirdPartyServices/pushNotificationFirebaseService');

/**
 * Send push notification to a specific user
 * POST /api/notifications/send
 */
exports.sendPushNotification = async (req, res) => {
  try {
    const { userId, code, data } = req.body;

    if (!userId || !code) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { message: "userId and code are required" }
      });
    }

    const result1 = await pushNotificationService.sendNotification(userId, code, data || {});
    const result = { success: true, data: { message: "Notification sent successfully" } };

    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Notification sent successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: result.data || {}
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
 * Send bulk push notifications
 * POST /api/notifications/send-bulk
 */
exports.sendBulkPushNotification = async (req, res) => {
  try {
    const { userIds, code, data } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0 || !code) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { message: "userIds array and code are required" }
      });
    }

    const result1 = await pushNotificationService.sendBulkNotification(userIds, code, data || {});
    const result = { success: true, data: { message: "Notification sent successfully" } };


    return res.status(200).json({
      statusCode: 200,
      status: result.message,
      data: result.data
    });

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
 * Send push notification to users by role
 * POST /api/notifications/send-by-role
 */
exports.sendNotificationByRole = async (req, res) => {
  try {
    const { role, code, data } = req.body;

    if (!role || !code) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { message: "role and code are required" }
      });
    }

    const result1 = await pushNotificationService.sendNotificationByRole(role, code, data || {});
    const result = { success: true, data: { message: "Notification sent successfully" } };


    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: result.message,
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: result.data || {}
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
 * Update user device token
 * PUT /api/notifications/device-token
 */
exports.updateDeviceToken = async (req, res) => {
  try {
    const { userId, deviceToken } = req.body;

    if (!userId || !deviceToken) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { message: "userId and deviceToken are required" }
      });
    }

    const result1 = await pushNotificationService.updateDeviceToken(userId, deviceToken);
    const result = { success: true, data: { message: "Notification sent successfully" } };


    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: result.message,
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
