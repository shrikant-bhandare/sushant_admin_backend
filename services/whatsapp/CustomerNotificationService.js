/**
 * Customer WhatsApp Notification Service
 * 
 * This service handles automated WhatsApp notifications for customers
 * throughout the sales order lifecycle including:
 * - Welcome messages when order is created
 * - Diagnosis updates with service order PDF
 * - Completion notifications with invoice
 * - Status updates at each stage
 */

const whatsAppService = require('./WhatsAppService');
const fs = require('fs');
const path = require('path');

class CustomerNotificationService {
    constructor() {
        this.templates = {
            // Welcome message when order is created
            orderCreated: (data) => `
🎉 *Welcome to Sushant Computerized Mobile Repaire Center!*

Hi ${data.customerName}! 👋

Your service request has been received successfully.

📋 *Order Details:*
• Job ID: *${data.orderId}*
• Device: ${data.deviceModel}


📍 *Next Steps:*
1. Our technician will diagnose your device
2. You'll receive a detailed service report
3. We'll keep you updated at every step

📞 For any queries, contact us at: ${'+91 8623921821'}

Thank you for choosing Sushant Computerized Mobile Repaire Center! 🔧📱
Sushant Computerized Mobile Repaire Center - The IPhone Technician

_This is an automated message. Your order is in safe hands._`,

            // Diagnosis completed with service order PDF
            diagnosisCompleted: (data) => `
🔍 *Diagnosis Completed!*

Hi ${data.customerName}! 

Your device diagnosis is complete. Please find the detailed service order report attached.

• Order ID: *${data.orderId}*
• Device: ${data.deviceModel}

✅ *Your Options:*
1. Approve the repair - Reply with "APPROVE"
2. Decline the repair - Reply with "DECLINE"
3. Call us for discussion

📞 Questions? Call: ${'+91 8623921821'}

We're waiting for your approval to proceed! 🔧

_Sushant Computerized Mobile Repaire Center Team_`,

            // Repair started notification
            repairStarted: (data) => `
🔧 *Repair Work Started!*

Hi ${data.customerName}!

Great news! Our technician has started working on your device.

📋 *Work in Progress:*
• Order ID: *${data.orderId}*
• Device: ${data.deviceModel}


🔄 *Current Status:*  In Progress

We'll notify you once the repair is completed! 

📞 Track your order or call: ${data.supportPhone || '+91 8623921821'}

_Sushant Computerized Mobile Repaire Center Team_`,

            // Repair completed with invoice
            repairCompleted: (data) => `
✅ *Repair Completed Successfully!*

Hi ${data.customerName}! 🎉

Excellent news! Your device repair is complete and ready for pickup.

📋 *Completed Work:*
• Order ID: *${data.orderId}*
• Device: ${data.deviceModel}
• Repair Status: ✅ *COMPLETED*
• Quality Check: ✅ *PASSED*

📍 *Pickup Information:*
• Address: ${data.pickupAddress}
• Timing: ${data.pickupTiming || '11 AM - 10 PM (Monday Closed)'}

💳 *Payment Methods:*
• Cash
• Card
• UPI/Digital Payment


Thank you for trusting Sushant Computerized Mobile Repaire Center! 🙏

📞 Questions? Call: ${data.supportPhone || '+91 8623921821'}

_Sushant Computerized Mobile Repaire Center Team_`,

            // Delivery notification
            readyForPickup: (data) => `
📦 *Ready for Pickup!*

Hi ${data.customerName}!

Your repaired device is ready for pickup! 🎉

📋 *Pickup Details:*
• Order ID: *${data.orderId}*
• Device: ${data.deviceModel}
• Location: ${data.pickupAddress}
• Amount to Pay: *₹${data.amountDue}*

⏰ *Pickup Hours:*
${data.pickupHours || 'Mon-Sat: 10 AM - 8 PM\nSun: 11 AM - 6 PM'}

📞 Call before visit: ${data.supportPhone || '+91 8623921821'}

_Sushant Computerized Mobile Repaire Center Team_`,

            // General status update
            statusUpdate: (data) => `
📱 *Order Status Update*

Hi ${data.customerName}!

Here's an update on your device repair:

📋 *Order Details:*
• Order ID: *${data.orderId}*
• Device: ${data.deviceModel}
• Current Status: *${data.status}*
• Progress: ${data.progress}%

📝 *Update:* ${data.updateMessage}

${data.nextSteps ? `🔄 *Next Steps:* ${data.nextSteps}` : ''}

📞 Questions? Call: ${data.supportPhone || '+91 8623921821'}

_Sushant Computerized Mobile Repaire Center Team_`,

            // Reminder messages
            reminder: (data) => `
⏰ *Reminder: ${data.reminderType}*

Hi ${data.customerName}!

This is a friendly reminder regarding your order:

📋 *Order ID:* ${data.orderId}
📱 *Device:* ${data.deviceModel}

📝 *Reminder:* ${data.reminderMessage}

${data.actionRequired ? `⚡ *Action Required:* ${data.actionRequired}` : ''}

📞 Contact us: ${data.supportPhone || '+91 8623921821'}

_Sushant Computerized Mobile Repaire Center Team_`
        };
    }

    /**
     * Send order creation welcome message
     */
    async sendOrderCreatedMessage(orderData) {
        try {
            // Validate required data
            if (!orderData || !orderData.customerPhone) {
                throw new Error('Customer phone number is required');
            }

            // Set defaults for missing data
            const safeData = {
                customerName: orderData.customerName || 'Valued Customer',
                orderId: orderData.orderId || 'N/A',
                deviceModel: orderData.deviceModel || 'Your device',
                issueDescription: orderData.issueDescription || 'Device repair',
                estimatedTime: orderData.estimatedTime || '2-3 business days',
                supportPhone: orderData.supportPhone || process.env.SUPPORT_PHONE || '+91 8623921821'
            };

            const message = this.templates.orderCreated(safeData);

            const result = await whatsAppService.sendMessage(
                orderData.customerPhone, 
                message, 
                'order_created',
                safeData
            );

            console.log(`📤 Order created message sent to ${orderData.customerPhone}:`, result.success ? '✅' : '❌');
            return result;
        } catch (error) {
            console.error('❌ Error sending order created message:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send diagnosis completed message with PDF attachment
     */
    async sendDiagnosisCompletedMessage(diagnosisData) {
        try {
            const message = this.templates.diagnosisCompleted({
                customerName: diagnosisData.customerName,
                orderId: diagnosisData.orderId,
                deviceModel: diagnosisData.deviceModel,
                issuesFound: diagnosisData.issuesFound,
                repairCost: diagnosisData.repairCost,
                timeRequired: diagnosisData.timeRequired,
                supportPhone: diagnosisData.supportPhone
            });

            // Send text message first
            const textResult = await whatsAppService.sendMessage(
                diagnosisData.customerPhone, 
                message, 
                'diagnosis_completed',
                diagnosisData
            );

            // Send PDF attachment if available
            if (diagnosisData.serviceOrderPdfPath && fs.existsSync(diagnosisData.serviceOrderPdfPath)) {
                const pdfResult = await whatsAppService.sendDocument(
                    diagnosisData.customerPhone,
                    diagnosisData.serviceOrderPdfPath,
                    'Service_Order_' + diagnosisData.orderId + '.pdf'
                );
                console.log(`📄 Service order PDF sent:`, pdfResult.success ? '✅' : '❌');
            }

            console.log(`📤 Diagnosis completed message sent to ${diagnosisData.customerPhone}:`, textResult.success ? '✅' : '❌');
            return textResult;
        } catch (error) {
            console.error('❌ Error sending diagnosis completed message:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send repair started notification
     */
    async sendRepairStartedMessage(repairData) {
        try {
            const message = this.templates.repairStarted({
                customerName: repairData.customerName,
                orderId: repairData.orderId,
                deviceModel: repairData.deviceModel,
                supportPhone: repairData.supportPhone
            });

            const result = await whatsAppService.sendMessage(
                repairData.customerPhone, 
                message, 
                'repair_started',
                repairData
            );

            console.log(`📤 Repair started message sent to ${repairData.customerPhone}:`, result.success ? '✅' : '❌');
            return result;
        } catch (error) {
            console.error('❌ Error sending repair started message:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send repair completed message with invoice
     */
    async sendRepairCompletedMessage(completionData) {
        try {
            const message = this.templates.repairCompleted({
                customerName: completionData.customerName,
                orderId: completionData.orderId,
                deviceModel: completionData.deviceModel,
                totalAmount: completionData.totalAmount,
                subTotal: completionData.subTotal,
                repairCharges: completionData.repairCharges,
                partsCost: completionData.partsCost,
                tax: completionData.tax,
                advance: completionData.advance,
                balanceDue: completionData.balanceDue,
                pickupAddress: completionData.pickupAddress,
                pickupTiming: completionData.pickupTiming,
                warrantyPeriod: completionData.warrantyPeriod,
                supportPhone: completionData.supportPhone
            });

            // Send completion message
            const textResult = await whatsAppService.sendMessage(
                completionData.customerPhone, 
                message, 
                'repair_completed',
                completionData
            );

            // Send invoice PDF if available
            let invoiceSent = false;
            if (completionData.invoicePdfPath) {
                console.log('📄 Checking invoice file:', completionData.invoicePdfPath);
                
                if (fs.existsSync(completionData.invoicePdfPath)) {
                    try {
                        const invoiceResult = await whatsAppService.sendDocument(
                            completionData.customerPhone,
                            completionData.invoicePdfPath,
                            `Invoice_${completionData.orderId}.pdf`,
                            `Invoice for order ${completionData.orderId}`
                        );
                        
                        if (invoiceResult.success) {
                            console.log(`📄 Invoice PDF sent successfully for order ${completionData.orderId}`);
                            invoiceSent = true;
                        } else {
                            console.log(`❌ Failed to send invoice PDF: ${invoiceResult.error}`);
                        }
                    } catch (invoiceError) {
                        console.error('❌ Error sending invoice PDF:', invoiceError.message);
                    }
                } else {
                    console.log(`⚠️ Invoice PDF file not found: ${completionData.invoicePdfPath}`);
                }
            } else {
                console.log('⚠️ No invoice PDF path provided for order:', completionData.orderId);
            }

            // If no invoice was sent, send a follow-up message
            if (!invoiceSent) {
                const followUpMessage = `📄 *Note:* Your detailed invoice will be provided at the time of pickup.\n\nFor any immediate questions about charges, please call: ${completionData.supportPhone || '9579682717'}`;
                
                setTimeout(async () => {
                    try {
                        await whatsAppService.sendMessage(
                            completionData.customerPhone,
                            followUpMessage,
                            'invoice_note'
                        );
                        console.log('📄 Invoice follow-up message sent');
                    } catch (error) {
                        console.error('❌ Error sending invoice follow-up:', error.message);
                    }
                }, 2000); // Wait 2 seconds before sending follow-up
            }

            console.log(`📤 Repair completed message sent to ${completionData.customerPhone}:`, textResult.success ? '✅' : '❌');
            
            return {
                ...textResult,
                invoiceSent: invoiceSent,
                invoicePath: completionData.invoicePdfPath
            };
        } catch (error) {
            console.error('❌ Error sending repair completed message:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send ready for pickup notification
     */
    async sendReadyForPickupMessage(pickupData) {
        try {
            const message = this.templates.readyForPickup({
                customerName: pickupData.customerName,
                orderId: pickupData.orderId,
                deviceModel: pickupData.deviceModel,
                pickupAddress: pickupData.pickupAddress,
                amountDue: pickupData.amountDue,
                pickupHours: pickupData.pickupHours,
                supportPhone: pickupData.supportPhone
            });

            const result = await whatsAppService.sendMessage(
                pickupData.customerPhone, 
                message, 
                'ready_for_pickup',
                pickupData
            );

            console.log(`📤 Ready for pickup message sent to ${pickupData.customerPhone}:`, result.success ? '✅' : '❌');
            return result;
        } catch (error) {
            console.error('❌ Error sending ready for pickup message:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send general status update
     */
    async sendStatusUpdate(statusData) {
        try {
            const message = this.templates.statusUpdate({
                customerName: statusData.customerName,
                orderId: statusData.orderId,
                deviceModel: statusData.deviceModel,
                status: statusData.status,
                progress: statusData.progress,
                updateMessage: statusData.updateMessage,
                nextSteps: statusData.nextSteps,
                supportPhone: statusData.supportPhone
            });

            const result = await whatsAppService.sendMessage(
                statusData.customerPhone, 
                message, 
                'status_update',
                statusData
            );

            console.log(`📤 Status update sent to ${statusData.customerPhone}:`, result.success ? '✅' : '❌');
            return result;
        } catch (error) {
            console.error('❌ Error sending status update:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send reminder message
     */
    async sendReminder(reminderData) {
        try {
            const message = this.templates.reminder({
                customerName: reminderData.customerName,
                orderId: reminderData.orderId,
                deviceModel: reminderData.deviceModel,
                reminderType: reminderData.reminderType,
                reminderMessage: reminderData.reminderMessage,
                actionRequired: reminderData.actionRequired,
                supportPhone: reminderData.supportPhone
            });

            const result = await whatsAppService.sendMessage(
                reminderData.customerPhone, 
                message, 
                'reminder',
                reminderData
            );

            console.log(`📤 Reminder sent to ${reminderData.customerPhone}:`, result.success ? '✅' : '❌');
            return result;
        } catch (error) {
            console.error('❌ Error sending reminder:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send service order PDF to customer
     */
    async sendServiceOrderPdf(serviceOrderData) {
        try {
            // Validate required data
            if (!serviceOrderData || !serviceOrderData.customerPhone) {
                throw new Error('Customer phone number is required');
            }

            if (!serviceOrderData.serviceOrderPdfPath) {
                throw new Error('Service order PDF path is required');
            }

            // Set defaults for missing data
            const safeData = {
                customerName: serviceOrderData.customerName || 'Valued Customer',
                orderId: serviceOrderData.orderId || serviceOrderData.ticketNumber || 'N/A',
                ticketNumber: serviceOrderData.ticketNumber || 'N/A',
                deviceModel: serviceOrderData.deviceModel || 'Your device',
                supportPhone: serviceOrderData.supportPhone || process.env.SUPPORT_PHONE || '+91 8623921821'
            };

            // Prepare service order message
            const message = `🔍 *Diagnosis Completed!*

Hi ${safeData.customerName}! 

Your device diagnosis is complete. Please find the detailed service order report attached.

• Order ID: *${safeData.ticketNumber}*
• Device: ${safeData.deviceModel}

✅ *Your Options:*
1. Approve the repair - Reply with "APPROVE"
2. Decline the repair - Reply with "DECLINE"
3. Call us for discussion

📞 Questions? Call: ${safeData.supportPhone || '+91 8623921821'}

We're waiting for your approval to proceed! 🔧

_Sushant Computerized Mobile Repaire Center Team_`;

            // Send text message first
            const textResult = await whatsAppService.sendMessage(
                serviceOrderData.customerPhone, 
                message, 
                'service_order_pdf',
                safeData
            );

            if (!textResult.success) {
                console.error('❌ Failed to send service order message:', textResult);
                return { success: false, error: textResult.error || 'Failed to send message' };
            }

            // Send PDF attachment if file exists
            if (fs.existsSync(serviceOrderData.serviceOrderPdfPath)) {
                const pdfResult = await whatsAppService.sendDocument(
                    serviceOrderData.customerPhone,
                    serviceOrderData.serviceOrderPdfPath,
                    `ServiceOrder_${safeData.ticketNumber}.pdf`,
                    `📄 Service Order - ${safeData.ticketNumber}`
                );
                
                if (pdfResult.success) {
                    console.log(`✅ Service order PDF sent successfully to ${serviceOrderData.customerPhone}`);
                    return {
                        success: true,
                        message: 'Service order sent successfully with PDF attachment',
                        details: {
                            phone: serviceOrderData.customerPhone,
                            ticketNumber: safeData.ticketNumber,
                            customerName: safeData.customerName,
                            deviceModel: safeData.deviceModel,
                            messageSent: true,
                            pdfSent: true
                        }
                    };
                } else {
                    console.error('❌ Failed to send service order PDF:', pdfResult);
                    return {
                        success: false,
                        message: 'Message sent but PDF attachment failed',
                        error: pdfResult.error || 'PDF sending failed',
                        details: {
                            messageSent: true,
                            pdfSent: false
                        }
                    };
                }
            } else {
                console.error('❌ Service order PDF file not found:', serviceOrderData.serviceOrderPdfPath);
                return {
                    success: false,
                    message: 'Message sent but PDF file not found on server',
                    error: 'PDF file not found',
                    details: {
                        messageSent: true,
                        pdfSent: false,
                        filePath: serviceOrderData.serviceOrderPdfPath
                    }
                };
            }

        } catch (error) {
            console.error('❌ Error sending service order PDF:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send invoice PDF to customer via WhatsApp
     */
    async sendInvoicePdf(invoiceData) {
        try {
            // Validate required data
            if (!invoiceData || !invoiceData.customerPhone) {
                throw new Error('Customer phone number is required');
            }

            if (!invoiceData.invoicePdfPath) {
                throw new Error('Invoice PDF path is required');
            }

            // Set defaults for missing data
            const safeData = {
                customerName: invoiceData.customerName || 'Valued Customer',
                orderId: invoiceData.orderId || invoiceData.ticketNumber || 'N/A',
                ticketNumber: invoiceData.ticketNumber || 'N/A',
                deviceModel: invoiceData.deviceModel || 'Your device',
                supportPhone: invoiceData.supportPhone || process.env.SUPPORT_PHONE || '+91 8623921821'
            };
//             📄 *Payment Information:*
// Please find your detailed invoice PDF attached. This includes:
// • Service charges breakdown
// • Parts costs and GST details
// • Payment terms and methods
// • Warranty information

// 💳 *Payment Options:*
// • Cash payment at pickup
// • UPI/Digital payments accepted
// • Bank transfer (details in invoice)
            // Prepare invoice message
            const message = `🧾 *Invoice Ready*

Hi ${safeData.customerName}! 👋

Your final invoice is ready and attached to this message.

🧾 *Invoice Details:*
• Invoice Number: *${safeData.ticketNumber}*
• Device: ${safeData.deviceModel}
• Service Date: ${new Date().toLocaleDateString()}

📞 *Questions about your invoice?*
Call us at: ${safeData.supportPhone}

Thank you for choosing Sushant Computerized Mobile Repaire Center! 🔧📱

_Sushant Computerized Mobile Repaire Center Team_`;

            // Send text message first
            const textResult = await whatsAppService.sendMessage(
                invoiceData.customerPhone, 
                message, 
                'invoice_pdf',
                safeData
            );

            if (!textResult.success) {
                console.error('❌ Failed to send invoice message:', textResult);
                return { success: false, error: textResult.error || 'Failed to send message' };
            }

            // Send PDF attachment if file exists
            if (fs.existsSync(invoiceData.invoicePdfPath)) {
                const pdfResult = await whatsAppService.sendDocument(
                    invoiceData.customerPhone,
                    invoiceData.invoicePdfPath,
                    `Invoice_${safeData.ticketNumber}.pdf`,
                    `🧾 Invoice - ${safeData.ticketNumber}`
                );
                
                if (pdfResult.success) {
                    console.log(`✅ Invoice PDF sent successfully to ${invoiceData.customerPhone}`);
                    return {
                        success: true,
                        message: 'Invoice sent successfully with PDF attachment',
                        details: {
                            phone: invoiceData.customerPhone,
                            ticketNumber: safeData.ticketNumber,
                            customerName: safeData.customerName,
                            deviceModel: safeData.deviceModel,
                            messageSent: true,
                            pdfSent: true
                        }
                    };
                } else {
                    console.error('❌ Failed to send invoice PDF:', pdfResult);
                    return {
                        success: false,
                        message: 'Message sent but PDF attachment failed',
                        error: pdfResult.error || 'PDF sending failed',
                        details: {
                            messageSent: true,
                            pdfSent: false
                        }
                    };
                }
            } else {
                console.error('❌ Invoice PDF file not found:', invoiceData.invoicePdfPath);
                return {
                    success: false,
                    message: 'Message sent but PDF file not found on server',
                    error: 'PDF file not found',
                    details: {
                        messageSent: true,
                        pdfSent: false,
                        filePath: invoiceData.invoicePdfPath
                    }
                };
            }

        } catch (error) {
            console.error('❌ Error sending invoice PDF:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send bulk notifications to multiple customers
     */
    async sendBulkNotifications(notifications) {
        const results = [];
        const delay = 2000; // 2 seconds between messages to avoid rate limiting

        for (const notification of notifications) {
            try {
                let result;
                switch (notification.type) {
                    case 'order_created':
                        result = await this.sendOrderCreatedMessage(notification.data);
                        break;
                    case 'diagnosis_completed':
                        result = await this.sendDiagnosisCompletedMessage(notification.data);
                        break;
                    case 'repair_started':
                        result = await this.sendRepairStartedMessage(notification.data);
                        break;
                    case 'repair_completed':
                        result = await this.sendRepairCompletedMessage(notification.data);
                        break;
                    case 'ready_for_pickup':
                        result = await this.sendReadyForPickupMessage(notification.data);
                        break;
                    case 'status_update':
                        result = await this.sendStatusUpdate(notification.data);
                        break;
                    case 'reminder':
                        result = await this.sendReminder(notification.data);
                        break;
                    default:
                        result = { success: false, error: 'Unknown notification type' };
                }

                results.push({ 
                    ...notification, 
                    result,
                    timestamp: new Date()
                });

                // Rate limiting delay
                if (notifications.indexOf(notification) < notifications.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            } catch (error) {
                results.push({ 
                    ...notification, 
                    result: { success: false, error: error.message },
                    timestamp: new Date()
                });
            }
        }

        return results;
    }
}

// Export singleton instance
const customerNotificationService = new CustomerNotificationService();
module.exports = customerNotificationService;
