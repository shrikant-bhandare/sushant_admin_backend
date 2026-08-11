const Notification = require('../models/Notification');
const User = require('../models/users');
const NotificationService = require('../services/NotificationService');
const CustomerNotificationService = require('../services/whatsapp/CustomerNotificationService');
const EmailService = require('../services/EmailService');
const { serverBaseUrl } = require("../config");
const path = require('path');
const fs = require('fs');

class NotificationController {
  
  // Create a new notification
  static async createNotification(req, res) {
    try {
      const {
        title,
        message,
        type,
        targetRoles = [],
        targetUsers = [],
        priority = 'normal',
        requiresAction = false,
        actionUrl = '',
        relatedData = {}
      } = req.body;

      const triggeredBy = {
        userId: req.user._id,
        userName: req.user.name,
        userRole: req.user.role
      };

      // Create notification
      const notification = new Notification({
        title,
        message,
        type,
        triggeredBy,
        targetRoles,
        targetUsers,
        priority,
        requiresAction,
        actionUrl,
        relatedData,
        status: 'draft'
      });

      // Find all target users
      const targetUserIds = new Set(targetUsers);
      
      if (targetRoles.length > 0) {
        const roleUsers = await User.find({ 
          role: { $in: targetRoles },
          isActive: true 
        }).lean();
        
        roleUsers.forEach(user => targetUserIds.add(user._id.toString()));
      }

      // Add recipients and send Firebase notifications
      const notificationService = new NotificationService();
      const firebasePromises = [];

      for (const userId of targetUserIds) {
        const user = await User.findById(userId).lean();
        if (user) {
          notification.recipients.push({
            userId: user._id,
            userName: user.name,
            userRole: user.role
          });

          // Send Firebase notification if user has device tokens
          if (user.deviceTokens && user.deviceTokens.length > 0) {
            const latestToken = user.deviceTokens[user.deviceTokens.length - 1];
            console.log(`🔔 Sending Firebase notification to ${user.name} (${user.role})`);
            
            const firebasePromise = notificationService.sendNotification(
              latestToken.deviceToken,
              title,
              message
            ).catch(error => {
              console.error(`❌ Failed to send Firebase notification to ${user.name}:`, error);
            });
            
            firebasePromises.push(firebasePromise);
          }
        }
      }

      // Save and send
      await notification.save();
      notification.status = 'sent';
      await notification.save();

      // Wait for Firebase notifications
      try {
        await Promise.allSettled(firebasePromises);
      } catch (error) {
        console.error('Some Firebase notifications failed:', error);
      }

      res.status(201).json({
        success: true,
        message: 'Notification created and sent successfully',
        notification: notification
      });

    } catch (error) {
      console.error('Error creating notification:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create notification',
        error: error.message
      });
    }
  }

  // Get notifications for current user
  static async getUserNotifications(req, res) {
    try {
      const userId = req.user._id;
      const {
        page = 1,
        limit = 20,
        unreadOnly = false,
        type = null
      } = req.query;

      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        unreadOnly: unreadOnly === 'true',
        type
      };

      const notifications = await Notification.getNotificationsForUser(userId, options);
      const unreadCount = await Notification.getUnreadCountForUser(userId);

      // Mark as delivered for notifications that aren't delivered yet
      const undeliveredIds = notifications
        .filter(n => {
          const recipient = n.recipients.find(r => r.userId.toString() === userId.toString());
          return recipient && !recipient.delivered;
        })
        .map(n => n._id);

      if (undeliveredIds.length > 0) {
        await Notification.updateMany(
          {
            _id: { $in: undeliveredIds },
            'recipients.userId': userId
          },
          {
            $set: {
              'recipients.$.delivered': true,
              'recipients.$.deliveredAt': new Date()
            }
          }
        );
      }

      // Format notifications for frontend
      const formattedNotifications = notifications.map(notification => {
        const recipient = notification.recipients.find(r => r.userId.toString() === userId.toString());
        
        return {
          id: notification._id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          priority: notification.priority,
          requiresAction: notification.requiresAction,
          actionUrl: notification.actionUrl,
          triggeredBy: notification.triggeredBy,
          relatedData: notification.relatedData,
          createdAt: notification.createdAt,
          read: recipient ? recipient.read : false,
          readAt: recipient ? recipient.readAt : null,
          dismissed: recipient ? recipient.dismissed : false
        };
      });

      res.json({
        success: true,
        notifications: formattedNotifications,
        pagination: {
          page: options.page,
          limit: options.limit,
          total: notifications.length,
          hasMore: notifications.length === options.limit
        },
        unreadCount
      });

    } catch (error) {
      console.error('Error fetching user notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch notifications',
        error: error.message
      });
    }
  }

  // Get unread count only
  static async getUnreadCount(req, res) {
    try {
      const userId = req.user._id;
      const unreadCount = await Notification.getUnreadCountForUser(userId);

      res.json({
        success: true,
        count: unreadCount,
        unreadCount // Keep both for backward compatibility
      });

    } catch (error) {
      console.error('Error fetching unread count:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch unread count',
        error: error.message
      });
    }
  }

  // Mark notification as read
  static async markAsRead(req, res) {
    try {
      const { notificationId } = req.params;
      const userId = req.user._id;

      const result = await Notification.markAsRead(notificationId, userId);

      if (result.modifiedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found or already read'
        });
      }

      res.json({
        success: true,
        message: 'Notification marked as read'
      });

    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark notification as read',
        error: error.message
      });
    }
  }

  // Mark all notifications as read
  static async markAllAsRead(req, res) {
    try {
      const userId = req.user._id;

      const result = await Notification.markAllAsRead(userId);

      res.json({
        success: true,
        message: `${result.modifiedCount} notifications marked as read`
      });

    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark all notifications as read',
        error: error.message
      });
    }
  }

  // Dismiss notification
  static async dismissNotification(req, res) {
    try {
      const { notificationId } = req.params;
      const userId = req.user._id;

      const result = await Notification.dismissNotification(notificationId, userId);

      if (result.modifiedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      res.json({
        success: true,
        message: 'Notification dismissed'
      });

    } catch (error) {
      console.error('Error dismissing notification:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to dismiss notification',
        error: error.message
      });
    }
  }

  // Click notification (track engagement)
  static async clickNotification(req, res) {
    try {
      const { notificationId } = req.params;
      const userId = req.user._id;

      await Notification.updateOne(
        {
          _id: notificationId,
          'recipients.userId': userId
        },
        {
          $set: {
            'recipients.$.clicked': true,
            'recipients.$.clickedAt': new Date(),
            'recipients.$.read': true,
            'recipients.$.readAt': new Date()
          }
        }
      );

      const notification = await Notification.findById(notificationId);
      
      res.json({
        success: true,
        message: 'Notification clicked',
        actionUrl: notification.actionUrl
      });

    } catch (error) {
      console.error('Error tracking notification click:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to track notification click',
        error: error.message
      });
    }
  }

  // Admin: Get all notifications
  static async getAllNotifications(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        type = null,
        status = null,
        userId = null
      } = req.query;

      const query = { status: 'sent' }; // Only show sent notifications
      
      if (type) query.type = type;
      if (status) query.status = status;
      if (userId) query['recipients.userId'] = userId;

      const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .populate('triggeredBy.userId', 'name email role')
        .populate('recipients.userId', 'name email role');

      const total = await Notification.countDocuments(query);
      
      // For admin, show unread count across all notifications
      const adminUserId = req.user._id;
      const unreadCount = await Notification.getUnreadCountForUser(adminUserId);

      res.json({
        success: true,
        notifications,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        },
        unreadCount
      });

    } catch (error) {
      console.error('Error fetching all notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch notifications',
        error: error.message
      });
    }
  }

  // Helper method to create and send notification
  static async createAndSendNotification(data) {
    try {
      const {
        title,
        message,
        type,
        triggeredBy,
        targetRoles = [],
        targetUsers = [],
        priority = 'normal',
        requiresAction = false,
        actionUrl = '',
        relatedData = {}
      } = data;

      console.log("🔔 createAndSendNotification called with:", {
        title,
        targetRoles,
        targetUsers: targetUsers.length
      });

      // Create notification
      const notification = new Notification({
        title,
        message,
        type,
        triggeredBy,
        targetRoles,
        targetUsers,
        priority,
        requiresAction,
        actionUrl,
        relatedData,
        status: 'draft'
      });

      // Find all target users
      const targetUserIds = new Set(targetUsers);
      
      if (targetRoles.length > 0) {
        const roleUsers = await User.find({ 
          role: { $in: targetRoles }
          // isActive: true 
        }).lean();
        
        console.log(`🎯 Found ${roleUsers.length} users with roles:`, targetRoles);
        roleUsers.forEach(user => targetUserIds.add(user._id.toString()));
      }

      // Add recipients and send Firebase notifications
      const notificationService = new NotificationService();
      const firebasePromises = [];

      for (const userId of targetUserIds) {
        const user = await User.findById(userId).lean();
        if (user) {
          notification.recipients.push({
            userId: user._id,
            userName: user.name,
            userRole: user.role
          });

          // Send Firebase notification if user has device tokens
          if (user.deviceTokens && user.deviceTokens.length > 0) {
            // Use the most recent device token
            const latestToken = user.deviceTokens[user.deviceTokens.length - 1];
            console.log(`🔔 Sending Firebase notification to ${user.name} (${user.role})`);
            
            const firebasePromise = notificationService.sendNotification(
              latestToken.deviceToken,
              title,
              message
            ).catch(error => {
              console.error(`❌ Failed to send Firebase notification to ${user.name}:`, error);
              // Don't throw error, just log it
            });
            
            firebasePromises.push(firebasePromise);
          } else {
            console.log(`⚠️  No device tokens found for user ${user.name} (${user.role})`);
          }
        }
      }

      // Save notification to database
      await notification.save();
      notification.status = 'sent';
      await notification.save();

      // Wait for all Firebase notifications to complete (but don't fail if they fail)
      try {
        await Promise.allSettled(firebasePromises);
        console.log(`✅ Completed sending ${firebasePromises.length} Firebase notifications`);
      } catch (error) {
        console.error('❌ Some Firebase notifications failed:', error);
      }

      console.log(`✅ Notification saved to database with ${notification.recipients.length} recipients`);

      return {
        success: true,
        notification,
        firebaseNotificationsSent: firebasePromises.length
      };

    } catch (error) {
      console.error('Error in createAndSendNotification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send Service Order to WhatsApp
  static async sendServiceOrderToWhatsApp(req, res) {
    try {
      const { 
        orderId, 
        ticketNumber, 
        customerName, 
        customerPhone, 
        deviceModel, 
        serviceOrderPdfPath,
        fileUrl 
      } = req.body;

      console.log('📤 Sending service order to WhatsApp:', {
        orderId,
        ticketNumber,
        customerName,
        customerPhone: customerPhone?.substr(0, 6) + '***', // Log partial phone for privacy
        deviceModel,
        fileUrl
      });

      // Validate required parameters
      if (!customerPhone || !ticketNumber || !serviceOrderPdfPath) {
        return res.status(400).json({
          success: false,
          message: 'Missing required parameters: customerPhone, ticketNumber, and serviceOrderPdfPath are required'
        });
      }

      // Clean phone number - ensure it starts with country code
      let phone = customerPhone.toString().trim();
      if (phone.startsWith('0')) {
        phone = '91' + phone.substring(1);
      } else if (!phone.startsWith('91') && phone.length === 10) {
        phone = '91' + phone;
      }

      // Check if file exists
      // The serviceOrderPdfPath should now be the actual file path from multer
      console.log('🔍 Checking file existence:', {
        receivedPath: serviceOrderPdfPath,
        exists: fs.existsSync(serviceOrderPdfPath)
      });
      
      if (!fs.existsSync(serviceOrderPdfPath)) {
        // Try with path construction as fallback
        const constructedPath = path.join(__dirname, '..', serviceOrderPdfPath);
        console.log('🔍 Trying constructed path:', constructedPath);
        
        if (fs.existsSync(constructedPath)) {
          console.log('✅ Found file at constructed path');
        } else {
          console.error('❌ Service order PDF file not found at any path:', {
            directPath: serviceOrderPdfPath,
            constructedPath: constructedPath
          });
          return res.status(404).json({
            success: false,
            message: 'Service order PDF file not found on server',
            debug: {
              attemptedPaths: [serviceOrderPdfPath, constructedPath],
              pathType: 'Upload should provide actual file path'
            }
          });
        }
      }

      // Use CustomerNotificationService to send service order
      const serviceOrderData = {
        customerPhone: phone,
        customerName,
        orderId,
        ticketNumber,
        deviceModel,
        serviceOrderPdfPath: serviceOrderPdfPath, // Use the path directly as provided
        supportPhone: "+91 8623921821"
      };

      const result = await CustomerNotificationService.sendServiceOrderPdf(serviceOrderData);

      if (result.success) {
        console.log('✅ Service order sent successfully via WhatsApp to:', phone);
        
        // Log the notification - using simple console logging and dedicated WhatsApp log
        console.log('📊 Service Order WhatsApp Log:', {
          timestamp: new Date().toISOString(),
          orderId: orderId || null,
          customerPhone: phone,
          messageType: 'service_order_pdf',
          status: 'sent',
          platform: 'whatsapp',
          details: {
            ticketNumber,
            customerName,
            deviceModel,
            fileUrl,
            filePath: serviceOrderPdfPath,
            messageSent: result.details?.messageSent || false,
            pdfSent: result.details?.pdfSent || false
          }
        });

        // Use dedicated WhatsApp message logging
        try {
          const WhatsAppMessageLog = require('../models/WhatsAppMessageLog');
          await WhatsAppMessageLog.create({
            messageType: 'service_order_pdf',
            customerPhone: phone,
            customerName,
            orderId: orderId || null,
            ticketNumber,
            messageText: 'Service order PDF sent with attachment',
            hasAttachment: true,
            attachmentType: 'pdf',
            attachmentPath: serviceOrderPdfPath,
            attachmentUrl: fileUrl,
            status: 'sent',
            platform: 'whatsapp',
            metadata: {
              deviceModel,
              serviceDetails: {
                messageSent: result.details?.messageSent || false,
                pdfSent: result.details?.pdfSent || false
              }
            }
          });
          console.log('✅ WhatsApp message logged to database successfully');
        } catch (logError) {
          console.error('⚠️ Failed to log WhatsApp message (non-critical):', logError.message);
        }

        return res.json({
          success: true,
          message: result.message || 'Service order sent successfully via WhatsApp',
          details: result.details || {
            phone,
            ticketNumber,
            customerName,
            deviceModel
          }
        });
      } else {
        console.error('❌ Failed to send service order via WhatsApp:', result);
        return res.status(500).json({
          success: false,
          message: result.message || 'Failed to send service order via WhatsApp',
          error: result.error || 'Unknown service error',
          details: result.details || null
        });
      }

    } catch (error) {
      console.error('❌ Error in sendServiceOrderToWhatsApp:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error while sending service order',
        error: error.message
      });
    }
  }

  // Send Invoice to WhatsApp
  static async sendInvoiceToWhatsApp(req, res) {
    try {
      const { 
        orderId, 
        ticketNumber, 
        customerName, 
        customerPhone, 
        deviceModel, 
        invoicePdfPath,
        fileUrl 
      } = req.body;

      console.log('📤 Sending invoice to WhatsApp:', {
        orderId,
        ticketNumber,
        customerName,
        customerPhone: customerPhone?.substr(0, 6) + '***', // Log partial phone for privacy
        deviceModel,
        fileUrl
      });

      // Validate required parameters
      if (!customerPhone || !ticketNumber || !invoicePdfPath) {
        return res.status(400).json({
          success: false,
          message: 'Missing required parameters: customerPhone, ticketNumber, and invoicePdfPath are required'
        });
      }

      // Clean phone number - ensure it starts with country code
      let phone = customerPhone.toString().trim();
      if (phone.startsWith('0')) {
        phone = '91' + phone.substring(1);
      } else if (!phone.startsWith('91') && phone.length === 10) {
        phone = '91' + phone;
      }

      // Check if file exists
      console.log('🔍 Checking file existence:', {
        receivedPath: invoicePdfPath,
        exists: fs.existsSync(invoicePdfPath)
      });
      
      if (!fs.existsSync(invoicePdfPath)) {
        // Try with path construction as fallback
        const constructedPath = path.join(__dirname, '..', invoicePdfPath);
        console.log('🔍 Trying constructed path:', constructedPath);
        
        if (fs.existsSync(constructedPath)) {
          console.log('✅ Found file at constructed path');
        } else {
          console.error('❌ Invoice PDF file not found at any path:', {
            directPath: invoicePdfPath,
            constructedPath: constructedPath
          });
          return res.status(404).json({
            success: false,
            message: 'Invoice PDF file not found on server',
            debug: {
              attemptedPaths: [invoicePdfPath, constructedPath],
              pathType: 'Upload should provide actual file path'
            }
          });
        }
      }

      // Use CustomerNotificationService to send invoice
      const invoiceData = {
        customerPhone: phone,
        customerName,
        orderId,
        ticketNumber,
        deviceModel,
        invoicePdfPath: invoicePdfPath, // Use the path directly as provided
        supportPhone: "+91 8623921821"
      };

      const result = await CustomerNotificationService.sendInvoicePdf(invoiceData);

      if (result.success) {
        console.log('✅ Invoice sent successfully via WhatsApp to:', phone);
        
        // Log the notification - using simple console logging and dedicated WhatsApp log
        console.log('📊 Invoice WhatsApp Log:', {
          timestamp: new Date().toISOString(),
          orderId: orderId || null,
          customerPhone: phone,
          messageType: 'invoice_pdf',
          status: 'sent',
          platform: 'whatsapp',
          details: {
            ticketNumber,
            customerName,
            deviceModel,
            fileUrl,
            filePath: invoicePdfPath,
            messageSent: result.details?.messageSent || false,
            pdfSent: result.details?.pdfSent || false
          }
        });

        // Use dedicated WhatsApp message logging
        try {
          const WhatsAppMessageLog = require('../models/WhatsAppMessageLog');
          await WhatsAppMessageLog.create({
            messageType: 'invoice_pdf',
            customerPhone: phone,
            customerName,
            orderId: orderId || null,
            ticketNumber,
            messageText: 'Invoice PDF sent with attachment',
            hasAttachment: true,
            attachmentType: 'pdf',
            attachmentPath: invoicePdfPath,
            attachmentUrl: fileUrl,
            status: 'sent',
            platform: 'whatsapp',
            metadata: {
              deviceModel,
              invoiceDetails: {
                messageSent: result.details?.messageSent || false,
                pdfSent: result.details?.pdfSent || false
              }
            }
          });
          console.log('✅ WhatsApp message logged to database successfully');
        } catch (logError) {
          console.error('⚠️ Failed to log WhatsApp message (non-critical):', logError.message);
        }

        return res.json({
          success: true,
          message: result.message || 'Invoice sent successfully via WhatsApp',
          details: result.details || {
            phone,
            ticketNumber,
            customerName,
            deviceModel
          }
        });
      } else {
        console.error('❌ Failed to send invoice via WhatsApp:', result);
        return res.status(500).json({
          success: false,
          message: result.message || 'Failed to send invoice via WhatsApp',
          error: result.error || 'Unknown service error',
          details: result.details || null
        });
      }

    } catch (error) {
      console.error('❌ Error in sendInvoiceToWhatsApp:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error while sending invoice',
        error: error.message
      });
    }
  }

  // Send Invoice to Email
  static async sendInvoiceToEmail(req, res) {
    try {
      const { 
        orderId, 
        ticketNumber, 
        customerName, 
        customerEmail, 
        deviceModel, 
        totalAmount,
        invoicePdfPath,
        fileUrl 
      } = req.body;

      console.log('📧 Sending invoice to Email:', {
        orderId,
        ticketNumber,
        customerName,
        customerEmail: customerEmail ? customerEmail.substr(0, 3) + '***' : 'not provided',
        deviceModel,
        fileUrl
      });

      // Validate required parameters
      if (!customerEmail) {
        return res.status(400).json({
          success: false,
          message: 'Customer email is required'
        });
      }

      if (!ticketNumber) {
        return res.status(400).json({
          success: false,
          message: 'Ticket number is required'
        });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(customerEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email format'
        });
      }

      // Determine the PDF path
      let pdfPath = invoicePdfPath;
      if (pdfPath && !fs.existsSync(pdfPath)) {
        // Try with path construction as fallback
        const constructedPath = path.join(__dirname, '..', pdfPath);
        if (fs.existsSync(constructedPath)) {
          pdfPath = constructedPath;
          console.log('✅ Found PDF at constructed path:', constructedPath);
        } else {
          console.log('⚠️ Invoice PDF not found, will send email without attachment');
          pdfPath = null;
        }
      }

      // Send email using EmailService
      const result = await EmailService.sendInvoiceEmail({
        customerEmail,
        customerName,
        ticketNumber,
        orderId,
        deviceModel,
        totalAmount,
        invoicePdfPath: pdfPath,
        fileUrl
      });

      if (result.success) {
        console.log('✅ Invoice email sent successfully to:', customerEmail);
        
        // Log the notification
        console.log('📊 Invoice Email Log:', {
          timestamp: new Date().toISOString(),
          orderId: orderId || null,
          customerEmail,
          messageType: 'invoice_email',
          status: 'sent',
          platform: 'email',
          details: {
            ticketNumber,
            customerName,
            deviceModel,
            messageId: result.messageId
          }
        });

        return res.json({
          success: true,
          message: 'Invoice sent successfully via Email',
          messageId: result.messageId,
          details: {
            email: customerEmail,
            ticketNumber,
            customerName,
            deviceModel
          }
        });
      } else {
        console.error('❌ Failed to send invoice via Email:', result);
        return res.status(500).json({
          success: false,
          message: result.message || 'Failed to send invoice via Email',
          error: result.error || 'Unknown service error'
        });
      }

    } catch (error) {
      console.error('❌ Error in sendInvoiceToEmail:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error while sending invoice email',
        error: error.message
      });
    }
  }

  // Send Invoice Link via WhatsApp (lightweight text message with clickable link)
  static async sendInvoiceLinkViaWhatsApp(req, res) {
    try {
      const {
        orderId,
        ticketNumber,
        customerName,
        customerPhone,
        deviceModel,
        invoiceUrl,
        totalAmount,
        type
      } = req.body;

      console.log('🔗 Sending invoice link via WhatsApp:', {
        orderId,
        ticketNumber,
        customerName,
        customerPhone: customerPhone?.toString().substr(0, 6) + '***',
        deviceModel,
        invoiceUrl
      });

      // Validate required parameters
      if (!customerPhone || !ticketNumber || !invoiceUrl) {
        return res.status(400).json({
          success: false,
          message: 'Missing required parameters: customerPhone, ticketNumber, and invoiceUrl are required'
        });
      }

      // Clean phone number - ensure it starts with country code
      let phone = customerPhone.toString().trim();
      if (phone.startsWith('0')) {
        phone = '91' + phone.substring(1);
      } else if (!phone.startsWith('91') && phone.length === 10) {
        phone = '91' + phone;
      }

      // Build the dynamic redirect URL for the invoice
      const baseUrl = serverBaseUrl || `http://localhost:${process.env.PORT || 3000}`;
      const targetUrl = `${baseUrl}/api/invoices/view/${encodeURIComponent(ticketNumber)}`;

      // Create a short URL for security (hides ticket number from the URL)
      const ShortUrl = require('../models/ShortUrl');
      const shortUrlEntry = await ShortUrl.createShortUrl({
        targetUrl,
        ticketNumber,
        type: type || 'invoice',
        createdBy: 'whatsapp-notification',
        metadata: { customerName, deviceModel, totalAmount, orderId },
      });
      const redirectUrl = `${baseUrl}/s/${shortUrlEntry.code}`;

      // Format total amount for display
      const formattedAmount = totalAmount
        ? `₹${Number(totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : '';

      // Build WhatsApp message with clickable short link
      const message = `*Invoice - ${ticketNumber}*\n\nHi ${customerName || 'Valued Customer'}!\n\nYour invoice is ready.\n${formattedAmount ? `\n*Total Amount:* ${formattedAmount}\n` : ''}\n*Invoice Details:*\n- Invoice Number: ${ticketNumber}\n- Device: ${deviceModel || 'Your device'}\n- Date: ${new Date().toLocaleDateString('en-IN')}\n\nTap below to view and download your invoice:\n${redirectUrl}\n\nQuestions? Call us at: +91 8623921821\n\nThank you for choosing Sushant Computerized Mobile Repaire Center!\n\n_Sushant Computerized Mobile Repaire Center Team_`;

      // Get the WhatsApp service and send text-only message (no PDF attachment)
      const whatsAppService = require('../services/whatsapp/WhatsAppService');

      if (!whatsAppService.isReady) {
        return res.status(503).json({
          success: false,
          message: 'WhatsApp service is not connected. Please connect WhatsApp first.'
        });
      }

      const result = await whatsAppService.sendMessage(
        phone,
        message,
        'general',
        { message }
      );

      if (result.success) {
        console.log('✅ Invoice link sent successfully via WhatsApp to:', phone);

        // Log the notification
        try {
          const WhatsAppMessageLog = require('../models/WhatsAppMessageLog');
          await WhatsAppMessageLog.create({
            messageType: 'invoice_link',
            customerPhone: phone,
            customerName,
            orderId: orderId || null,
            ticketNumber,
            messageText: message,
            hasAttachment: false,
            status: 'sent',
            platform: 'whatsapp',
            metadata: {
              deviceModel,
              invoiceUrl,
              redirectUrl,
              totalAmount,
              type: type || 'invoice'
            }
          });
          console.log('✅ WhatsApp invoice link message logged to database');
        } catch (logError) {
          console.error('⚠️ Failed to log WhatsApp message (non-critical):', logError.message);
        }

        return res.json({
          success: true,
          message: 'Invoice link sent successfully via WhatsApp',
          details: {
            phone,
            ticketNumber,
            customerName,
            deviceModel,
            redirectUrl
          }
        });
      } else {
        console.error('❌ Failed to send invoice link via WhatsApp:', result);
        return res.status(500).json({
          success: false,
          message: result.message || 'Failed to send invoice link via WhatsApp',
          error: result.error || 'Unknown service error'
        });
      }

    } catch (error) {
      console.error('❌ Error in sendInvoiceLinkViaWhatsApp:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error while sending invoice link',
        error: error.message
      });
    }
  }
}

module.exports = NotificationController;
