const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Notification content
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000
  },
  type: {
    type: String,
    required: true,
    enum: [
      'sale_order_created',
      'sale_order_status_notification',
      'task_assigned',
      'task_assigned_notification',
      'task_status_notification',
      'task_completed',
      'ticket_created',
      'ticket_updated',
      'inventory_low',
      'inventory_approved_notification',
      'inventory_request_notification',
      'inventory_update_notification',
      'low_stock_alert',
      'part_request_created_notification',
      'part_request_approved_notification',
      'diagnostic_completed_notification',
      'user_activity',
      'system_alert',
      'test_notification',
      'general'
    ]
  },
  
  // Who triggered this notification
  triggeredBy: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    userName: {
      type: String,
      required: true
    },
    userRole: {
      type: String,
      required: true
    }
  },
  
  // Related data (optional)
  relatedData: {
    entityType: {
      type: String,
      enum: [
        'sale_order', 
        'task', 
        'ticket', 
        'inventory', 
        'part', 
        'part_request',
        'diagnostic_report',
        'user', 
        'other'
      ]
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId
    },
    entityData: {
      type: mongoose.Schema.Types.Mixed // Any additional data
    }
  },
  
  // Target audience
  targetRoles: [{
    type: String,
    enum: [
      'admin', 
      'manager', 
      'technician', 
      'receptionist',
      'diagnostic-technician',
      'inventory-manager',
      'customer',
      'support', 
      'all'
    ]
  }],
  targetUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Delivery tracking - who received this notification
  recipients: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    userName: String,
    userRole: String,
    
    // Status tracking
    delivered: {
      type: Boolean,
      default: false
    },
    deliveredAt: Date,
    
    read: {
      type: Boolean,
      default: false
    },
    readAt: Date,
    
    // Actions taken
    clicked: {
      type: Boolean,
      default: false
    },
    clickedAt: Date,
    
    dismissed: {
      type: Boolean,
      default: false
    },
    dismissedAt: Date
  }],
  
  // Notification metadata
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  channel: {
    type: String,
    enum: ['socket', 'email', 'sms', 'push', 'all'],
    default: 'socket'
  },
  
  // Scheduling
  scheduledFor: Date, // For future notifications
  expiresAt: Date,    // Auto-delete after this date
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'sent', 'delivered', 'failed', 'expired'],
    default: 'draft'
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  sentAt: Date,
  
  // Additional flags
  isGlobal: {
    type: Boolean,
    default: false // True for system-wide announcements
  },
  requiresAction: {
    type: Boolean,
    default: false // True if user needs to take action
  },
  actionUrl: String, // Where to redirect when clicked
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
notificationSchema.index({ 'recipients.userId': 1, createdAt: -1 });
notificationSchema.index({ 'recipients.userId': 1, 'recipients.read': 1 });
notificationSchema.index({ targetRoles: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ status: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired

// Virtual for unread count per user
notificationSchema.virtual('unreadCount').get(function() {
  return this.recipients.filter(r => !r.read).length;
});

// Virtual for total recipients count
notificationSchema.virtual('totalRecipients').get(function() {
  return this.recipients.length;
});

// Static methods
notificationSchema.statics.getUnreadCountForUser = function(userId) {
  return this.countDocuments({
    'recipients.userId': userId,
    'recipients.read': false,
    status: 'sent'
  });
};

notificationSchema.statics.getNotificationsForUser = function(userId, options = {}) {
  const {
    page = 1,
    limit = 20,
    unreadOnly = false,
    type = null
  } = options;
  
  const query = {
    'recipients.userId': userId,
    status: 'sent'
  };
  
  if (unreadOnly) {
    query['recipients.read'] = false;
  }
  
  if (type) {
    query.type = type;
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate('triggeredBy.userId', 'name email role')
    .lean();
};

notificationSchema.statics.markAsRead = function(notificationId, userId) {
  return this.updateOne(
    {
      _id: notificationId,
      'recipients.userId': userId
    },
    {
      $set: {
        'recipients.$.read': true,
        'recipients.$.readAt': new Date()
      }
    }
  );
};

notificationSchema.statics.markAllAsRead = function(userId) {
  return this.updateMany(
    {
      'recipients.userId': userId,
      'recipients.read': false
    },
    {
      $set: {
        'recipients.$.read': true,
        'recipients.$.readAt': new Date()
      }
    }
  );
};

notificationSchema.statics.dismissNotification = function(notificationId, userId) {
  return this.updateOne(
    {
      _id: notificationId,
      'recipients.userId': userId
    },
    {
      $set: {
        'recipients.$.dismissed': true,
        'recipients.$.dismissedAt': new Date()
      }
    }
  );
};

// Instance methods
notificationSchema.methods.addRecipient = function(user) {
  const existingRecipient = this.recipients.find(r => r.userId.toString() === user._id.toString());
  
  if (!existingRecipient) {
    this.recipients.push({
      userId: user._id,
      userName: user.name,
      userRole: user.role,
      delivered: false,
      read: false
    });
  }
  
  return this.save();
};

notificationSchema.methods.markAsDelivered = function(userId) {
  const recipient = this.recipients.find(r => r.userId.toString() === userId.toString());
  if (recipient && !recipient.delivered) {
    recipient.delivered = true;
    recipient.deliveredAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  // Set sentAt when status changes to sent
  if (this.isModified('status') && this.status === 'sent' && !this.sentAt) {
    this.sentAt = new Date();
  }
  
  // Set expiry date if not set (default 30 days)
  if (!this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  }
  
  next();
});

module.exports = mongoose.model('Notification', notificationSchema);
