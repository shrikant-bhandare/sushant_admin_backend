const whatsAppService = require('../services/whatsapp/WhatsAppService');
const User = require('../models/users');

/**
 * WhatsApp Controller for Sushant Computerized Mobile Repaire Center Admin System
 * Handles WhatsApp automation API endpoints
 */
class WhatsAppController {

    /**
     * Initialize WhatsApp service
     * POST /api/whatsapp/initialize
     */
    static async initializeWhatsApp(req, res) {
        try {
            // Check if already initializing
            if (whatsAppService.isInitializing) {
                return res.json({
                    success: false,
                    message: 'WhatsApp service is already initializing. Please wait...',
                    status: whatsAppService.getStatus()
                });
            }

            // Check if already ready
            if (whatsAppService.isReady) {
                return res.json({
                    success: true,
                    message: 'WhatsApp service is already running',
                    status: whatsAppService.getStatus()
                });
            }

            await whatsAppService.initialize();
            
            res.json({
                success: true,
                message: 'WhatsApp service initialization started. Check QR code in console.',
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error('Error initializing WhatsApp:', error);
            
            // Provide specific error messages for common issues
            let errorMessage = 'Failed to initialize WhatsApp service';
            if (error.message.includes('Execution context was destroyed')) {
                errorMessage = 'WhatsApp initialization failed due to browser context issues. Retrying automatically...';
            } else if (error.message.includes('timeout')) {
                errorMessage = 'WhatsApp initialization timed out. Please try again.';
            } else if (error.message.includes('Protocol error')) {
                errorMessage = 'Browser protocol error. The service will retry automatically.';
            }
            
            res.status(500).json({
                success: false,
                message: errorMessage,
                error: error.message,
                status: whatsAppService.getStatus()
            });
        }
    }

    /**
     * Simple initialize WhatsApp service (minimal configuration)
     * POST /api/whatsapp/simple-initialize
     */
    static async simpleInitializeWhatsApp(req, res) {
        try {
            // Check if already initializing
            if (whatsAppService.isInitializing) {
                return res.json({
                    success: false,
                    message: 'WhatsApp service is already initializing. Please wait...',
                    status: whatsAppService.getStatus()
                });
            }

            // Check if already ready
            if (whatsAppService.isReady) {
                return res.json({
                    success: true,
                    message: 'WhatsApp service is already running',
                    status: whatsAppService.getStatus()
                });
            }

            await whatsAppService.initializeSimple();
            
            res.json({
                success: true,
                message: 'WhatsApp service simple initialization completed',
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error('Error simple initializing WhatsApp:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to initialize WhatsApp service in simple mode',
                error: error.message,
                status: whatsAppService.getStatus()
            });
        }
    }

    /**
     * Force initialize WhatsApp service (clears session first)
     * POST /api/whatsapp/force-initialize
     */
    static async forceInitializeWhatsApp(req, res) {
        try {
            const result = await whatsAppService.forceInitialize();
            
            res.json({
                success: result.success,
                message: result.message || 'WhatsApp service force initialization completed',
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error('Error force initializing WhatsApp:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to force initialize WhatsApp service',
                error: error.message,
                status: whatsAppService.getStatus()
            });
        }
    }

    /**
     * Get WhatsApp service status
     * GET /api/whatsapp/status
     */
    static async getWhatsAppStatus(req, res) {
        try {
            const status = whatsAppService.getStatus();
            
            res.json({
                success: true,
                status: status,
                message: status.isReady ? 'WhatsApp service is ready' : 
                        status.isInitializing ? 'WhatsApp service is initializing' : 
                        'WhatsApp service is not ready'
            });
        } catch (error) {
            console.error('Error getting WhatsApp status:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get WhatsApp status',
                error: error.message
            });
        }
    }

    /**
     * Get QR code for WhatsApp authentication
     * GET /api/whatsapp/qr-code
     */
    static async getQRCode(req, res) {
        try {
            const status = whatsAppService.getStatus();
            
            if (status.isReady) {
                return res.json({
                    success: false,
                    message: 'WhatsApp is already authenticated',
                    status: status
                });
            }

            if (!status.hasQRCode) {
                return res.json({
                    success: false,
                    message: 'QR code not available. Please initialize WhatsApp service first.',
                    status: status
                });
            }

            res.json({
                success: true,
                message: 'QR code retrieved successfully',
                qrCodeDataURL: status.qrCodeDataURL,
                status: status
            });
        } catch (error) {
            console.error('Error getting QR code:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get QR code',
                error: error.message
            });
        }
    }

    /**
     * Get received messages
     * GET /api/whatsapp/messages/received
     */
    static async getReceivedMessages(req, res) {
        try {
            const { limit = 50 } = req.query;
            const messages = whatsAppService.getReceivedMessages(parseInt(limit));
            
            res.json({
                success: true,
                messages: messages,
                count: messages.length,
                message: 'Received messages retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting received messages:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get received messages',
                error: error.message
            });
        }
    }

    /**
     * Get sent messages
     * GET /api/whatsapp/messages/sent
     */
    static async getSentMessages(req, res) {
        try {
            const { limit = 50 } = req.query;
            const messages = whatsAppService.getSentMessages(parseInt(limit));
            
            res.json({
                success: true,
                messages: messages,
                count: messages.length,
                message: 'Sent messages retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting sent messages:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get sent messages',
                error: error.message
            });
        }
    }

    /**
     * Get all contacts
     * GET /api/whatsapp/contacts
     */
    static async getContacts(req, res) {
        try {
            const contacts = whatsAppService.getContacts();
            
            res.json({
                success: true,
                contacts: contacts,
                count: contacts.length,
                message: 'Contacts retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting contacts:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get contacts',
                error: error.message
            });
        }
    }

    /**
     * Get conversation with specific contact
     * GET /api/whatsapp/conversation/:phoneNumber
     */
    static async getConversation(req, res) {
        try {
            const { phoneNumber } = req.params;
            const { limit = 20 } = req.query;
            
            if (!phoneNumber) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone number is required'
                });
            }

            const conversation = whatsAppService.getConversation(phoneNumber, parseInt(limit));
            
            res.json({
                success: true,
                conversation: conversation,
                count: conversation.length,
                phoneNumber: phoneNumber,
                message: 'Conversation retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting conversation:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get conversation',
                error: error.message
            });
        }
    }

    /**
     * Send test WhatsApp message
     * POST /api/whatsapp/send-test
     */
    static async sendTestMessage(req, res) {
        try {
            const { phoneNumber, message } = req.body;

            if (!phoneNumber || !message) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone number and message are required'
                });
            }

            const result = await whatsAppService.sendMessage(phoneNumber, message);

            res.json({
                success: result.success,
                message: result.success ? 'Message sent successfully' : 'Failed to send message',
                result: result
            });
        } catch (error) {
            console.error('Error sending test message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send test message',
                error: error.message
            });
        }
    }

    /**
     * Send notification via WhatsApp
     * POST /api/whatsapp/send-notification
     */
    static async sendNotification(req, res) {
        try {
            const { userId, notificationType, notificationData, customMessage } = req.body;

            if (!userId) {
                return res.status(400).json({
                    success: false,
                    message: 'User ID is required'
                });
            }

            // Get user phone number
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            if (!user.phoneNumber) {
                return res.status(400).json({
                    success: false,
                    message: 'User phone number not available'
                });
            }

            // Create notification object
            const notification = {
                type: notificationType || 'general',
                message: customMessage || 'You have a new notification',
                data: notificationData || {},
                createdAt: new Date()
            };

            const result = await whatsAppService.sendNotificationMessage(notification, user.phoneNumber);

            res.json({
                success: result.success,
                message: result.success ? 'Notification sent via WhatsApp' : 'Failed to send WhatsApp notification',
                result: result,
                user: {
                    id: user._id,
                    name: user.name,
                    phoneNumber: user.phoneNumber
                }
            });
        } catch (error) {
            console.error('Error sending WhatsApp notification:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send WhatsApp notification',
                error: error.message
            });
        }
    }

    /**
     * Send bulk WhatsApp notifications
     * POST /api/whatsapp/send-bulk
     */
    static async sendBulkNotifications(req, res) {
        try {
            const { userIds, notificationType, notificationData, customMessage } = req.body;

            if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'User IDs array is required'
                });
            }

            // Get users with phone numbers
            const users = await User.find({
                _id: { $in: userIds },
                phoneNumber: { $exists: true, $ne: null, $ne: '' }
            });

            if (users.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No users found with valid phone numbers'
                });
            }

            // Prepare notification object
            const notification = {
                type: notificationType || 'general',
                message: customMessage || 'You have a new notification',
                data: notificationData || {},
                createdAt: new Date()
            };

            // Prepare recipients
            const recipients = users.map(user => ({
                userId: user._id,
                userName: user.name,
                phoneNumber: user.phoneNumber,
                notification: notification
            }));

            const results = await whatsAppService.sendBulkMessages(recipients);

            const successful = results.filter(r => r.result.success).length;
            const failed = results.length - successful;

            res.json({
                success: true,
                message: `Bulk notifications sent: ${successful} successful, ${failed} failed`,
                results: results,
                summary: {
                    total: results.length,
                    successful: successful,
                    failed: failed
                }
            });
        } catch (error) {
            console.error('Error sending bulk WhatsApp notifications:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send bulk WhatsApp notifications',
                error: error.message
            });
        }
    }

    /**
     * Send notification to all users of specific role
     * POST /api/whatsapp/send-to-role
     */
    static async sendNotificationToRole(req, res) {
        try {
            const { role, notificationType, notificationData, customMessage } = req.body;

            if (!role) {
                return res.status(400).json({
                    success: false,
                    message: 'Role is required'
                });
            }

            // Get users by role with phone numbers
            const users = await User.find({
                role: role,
                phoneNumber: { $exists: true, $ne: null, $ne: '' },
                isActive: { $ne: false }
            });

            if (users.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: `No active users found with phone numbers for role: ${role}`
                });
            }

            // Prepare notification object
            const notification = {
                type: notificationType || 'general',
                message: customMessage || `You have a new notification for ${role}`,
                data: notificationData || {},
                createdAt: new Date()
            };

            // Prepare recipients
            const recipients = users.map(user => ({
                userId: user._id,
                userName: user.name,
                userRole: user.role,
                phoneNumber: user.phoneNumber,
                notification: notification
            }));

            const results = await whatsAppService.sendBulkMessages(recipients);

            const successful = results.filter(r => r.result.success).length;
            const failed = results.length - successful;

            res.json({
                success: true,
                message: `Role-based notifications sent to ${role}: ${successful} successful, ${failed} failed`,
                results: results,
                summary: {
                    role: role,
                    total: results.length,
                    successful: successful,
                    failed: failed
                }
            });
        } catch (error) {
            console.error('Error sending role-based WhatsApp notifications:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send role-based WhatsApp notifications',
                error: error.message
            });
        }
    }

    /**
     * Logout WhatsApp service
     * POST /api/whatsapp/logout
     */
    static async logoutWhatsApp(req, res) {
        try {
            const result = await whatsAppService.logout();
            
            res.json({
                success: result.success,
                message: result.message || 'WhatsApp service logged out successfully'
            });
        } catch (error) {
            console.error('Error logging out WhatsApp:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to logout WhatsApp service',
                error: error.message
            });
        }
    }

    /**
     * Restart WhatsApp service
     * POST /api/whatsapp/restart
     */
    static async restartWhatsApp(req, res) {
        try {
            const result = await whatsAppService.restart();
            
            res.json({
                success: result.success,
                message: result.message || 'WhatsApp service restart initiated',
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error('Error restarting WhatsApp:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to restart WhatsApp service',
                error: error.message
            });
        }
    }

    /**
     * Get available message templates
     * GET /api/whatsapp/templates
     */
    static async getMessageTemplates(req, res) {
        try {
            const templates = [
                'sale_order_created',
                'task_assigned_notification',
                'diagnostic_completed_notification',
                'part_request_approved_notification',
                'inventory_update_notification',
                'ticket_updated',
                'system_alert',
                'general'
            ];

            res.json({
                success: true,
                templates: templates,
                message: 'Available message templates retrieved'
            });
        } catch (error) {
            console.error('Error getting templates:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get message templates',
                error: error.message
            });
        }
    }

    /**
     * Get detailed connection status
     * GET /api/whatsapp/status/detailed
     */
    static async getDetailedStatus(req, res) {
        try {
            const status = whatsAppService.getDetailedStatus();
            
            res.json({
                success: true,
                status: status,
                message: 'Detailed status retrieved'
            });
        } catch (error) {
            console.error('Error getting detailed status:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get detailed status',
                error: error.message
            });
        }
    }

    /**
     * Enable/disable auto-reconnect
     * POST /api/whatsapp/auto-reconnect
     */
    static async setAutoReconnect(req, res) {
        try {
            const { enabled } = req.body;
            
            if (typeof enabled !== 'boolean') {
                return res.status(400).json({
                    success: false,
                    message: 'enabled parameter must be a boolean'
                });
            }

            const result = whatsAppService.setAutoReconnect(enabled);
            
            res.json({
                success: true,
                ...result,
                status: whatsAppService.getConnectionStatus()
            });
        } catch (error) {
            console.error('Error setting auto-reconnect:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to set auto-reconnect',
                error: error.message
            });
        }
    }

    /**
     * Force reconnect WhatsApp
     * POST /api/whatsapp/force-reconnect
     */
    static async forceReconnect(req, res) {
        try {
            const result = await whatsAppService.forceReconnect();
            
            res.json({
                success: result.success,
                message: result.message,
                status: result.status || whatsAppService.getConnectionStatus(),
                error: result.error
            });
        } catch (error) {
            console.error('Error forcing reconnect:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to force reconnect',
                error: error.message
            });
        }
    }

    /**
     * Get connection history/logs
     * GET /api/whatsapp/connection-logs
     */
    static async getConnectionLogs(req, res) {
        try {
            const status = whatsAppService.getDetailedStatus();
            
            // Create connection log summary
            const logs = {
                currentStatus: status.connectionState,
                isReady: status.isReady,
                reconnectAttempts: status.reconnectAttempts,
                lastActivity: new Date(status.lastActivity).toISOString(),
                uptime: status.uptime,
                autoReconnectEnabled: status.settings.autoReconnect,
                sessionExists: status.sessionExists,
                messagesInQueue: status.queuedMessages,
                totalMessagesSent: status.sentMessagesCount,
                totalMessagesReceived: status.receivedMessagesCount,
                timestamp: new Date().toISOString()
            };
            
            res.json({
                success: true,
                logs: logs,
                message: 'Connection logs retrieved'
            });
        } catch (error) {
            console.error('Error getting connection logs:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get connection logs',
                error: error.message
            });
        }
    }

    /**
     * Try different initialization methods
     * POST /api/whatsapp/initialize-with-fallback
     */
    static async initializeWithFallback(req, res) {
        try {
            await whatsAppService.initializeWithFallback();
            
            res.json({
                success: true,
                message: 'WhatsApp initialized successfully with fallback methods',
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error('Error with fallback initialization:', error);
            res.status(500).json({
                success: false,
                message: 'All initialization methods failed',
                error: error.message,
                status: whatsAppService.getStatus()
            });
        }
    }

    /**
     * Initialize with specific method
     * POST /api/whatsapp/initialize/:method
     */
    static async initializeWithMethod(req, res) {
        try {
            const { method } = req.params;
            let result;

            switch (method) {
                case 'enhanced':
                    result = await whatsAppService.initialize();
                    break;
                case 'simple':
                    result = await whatsAppService.initializeSimple();
                    break;
                case 'minimal':
                    result = await whatsAppService.initializeMinimal();
                    break;
                case 'compatibility':
                    result = await whatsAppService.initializeCompatibility();
                    break;
                default:
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid method. Use: enhanced, simple, minimal, or compatibility'
                    });
            }

            res.json({
                success: true,
                message: `WhatsApp initialized successfully with ${method} method`,
                status: whatsAppService.getStatus()
            });
        } catch (error) {
            console.error(`Error with ${req.params.method} initialization:`, error);
            res.status(500).json({
                success: false,
                message: `${req.params.method} initialization failed`,
                error: error.message,
                status: whatsAppService.getStatus()
            });
        }
    }

    /**
     * Quick connection test
     * GET /api/whatsapp/test-connection
     */
    static async testConnection(req, res) {
        try {
            const status = whatsAppService.getStatus();
            
            // Additional diagnostics
            const diagnostics = {
                puppeteerAvailable: true, // Basic check
                sessionPath: whatsAppService.sessionPath,
                sessionExists: status.hasSession,
                nodeVersion: process.version,
                platform: process.platform,
                arch: process.arch,
                memory: process.memoryUsage(),
                timestamp: new Date().toISOString()
            };

            res.json({
                success: true,
                status: status,
                diagnostics: diagnostics,
                message: 'Connection test completed'
            });
        } catch (error) {
            console.error('Error testing connection:', error);
            res.status(500).json({
                success: false,
                message: 'Connection test failed',
                error: error.message
            });
        }
    }
}

module.exports = WhatsAppController;
