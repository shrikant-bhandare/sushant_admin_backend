const whatsAppService = require('../services/whatsapp/WhatsAppService');

/**
 * WhatsApp Integration for Notification System
 * 
 * This module extends the existing notification system to optionally
 * send WhatsApp messages alongside regular push notifications.
 */

/**
 * Enhanced notification sender that includes WhatsApp functionality
 */
async function sendEnhancedNotificationToRole(role, title, body, options = {}) {
    try {
        const User = require('../models/users');
        
        // Find users with the target role
        const users = await User.find({ 
            role: role,
            isActive: { $ne: false }
        });

        if (users.length === 0) {
            console.log(`No active users found for role: ${role}`);
            return;
        }

        // Send regular push notifications (existing functionality)
        const NotificationService = require("../services/NotificationService");
        const notificationService = new NotificationService();
        
        for (const user of users) {
            if (user.deviceTokens && user.deviceTokens.deviceToken) {
                try {
                    await notificationService.sendNotification(
                        user.deviceTokens.deviceToken,
                        title,
                        body,
                        user.name,
                        role
                    );
                } catch (pushError) {
                    console.error(`Failed to send push notification to ${user.name}:`, pushError);
                }
            }
        }

        // Send WhatsApp notifications if enabled and WhatsApp service is ready
        if (options.enableWhatsApp && whatsAppService.getStatus().isReady) {
            console.log(`📱 Sending WhatsApp notifications to ${role} users...`);
            
            // Prepare notification object for WhatsApp
            const notification = {
                type: options.type || 'general',
                message: body,
                data: {
                    title: title,
                    role: role,
                    ...options.relatedData
                },
                createdAt: new Date()
            };

            // Send to users with phone numbers
            const usersWithPhones = users.filter(user => 
                user.phoneNumber && user.phoneNumber.trim() !== ''
            );

            if (usersWithPhones.length > 0) {
                const recipients = usersWithPhones.map(user => ({
                    userId: user._id,
                    userName: user.name,
                    userRole: user.role,
                    phoneNumber: user.phoneNumber,
                    notification: notification
                }));

                try {
                    await whatsAppService.sendBulkMessages(recipients);
                    console.log(`✅ WhatsApp notifications sent to ${usersWithPhones.length} ${role} users`);
                } catch (whatsappError) {
                    console.error(`❌ Failed to send WhatsApp notifications to ${role}:`, whatsappError);
                }
            } else {
                console.log(`⚠️ No ${role} users have phone numbers for WhatsApp notifications`);
            }
        }

        // Save notification to database (existing functionality)
        const { saveNotificationToDatabase } = require('./notificationUtils');
        await saveNotificationToDatabase(title, body, options.triggeredUserId || 'system', role, {
            type: options.type || 'general',
            priority: options.priority || 'normal',
            triggeredUserId: options.triggeredUserId || 'system',
            triggeredUserName: options.triggeredUserName || 'System',
            triggeredUserRole: options.triggeredUserRole || 'admin',
            requiresAction: options.requiresAction || false,
            actionUrl: options.actionUrl || '',
            relatedData: options.relatedData || {}
        });

    } catch (error) {
        console.error(`❌ Error in enhanced notification to role ${role}:`, error);
    }
}

/**
 * Enhanced notification sender for single user
 */
async function sendEnhancedNotificationToUser(userId, title, body, options = {}) {
    try {
        const User = require('../models/users');
        const user = await User.findById(userId);
        
        if (!user) {
            console.log(`User not found: ${userId}`);
            return;
        }

        // Send regular push notification
        if (user.deviceTokens && user.deviceTokens.deviceToken) {
            const NotificationService = require("../services/NotificationService");
            const notificationService = new NotificationService();
            
            try {
                await notificationService.sendNotification(
                    user.deviceTokens.deviceToken,
                    title,
                    body,
                    user.name,
                    user.role
                );
            } catch (pushError) {
                console.error(`Failed to send push notification to ${user.name}:`, pushError);
            }
        }

        // Send WhatsApp notification if enabled
        if (options.enableWhatsApp && whatsAppService.getStatus().isReady && user.phoneNumber) {
            const notification = {
                type: options.type || 'general',
                message: body,
                data: {
                    title: title,
                    userId: userId,
                    ...options.relatedData
                },
                createdAt: new Date()
            };

            try {
                await whatsAppService.sendNotificationMessage(notification, user.phoneNumber);
                console.log(`✅ WhatsApp notification sent to ${user.name}`);
            } catch (whatsappError) {
                console.error(`❌ Failed to send WhatsApp notification to ${user.name}:`, whatsappError);
            }
        }

        // Save notification to database
        const { saveNotificationToDatabase } = require('./notificationUtils');
        await saveNotificationToDatabase(title, body, userId, user.role, {
            type: options.type || 'general',
            priority: options.priority || 'normal',
            triggeredUserId: options.triggeredUserId || userId,
            triggeredUserName: options.triggeredUserName || user.name,
            triggeredUserRole: options.triggeredUserRole || user.role,
            requiresAction: options.requiresAction || false,
            actionUrl: options.actionUrl || '',
            relatedData: options.relatedData || {}
        });

    } catch (error) {
        console.error(`❌ Error in enhanced notification to user ${userId}:`, error);
    }
}

/**
 * Enhanced notification system based on status with WhatsApp integration
 */
async function sendEnhancedNotificationBasedOnStatus(status, data, options = {}) {
    const whatsAppEnabled = options.enableWhatsApp || false;
    
    switch (status) {
        case "TICKET_CREATED":
            await sendEnhancedNotificationToRole(
                "admin",
                "Sale Order Created",
                `Dear Admin. A new sale order ${data.ticketNumber} has been created.`,
                { 
                    type: 'sale_order_created', 
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    triggeredUserId: data.triggeredUserId,
                    triggeredUserName: data.triggeredUserName,
                    triggeredUserRole: data.triggeredUserRole,
                    relatedData: { 
                        ticketNumber: data.ticketNumber,
                        orderId: data.ticketNumber,
                        customerName: data.customerName,
                        total: data.total,
                        status: 'created'
                    }
                }
            );
            await sendEnhancedNotificationToRole(
                "receptionist",
                "Sale Order Created",
                `Dear Receptionist. A new sale order ${data.ticketNumber} has been created.`,
                { 
                    type: 'sale_order_created', 
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    triggeredUserId: data.triggeredUserId,
                    triggeredUserName: data.triggeredUserName,
                    triggeredUserRole: data.triggeredUserRole,
                    relatedData: { 
                        ticketNumber: data.ticketNumber,
                        orderId: data.ticketNumber,
                        customerName: data.customerName,
                        total: data.total,
                        status: 'created'
                    }
                }
            );
            break;

        case "DIAGNOSTIC_REPORT_CREATED":
            await sendEnhancedNotificationToRole(
                "admin",
                "Diagnostic Report Created",
                `Dear Admin. A new diagnostic report for ticket ${data.ticketNumber} has been created.`,
                {
                    type: 'diagnostic_completed_notification',
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        ticketId: data.ticketNumber,
                        deviceType: data.deviceType,
                        issuesCount: data.issuesCount || 1,
                        estimatedCost: data.estimatedCost || 0
                    }
                }
            );
            await sendEnhancedNotificationToRole(
                "receptionist",
                "Diagnostic Report Created",
                `Dear Receptionist. A new diagnostic report for ticket ${data.ticketNumber} has been created.`,
                {
                    type: 'diagnostic_completed_notification',
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        ticketId: data.ticketNumber,
                        deviceType: data.deviceType,
                        issuesCount: data.issuesCount || 1,
                        estimatedCost: data.estimatedCost || 0
                    }
                }
            );
            break;

        case "TASK_ASSIGNED":
            await sendEnhancedNotificationToRole(
                "technician",
                "Task Assigned",
                `Dear Technician. A new task for ticket ${data.ticketNumber} has been assigned to you.`,
                {
                    type: 'task_assigned_notification',
                    priority: 'high',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        taskTitle: data.taskName || 'Device Repair',
                        ticketId: data.ticketNumber,
                        priority: 'high',
                        dueDate: data.dueDate || new Date(Date.now() + 24*60*60*1000).toISOString()
                    }
                }
            );
            break;

        case "PART_REQUEST_APPROVED":
            await sendEnhancedNotificationToRole(
                "technician",
                "Part Request Approved",
                `Dear Technician. Your part request for ticket ${data.ticketNumber} has been approved.`,
                {
                    type: 'part_request_approved_notification',
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        partName: data.parts?.map(p => p.partName).join(', ') || 'Parts',
                        quantity: data.parts?.map(p => p.quantity).join(', ') || '1',
                        requestId: data.requestId || data.ticketNumber
                    }
                }
            );
            break;

        case "INVENTORY_UPDATE":
            await sendEnhancedNotificationToRole(
                "manager",
                "Inventory Update",
                `Dear Manager. Inventory levels have been updated.`,
                {
                    type: 'inventory_update_notification',
                    priority: 'normal',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        itemName: data.itemName || 'Inventory Items',
                        newQuantity: data.newQuantity || 0,
                        status: data.status || 'updated'
                    }
                }
            );
            break;

        case "SYSTEM_ALERT":
            await sendEnhancedNotificationToRole(
                "admin",
                "System Alert",
                data.message || "System alert notification",
                {
                    type: 'system_alert',
                    priority: 'high',
                    enableWhatsApp: whatsAppEnabled,
                    relatedData: {
                        alertMessage: data.message,
                        severity: data.severity || 'high',
                        timestamp: new Date().toISOString()
                    }
                }
            );
            break;

        default:
            console.log(`Unknown notification status: ${status}`);
    }
}

/**
 * Auto-initialize WhatsApp service on startup (optional)
 */
async function initializeWhatsAppService() {
    try {
        console.log('🚀 Auto-initializing WhatsApp service...');
        await whatsAppService.initialize();
        console.log('✅ WhatsApp service auto-initialization completed');
    } catch (error) {
        console.error('❌ WhatsApp service auto-initialization failed:', error);
        console.log('💡 You can manually initialize it via /api/whatsapp/initialize endpoint');
    }
}

module.exports = {
    sendEnhancedNotificationToRole,
    sendEnhancedNotificationToUser,
    sendEnhancedNotificationBasedOnStatus,
    initializeWhatsAppService,
    whatsAppService
};
