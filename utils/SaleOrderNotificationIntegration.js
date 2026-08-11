/**
 * Sales Order WhatsApp Integration Utility
 * 
 * This utility integrates WhatsApp notifications with the existing sales order workflow
 * It can be used in your existing controllers to trigger automatic notifications
 */

const customerNotificationService = require('../services/whatsapp/CustomerNotificationService');
const fs = require('fs');

class SaleOrderNotificationIntegration {
    /**
     * Trigger notification when a new sale order is created
     */
    static async triggerOrderCreatedNotification(saleOrderData) {
        try {
            // Extract customer information from sale order with safe defaults
            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber || saleOrderData.phone,
                orderId: saleOrderData.ticketNumber || saleOrderData.ticketNumber,
                deviceModel: saleOrderData.deviceModel || 'Device repair',
                issueDescription: saleOrderData.issueDescription || saleOrderData.problem || 'Device repair',
                estimatedTime: saleOrderData.estimatedTime || saleOrderData.estimatedCompletionTime || '2-3 business days',
                supportPhone: process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            };

            // Skip if no phone number
            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            // Clean phone number (remove any non-digit characters except +)
            customerData.customerPhone = customerData.customerPhone.replace(/[^\d+]/g, '');
            
            // Ensure phone starts with country code
            if (!customerData.customerPhone.startsWith('+')) {
                // Assume it's an Indian number if no country code
                if (customerData.customerPhone.length === 10) {
                    customerData.customerPhone = '+91' + customerData.customerPhone;
                }
            }

            console.log('📤 Triggering order created notification for:', customerData.orderId);
            const result = await customerNotificationService.sendOrderCreatedMessage(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering order created notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Trigger notification when diagnosis is completed
     */
    static async triggerDiagnosisCompletedNotification(saleOrderData, diagnosisData = {}) {
        console.log('📋 Diagnosis Data:', diagnosisData);
        console.log('📋 Sale Order Data keys:', Object.keys(saleOrderData));
        console.log('📱 Device info from sale order:', {
            deviceModel: saleOrderData.deviceModel,
            deviceType: saleOrderData.deviceType,
            estimatedCost: saleOrderData.estimatedCost,
            total: saleOrderData.total
        });
        
        try {
            // Extract device information with better fallbacks
            let deviceInfo = 'Device';
            if (saleOrderData.deviceModel && saleOrderData.deviceModel.includes(' ')) {
                // Already formatted (e.g., "Apple iPhone 14")
                deviceInfo = saleOrderData.deviceModel;
            } else if (saleOrderData.deviceType && saleOrderData.deviceModel) {
                // Combine brand and model
                deviceInfo = `${saleOrderData.deviceType} ${saleOrderData.deviceModel}`;
            } else if (saleOrderData.deviceModel) {
                // Just model name
                deviceInfo = saleOrderData.deviceModel;
            } else if (saleOrderData.deviceType) {
                // Just brand/type
                deviceInfo = saleOrderData.deviceType;
            }
            
            // Extract cost information with proper formatting
            let repairCost = 'TBD';
            if (diagnosisData.repairCost && diagnosisData.repairCost !== 'TBD') {
                repairCost = diagnosisData.repairCost;
            } else if (saleOrderData.total && saleOrderData.total > 0) {
                repairCost = `₹${saleOrderData.total.toFixed(2)}`;
            } else if (saleOrderData.estimatedCost && saleOrderData.estimatedCost > 0) {
                repairCost = `₹${saleOrderData.estimatedCost.toFixed(2)}`;
            } else if (saleOrderData.totalAmount && saleOrderData.totalAmount > 0) {
                repairCost = `₹${saleOrderData.totalAmount.toFixed(2)}`;
            }
            
            console.log('✅ Processed notification data:');
            console.log('  - Device:', deviceInfo);
            console.log('  - Repair Cost:', repairCost);
            
            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber,
                orderId: saleOrderData.ticketNumber || saleOrderData.orderId,
                deviceModel: deviceInfo,
                issuesFound: diagnosisData.issuesFound || saleOrderData.diagnosisReport || 'Multiple issues detected',
                // repairCost: repairCost,
                timeRequired: diagnosisData.timeRequired || saleOrderData.estimatedCompletionTime || '2-3 business days',
                serviceOrderPdfPath: diagnosisData.serviceOrderPdfPath || saleOrderData.serviceOrderPdfPath,
                supportPhone: process.env.SUPPORT_PHONE || '+91 9579682717'
            };

            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            console.log('📤 Triggering diagnosis completed notification for:', customerData.orderId);
            console.log('📋 Final customer data:', JSON.stringify(customerData, null, 2));
            const result = await customerNotificationService.sendDiagnosisCompletedMessage(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering diagnosis completed notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Trigger notification when repair work starts
     */
    static async triggerRepairStartedNotification(saleOrderData) {
        try {
            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber,
                orderId: saleOrderData.ticketNumber || saleOrderData.orderId,
                deviceModel: saleOrderData.deviceModel || `${saleOrderData.deviceType} - ${saleOrderData.deviceModel}`,
                expectedCompletion: saleOrderData.expectedCompletionDate || saleOrderData.estimatedCompletionTime || 'Soon',
                currentStage: saleOrderData.currentStage || 'Parts replacement in progress',
                supportPhone: process.env.SUPPORT_PHONE || '+91 9579682717'
            };

            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            console.log('📤 Triggering repair started notification for:', customerData.orderId);
            const result = await customerNotificationService.sendRepairStartedMessage(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering repair started notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Trigger notification when repair is completed
     */
    static async triggerRepairCompletedNotification(saleOrderData, invoiceData = {}) {
        try {
            // Extract and calculate payment details properly
            const total = parseFloat(saleOrderData.total || saleOrderData.totalAmount || 0);
            const advance = parseFloat(saleOrderData.advance || 0);
            const taxRate = parseFloat(saleOrderData.tax || 18); // Default 18% GST
            
            // Calculate breakdown
            const subTotal = total / (1 + (taxRate / 100)); // Remove tax to get subtotal
            const taxAmount = total - subTotal;
            const balanceAmount = total - advance;
            
            // Extract repair and parts cost from items if available
            let repairCharges = 0;
            let partsCost = 0;
            
            if (saleOrderData.items && Array.isArray(saleOrderData.items)) {
                saleOrderData.items.forEach(item => {
                    const itemCost = parseFloat(item.amount || item.pricePerUnit || 0);
                    if (item.issue && item.issue.toLowerCase().includes('labor')) {
                        repairCharges += itemCost;
                    } else {
                        partsCost += itemCost;
                    }
                });
            } else {
                // If no items breakdown, assume 70% parts, 30% labor
                repairCharges = subTotal * 0.3;
                partsCost = subTotal * 0.7;
            }

            // Extract device information with better fallbacks
            let deviceInfo = 'Your device';
            if (saleOrderData.deviceModel && saleOrderData.deviceModel !== 'Device' && saleOrderData.deviceModel !== 'Your device') {
                deviceInfo = saleOrderData.deviceModel;
            } else if (saleOrderData.deviceType && saleOrderData.deviceType !== 'Device') {
                deviceInfo = saleOrderData.deviceType;
            }

            // Determine invoice path
            let invoicePath = null;
            if (invoiceData.invoicePdfPath) {
                invoicePath = invoiceData.invoicePdfPath;
            } else if (saleOrderData.invoicePdfPath) {
                invoicePath = saleOrderData.invoicePdfPath;
            } else if (saleOrderData.serviceOrderPdfPath) {
                // Use service order PDF as fallback
                invoicePath = saleOrderData.serviceOrderPdfPath;
            }

            // Ensure the file exists
            if (invoicePath && !fs.existsSync(invoicePath)) {
                console.log('⚠️ Invoice/PDF file not found at:', invoicePath);
                invoicePath = null;
            }

            console.log('💰 Payment Details Calculation:');
            console.log('  - Total Amount:', total);
            console.log('  - Sub Total:', subTotal.toFixed(2));
            console.log('  - Tax Amount:', taxAmount.toFixed(2));
            console.log('  - Advance Paid:', advance);
            console.log('  - Balance Due:', balanceAmount.toFixed(2));
            console.log('  - Repair Charges:', repairCharges.toFixed(2));
            console.log('  - Parts Cost:', partsCost.toFixed(2));
            console.log('  - Invoice Path:', invoicePath || 'No invoice available');

            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber || saleOrderData.phone,
                orderId: saleOrderData.ticketNumber || saleOrderData.orderId,
                deviceModel: deviceInfo,
                totalAmount: total.toFixed(2),
                repairCharges: repairCharges.toFixed(2),
                partsCost: partsCost.toFixed(2),
                tax: taxAmount.toFixed(2),
                taxRate: taxRate, // Pass the tax rate for percentage display
                subTotal: subTotal.toFixed(2),
                advance: advance.toFixed(2),
                balanceDue: balanceAmount.toFixed(2),
                invoicePdfPath: invoicePath,
                pickupAddress: saleOrderData.pickupAddress || process.env.PICKUP_ADDRESS || 'Shop no.10, Mount Unique Residency, Pashan - Sus Rd, Near Pratham Wine, Mohan Nagar Co-Op Society, Baner, Pune, Maharashtra 411045',
                pickupTiming: saleOrderData.pickupTiming || '11 AM - 11 PM (Monday Closed)',
                warrantyPeriod: saleOrderData.warrantyPeriod || '90 days',
                supportPhone: process.env.SUPPORT_PHONE || '9579682717'
            };

            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            console.log('📤 Triggering repair completed notification for:', customerData.orderId, '- Device:', customerData.deviceModel);
            console.log('💰 Payment summary: Total ₹' + customerData.totalAmount + ' (Balance: ₹' + customerData.balanceDue + ')');
            
            const result = await customerNotificationService.sendRepairCompletedMessage(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering repair completed notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Trigger notification when device is ready for pickup
     */
    static async triggerReadyForPickupNotification(saleOrderData) {
        try {
            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber,
                orderId: saleOrderData.ticketNumber || saleOrderData.orderId,
                deviceModel: saleOrderData.deviceModel || `${saleOrderData.deviceType} - ${saleOrderData.deviceModel}`,
                pickupAddress: saleOrderData.pickupAddress || process.env.PICKUP_ADDRESS || 'Our service center',
                amountDue: saleOrderData.amountDue || saleOrderData.totalAmount || saleOrderData.finalCost || 0,
                pickupHours: saleOrderData.pickupHours || 'Mon-Sat: 10 AM - 8 PM\nSun: 11 AM - 6 PM',
                supportPhone: process.env.SUPPORT_PHONE || '+1-XXX-XXX-XXXX'
            };

            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            console.log('📤 Triggering ready for pickup notification for:', customerData.orderId);
            const result = await customerNotificationService.sendReadyForPickupMessage(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering ready for pickup notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Trigger status update notification
     */
    static async triggerStatusUpdateNotification(saleOrderData, statusInfo) {
        try {
            // Extract device information with better fallbacks
            let deviceInfo = 'Your device';
            if (saleOrderData.deviceModel && saleOrderData.deviceModel !== 'Device' && saleOrderData.deviceModel !== 'Your device') {
                deviceInfo = saleOrderData.deviceModel;
            } else if (saleOrderData.deviceType && saleOrderData.deviceType !== 'Device') {
                deviceInfo = saleOrderData.deviceType;
            }
            
            console.log('📱 Status Update - Device Info Processing:');
            console.log('  - Input deviceModel:', saleOrderData.deviceModel);
            console.log('  - Input deviceType:', saleOrderData.deviceType);
            console.log('  - Processed deviceInfo:', deviceInfo);

            const customerData = {
                customerName: saleOrderData.customerName || saleOrderData.customer?.name || 'Valued Customer',
                customerPhone: saleOrderData.customerPhone || saleOrderData.customer?.phoneNumber || saleOrderData.phone,
                orderId: saleOrderData.ticketNumber || saleOrderData.orderId || 'Order',
                deviceModel: deviceInfo,
                status: statusInfo.status || saleOrderData.status || 'In Progress',
                progress: statusInfo.progress || saleOrderData.progress || 50,
                updateMessage: statusInfo.updateMessage || 'Your device repair is progressing well',
                nextSteps: statusInfo.nextSteps || null,
                supportPhone: process.env.SUPPORT_PHONE || '9579682717'
            };

            if (!customerData.customerPhone) {
                console.log('⚠️ No customer phone number found for order:', customerData.orderId);
                return { success: false, reason: 'No phone number' };
            }

            console.log('📤 Triggering status update notification for:', customerData.orderId, '- Device:', customerData.deviceModel);
            const result = await customerNotificationService.sendStatusUpdate(customerData);
            
            return result;
        } catch (error) {
            console.error('❌ Error triggering status update notification:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Auto-trigger appropriate notification based on order status
     */
    static async autoTriggerBasedOnStatus(saleOrderData, additionalData = {}) {
        try {
            const status = saleOrderData.status?.toLowerCase();
            let result;

            switch (status) {
                case 'created':
                case 'new':
                case 'pending':
                    result = await this.triggerOrderCreatedNotification(saleOrderData);
                    break;
                
                case 'diagnosed':
                case 'diagnosis_completed':
                case 'estimate_ready':
                    result = await this.triggerDiagnosisCompletedNotification(saleOrderData, additionalData);
                    break;
                
                case 'repair_started':
                case 'in_progress':
                case 'repairing':
                    result = await this.triggerRepairStartedNotification(saleOrderData);
                    break;
                
                // case 'completed':
                case 'converttosale':
                case 'repair_completed':
                case 'finished':
                    result = await this.triggerRepairCompletedNotification(saleOrderData, additionalData);
                    break;
                
                case 'ready_for_pickup':
                case 'ready':
                case 'pickup_ready':
                    result = await this.triggerReadyForPickupNotification(saleOrderData);
                    break;
                
                // default:
                //     // For any other status, send a general status update
                //     result = await this.triggerStatusUpdateNotification(saleOrderData, {
                //         status: saleOrderData.status,
                //         updateMessage: `Your order status has been updated to: ${saleOrderData.status}`
                //     });
                //     break;
            }

            return result;
        } catch (error) {
            console.error('❌ Error auto-triggering notification:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = SaleOrderNotificationIntegration;
