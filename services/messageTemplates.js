// Welcome message template for new customers
const storeName = process.env.STORE_NAME || "Sushant Computerized Mobile Repaire Center";
const getWelcomeMessage = (customerName) => 
    // `Welcome ${customerName}! Thank you for registering with us. We are here to assist you with all your service needs.`;
    `Hello ${customerName},
Thank you for choosing ${storeName}!
We’ve received your repair request and our expert team is already on it.
You’ll receive timely updates as we work to bring your device back to life.

${storeName} – Repairing with trust, serving with heart.`

// Service order creation message template
const getServiceOrderMessage = (customerName, ticketNumber) => 
    `Hello ${customerName}, 
your service order has been created successfully. 
Ticket Number: ${ticketNumber}. Thank you for choosing us!.
We’ve received your repair request and our expert team is already on it.
You’ll receive timely updates as we work to bring your device back to life.

${storeName} – Repairing with trust, serving with heart.`;

// Status update message template
const getStatusUpdateMessage = (customerName, ticketNumber, status) => 
    `Hello ${customerName}, 
the status of your ticket (Ticket Number: ${ticketNumber}) has been updated to "${status}". 
Thank you for choosing us!.

${storeName} – Repairing with trust, serving with heart.`;
const getStatusUpdateMessageWithLink = (customerName, ticketNumber, status, link) =>
    `Hello ${customerName}, the status of your ticket (Ticket Number: ${ticketNumber}) has been updated to "${status}". You can check the details here: ${link}. Thank you for choosing us!`;

const getFinalInvoiceMessage = (customerName, ticketNumber, amount) =>
    `Hello ${customerName}, your final invoice for Ticket Number: ${ticketNumber} is ready. The total amount is ${amount}. Thank you for choosing us!`;

module.exports = {
    getWelcomeMessage,
    getServiceOrderMessage,
    getStatusUpdateMessage,
};
