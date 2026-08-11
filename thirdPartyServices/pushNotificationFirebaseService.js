const admin = require('firebase-admin');
const User = require('../models/users');
const NotificationLog = require('../models/notificationLogs');
const notificationTemplateService = require('../services/notificationTemplateService');

class PushNotificationFirebaseService {

//   constructor() {
//     this.initializeFirebase();
//   }

  /**
   * Initialize Firebase Admin SDK
   */
  initializeFirebase() {
    try {
      // Check if Firebase is already initialized
      if (admin.apps.length === 0) {
        // Initialize Firebase Admin SDK
        const serviceAccount = {
          type: process.env.FIREBASE_TYPE,
          project_id: process.env.FIREBASE_PROJECT_ID,
          private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
          private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          client_id: process.env.FIREBASE_CLIENT_ID,
          auth_uri: process.env.FIREBASE_AUTH_URI,
          token_uri: process.env.FIREBASE_TOKEN_URI,
          auth_provider_x509_cert_url: process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL,
          client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL,
        };

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });

        console.log('Firebase Admin SDK initialized successfully');
      }
    } catch (error) {
      console.error('Error initializing Firebase Admin SDK:', error);
    }
  }

  /**
   * Send push notification to a user
   * @param {String} userId - User ID to send notification to
   * @param {String} code - Notification template code
   * @param {Object} data - Additional data for the notification
   * @returns {Promise<Object>} Result of notification sending
   */
  async sendNotification(userId, code, data = {}) {
    try {
      // Get user details
      const user = await User.findById(userId);
      if (!user) {
        return {
          success: false,
          message: 'User not found',
          data: { userId }
        };
      }

      // Check if user has device tokens
      if (!user.deviceTokens ) {
        return {
          success: false,
          message: 'No device tokens found for user',
          data: { userId }
        };
      }
     

      // Get the first device token (0th index)
      const deviceToken = user.deviceTokens.deviceToken;
      if (!deviceToken) {
        return {
          success: false,
          message: 'Device token is empty',
          data: { userId }
        };
      }

      // Get notification template by code
      const templateResult = await notificationTemplateService.getTemplateByCode(code);
      if (!templateResult.success) {
        return {
          success: false,
          message: 'Notification template not found',
          data: { code }
        };
      }

      const template = templateResult.data;

      // Replace placeholders in title and body with data
      let title = template.title;
      let body = template.body;

      // Replace placeholders like {name}, {amount}, etc. with actual data
      Object.keys(data).forEach(key => {
        const placeholder = new RegExp(`{${key}}`, 'g');
        title = title.replace(placeholder, data[key]);
        body = body.replace(placeholder, data[key]);
      });

      // Construct the message
      const message = {
        token: deviceToken,
        notification: {
          title: title,
          body: body,
        },
        data: {
          code: code,
          userId: userId,
          ...data, // Include additional data
        },
        android: {
          notification: {
            priority: 'high',
            sound: 'default',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      // Add image if available in template
      if (template.ImagePath) {
        message.notification.image = template.ImagePath;
      }

      // Send the notification
      const response = await admin.messaging().send(message);

      // Create notification log
      const logData = {
        code: code,
        title: title,
        body: body,
        userId: userId,
        read: false,
        sent: true
      };

      await NotificationLog.create(logData);

      return {
        success: true,
        message: 'Notification sent successfully',
        data: {
          messageId: response,
          userId: userId,
          deviceToken: deviceToken,
          title: title,
          body: body,
          code: code
        }
      };

    } catch (error) {
      console.error('Error sending push notification:', error);

      // Log failed notification
      try {
        const templateResult = await notificationTemplateService.getTemplateByCode(code);
        if (templateResult.success) {
          const template = templateResult.data;
          let title = template.title;
          let body = template.body;

          // Replace placeholders with data
          Object.keys(data).forEach(key => {
            const placeholder = new RegExp(`{${key}}`, 'g');
            title = title.replace(placeholder, data[key]);
            body = body.replace(placeholder, data[key]);
          });

          const logData = {
            code: code,
            title: title,
            body: body,
            userId: userId,
            read: false,
            sent: false
          };

          await NotificationLog.create(logData);
        }
      } catch (logError) {
        console.error('Error creating failed notification log:', logError);
      }

      return {
        success: false,
        message: 'Failed to send notification',
        error: error.message,
        data: { userId, code }
      };
    }
  }

  /**
   * Send notification to multiple users
   * @param {Array} userIds - Array of user IDs
   * @param {String} code - Notification template code
   * @param {Object} data - Additional data for the notification
   * @returns {Promise<Object>} Result of bulk notification sending
   */
  async sendBulkNotification(userIds, code, data = {}) {
    try {
      const results = [];
      const promises = userIds.map(userId => 
        this.sendNotification(userId, code, data)
      );

      const responses = await Promise.allSettled(promises);
      
      responses.forEach((response, index) => {
        if (response.status === 'fulfilled') {
          results.push({
            userId: userIds[index],
            ...response.value
          });
        } else {
          results.push({
            userId: userIds[index],
            success: false,
            message: 'Promise rejected',
            error: response.reason
          });
        }
      });

      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;

      return {
        success: true,
        message: `Bulk notification completed. ${successCount} sent, ${failureCount} failed`,
        data: {
          total: userIds.length,
          successful: successCount,
          failed: failureCount,
          results: results
        }
      };

    } catch (error) {
      console.error('Error sending bulk notifications:', error);
      return {
        success: false,
        message: 'Failed to send bulk notifications',
        error: error.message
      };
    }
  }

  /**
   * Send notification to users by role
   * @param {String} role - User role to send notification to
   * @param {String} code - Notification template code
   * @param {Object} data - Additional data for the notification
   * @returns {Promise<Object>} Result of role-based notification sending
   */
  async sendNotificationByRole(role, code, data = {}) {
    try {
      // Get all users with the specified role and have device tokens
      const users = await User.find({
        role: role,
        'deviceTokens.0': { $exists: true }
      });

      if (users.length === 0) {
        return {
          success: false,
          message: `No users found with role ${role} or no device tokens`,
          data: { role }
        };
      }

      const userIds = users.map(user => user._id.toString());
      return await this.sendBulkNotification(userIds, code, data);

    } catch (error) {
      console.error('Error sending notification by role:', error);
      return {
        success: false,
        message: 'Failed to send notification by role',
        error: error.message,
        data: { role }
      };
    }
  }

  /**
   * Update user device token
   * @param {String} userId - User ID
   * @param {String} deviceToken - New device token
   * @returns {Promise<Object>} Result of token update
   */
  async updateDeviceToken(userId, deviceToken) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      // Add new device token at the beginning of the array
      user.deviceTokens={
        deviceToken: deviceToken,
        deviceTokenDate: new Date()
      };



      await user.save();

      return {
        success: true,
        message: 'Device token updated successfully',
        data: { userId, deviceToken }
      };

    } catch (error) {
      console.error('Error updating device token:', error);
      return {
        success: false,
        message: 'Failed to update device token',
        error: error.message
      };
    }
  }
}

module.exports = new PushNotificationFirebaseService();