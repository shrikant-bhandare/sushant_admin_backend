const mongoose = require('mongoose');

const WhatsAppMessageLogSchema = new mongoose.Schema({
    // Message identification
    messageId: { type: String }, // WhatsApp message ID if available
    messageType: { 
        type: String, 
        required: true,
        enum: ['service_order_pdf', 'invoice', 'diagnosis_complete', 'order_created', 'order_update', 'reminder', 'general']
    },
    
    // Customer information
    customerPhone: { type: String, required: true },
    customerName: { type: String },
    
    // Order/Ticket information
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SaleOrder' },
    ticketNumber: { type: String },
    
    // Message content
    messageText: { type: String, required: true },
    hasAttachment: { type: Boolean, default: false },
    attachmentType: { type: String }, // 'pdf', 'image', etc.
    attachmentPath: { type: String },
    attachmentUrl: { type: String },
    
    // Status tracking
    status: { 
        type: String, 
        required: true,
        enum: ['pending', 'sent', 'delivered', 'read', 'failed']
    },
    platform: { type: String, default: 'whatsapp' },
    
    // Timestamps
    sentAt: { type: Date, default: Date.now },
    deliveredAt: { type: Date },
    readAt: { type: Date },
    
    // Error information (if failed)
    errorMessage: { type: String },
    errorCode: { type: String },
    
    // Additional metadata
    metadata: {
        deviceModel: String,
        serviceDetails: mongoose.Schema.Types.Mixed,
        userAgent: String,
        ipAddress: String,
        retryCount: { type: Number, default: 0 }
    },
    
    // Tracking
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Indexes for efficient queries
WhatsAppMessageLogSchema.index({ customerPhone: 1, createdAt: -1 });
WhatsAppMessageLogSchema.index({ orderId: 1 });
WhatsAppMessageLogSchema.index({ ticketNumber: 1 });
WhatsAppMessageLogSchema.index({ messageType: 1, status: 1 });
WhatsAppMessageLogSchema.index({ sentAt: -1 });

// Update the updatedAt field before saving
WhatsAppMessageLogSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

// Static methods for common queries
WhatsAppMessageLogSchema.statics.findByCustomerPhone = function(phone, limit = 50) {
    return this.find({ customerPhone: phone })
               .sort({ createdAt: -1 })
               .limit(limit);
};

WhatsAppMessageLogSchema.statics.findByOrderId = function(orderId) {
    return this.find({ orderId: orderId })
               .sort({ createdAt: -1 });
};

WhatsAppMessageLogSchema.statics.getRecentLogs = function(limit = 100) {
    return this.find({})
               .sort({ createdAt: -1 })
               .limit(limit)
               .populate('orderId', 'ticketNumber customerName deviceBrand model');
};

WhatsAppMessageLogSchema.statics.getFailedMessages = function(limit = 50) {
    return this.find({ status: 'failed' })
               .sort({ createdAt: -1 })
               .limit(limit);
};

// Instance methods
WhatsAppMessageLogSchema.methods.markAsDelivered = function() {
    this.status = 'delivered';
    this.deliveredAt = new Date();
    return this.save();
};

WhatsAppMessageLogSchema.methods.markAsRead = function() {
    this.status = 'read';
    this.readAt = new Date();
    return this.save();
};

WhatsAppMessageLogSchema.methods.markAsFailed = function(errorMessage, errorCode) {
    this.status = 'failed';
    this.errorMessage = errorMessage;
    this.errorCode = errorCode;
    return this.save();
};

const WhatsAppMessageLog = mongoose.model('WhatsAppMessageLog', WhatsAppMessageLogSchema);

module.exports = WhatsAppMessageLog;