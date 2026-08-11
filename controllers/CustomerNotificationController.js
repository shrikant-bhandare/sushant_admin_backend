/**
 * Customer Notification Controller
 * 
 * This controller handles automated WhatsApp notifications for customers
 * throughout the sales order lifecycle
 */

const customerNotificationService = require('../services/whatsapp/CustomerNotificationService');
const fs = require('fs');
const path = require('path');

class CustomerNotificationController {
    /**
     * Send order created notification
     * POST /api/customer-notifications/order-created
     */
    static async sendOrderCreatedNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                issueDescription,
                estimatedTime,
                supportPhone
            } = req.body;

            // Validate required fields
            if (!customerName || !customerPhone || !orderId || !deviceModel) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, deviceModel'
                });
            }

            const result = await customerNotificationService.sendOrderCreatedMessage({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                issueDescription,
                estimatedTime,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Order created notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending order created notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send diagnosis completed notification with PDF
     * POST /api/customer-notifications/diagnosis-completed
     */
    static async sendDiagnosisCompletedNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                issuesFound,
                repairCost,
                timeRequired,
                serviceOrderPdfPath,
                supportPhone
            } = req.body;

            // Validate required fields
            if (!customerName || !customerPhone || !orderId || !deviceModel) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, deviceModel'
                });
            }

            const result = await customerNotificationService.sendDiagnosisCompletedMessage({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                issuesFound,
                repairCost,
                timeRequired,
                serviceOrderPdfPath,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Diagnosis completed notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending diagnosis completed notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send repair started notification
     * POST /api/customer-notifications/repair-started
     */
    static async sendRepairStartedNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                expectedCompletion,
                currentStage,
                supportPhone
            } = req.body;

            if (!customerName || !customerPhone || !orderId || !deviceModel) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, deviceModel'
                });
            }

            const result = await customerNotificationService.sendRepairStartedMessage({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                expectedCompletion,
                currentStage,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Repair started notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending repair started notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send repair completed notification with invoice
     * POST /api/customer-notifications/repair-completed
     */
    static async sendRepairCompletedNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                totalAmount,
                repairCharges,
                partsCost,
                tax,
                invoicePdfPath,
                pickupAddress,
                pickupTiming,
                warrantyPeriod,
                supportPhone
            } = req.body;

            if (!customerName || !customerPhone || !orderId || !deviceModel || !totalAmount) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, deviceModel, totalAmount'
                });
            }

            const result = await customerNotificationService.sendRepairCompletedMessage({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                totalAmount,
                repairCharges,
                partsCost,
                tax,
                invoicePdfPath,
                pickupAddress,
                pickupTiming,
                warrantyPeriod,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Repair completed notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending repair completed notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send ready for pickup notification
     * POST /api/customer-notifications/ready-for-pickup
     */
    static async sendReadyForPickupNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                pickupAddress,
                amountDue,
                pickupHours,
                supportPhone
            } = req.body;

            if (!customerName || !customerPhone || !orderId || !deviceModel) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, deviceModel'
                });
            }

            const result = await customerNotificationService.sendReadyForPickupMessage({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                pickupAddress,
                amountDue,
                pickupHours,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Ready for pickup notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending ready for pickup notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send status update notification
     * POST /api/customer-notifications/status-update
     */
    static async sendStatusUpdateNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                status,
                progress,
                updateMessage,
                nextSteps,
                supportPhone
            } = req.body;

            if (!customerName || !customerPhone || !orderId || !status) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, orderId, status'
                });
            }

            const result = await customerNotificationService.sendStatusUpdate({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                status,
                progress,
                updateMessage,
                nextSteps,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Status update notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending status update notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send reminder notification
     * POST /api/customer-notifications/reminder
     */
    static async sendReminderNotification(req, res) {
        try {
            const {
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                reminderType,
                reminderMessage,
                actionRequired,
                supportPhone
            } = req.body;

            if (!customerName || !customerPhone || !reminderType || !reminderMessage) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: customerName, customerPhone, reminderType, reminderMessage'
                });
            }

            const result = await customerNotificationService.sendReminder({
                customerName,
                customerPhone,
                orderId,
                deviceModel,
                reminderType,
                reminderMessage,
                actionRequired,
                supportPhone: supportPhone || process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            });

            res.json({
                success: result.success,
                message: result.success ? 'Reminder notification sent successfully' : 'Failed to send notification',
                result: result
            });
        } catch (error) {
            console.error('Error sending reminder notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Send bulk notifications
     * POST /api/customer-notifications/bulk
     */
    static async sendBulkNotifications(req, res) {
        try {
            const { notifications } = req.body;

            if (!notifications || !Array.isArray(notifications)) {
                return res.status(400).json({
                    success: false,
                    message: 'notifications array is required'
                });
            }

            const results = await customerNotificationService.sendBulkNotifications(notifications);

            const successCount = results.filter(r => r.result.success).length;
            const failureCount = results.length - successCount;

            res.json({
                success: true,
                message: `Bulk notifications processed: ${successCount} successful, ${failureCount} failed`,
                results: results,
                summary: {
                    total: results.length,
                    successful: successCount,
                    failed: failureCount
                }
            });
        } catch (error) {
            console.error('Error sending bulk notifications:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    /**
     * Auto-trigger notification based on order status
     * POST /api/customer-notifications/auto-trigger
     */
    static async autoTriggerNotification(req, res) {
        try {
            const { orderData, triggerType } = req.body;

            if (!orderData || !triggerType) {
                return res.status(400).json({
                    success: false,
                    message: 'orderData and triggerType are required'
                });
            }

            let result;
            switch (triggerType) {
                case 'order_created':
                    result = await customerNotificationService.sendOrderCreatedMessage(orderData);
                    break;
                case 'diagnosis_completed':
                    result = await customerNotificationService.sendDiagnosisCompletedMessage(orderData);
                    break;
                case 'repair_started':
                    result = await customerNotificationService.sendRepairStartedMessage(orderData);
                    break;
                case 'repair_completed':
                    result = await customerNotificationService.sendRepairCompletedMessage(orderData);
                    break;
                case 'ready_for_pickup':
                    result = await customerNotificationService.sendReadyForPickupMessage(orderData);
                    break;
                default:
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid triggerType. Valid options: order_created, diagnosis_completed, repair_started, repair_completed, ready_for_pickup'
                    });
            }

            res.json({
                success: result.success,
                message: result.success ? `${triggerType} notification triggered successfully` : 'Failed to trigger notification',
                triggerType: triggerType,
                result: result
            });
        } catch (error) {
            console.error('Error auto-triggering notification:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
}

module.exports = CustomerNotificationController;
