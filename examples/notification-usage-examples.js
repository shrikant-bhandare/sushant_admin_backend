/**
 * Enhanced Notification System Usage Examples
 * 
 * This file demonstrates how to use the updated notification system
 * that stores notifications in the database and makes them available
 * in the notification tab for each user role.
 */

const {
  sendNotificationToUser,
  sendNotificationToRole,
  sendNotificationToAdmin,
  sendNotificationToTechnician,
  sendNotificationToReceptionist
} = require('../utils/notificationUtils');

// Example 1: Basic notification to a specific user
async function exampleBasicUserNotification(userId) {
  await sendNotificationToUser(
    userId,
    'Task Assigned',
    'A new task has been assigned to you.'
  );
}

// Example 2: Enhanced notification with full context
async function exampleEnhancedUserNotification(userId, taskId, assignedBy) {
  await sendNotificationToUser(
    userId,
    'Task Assigned',
    'A new repair task has been assigned to you. Please check the details.',
    {
      type: 'task_assigned',
      priority: 'high',
      triggeredBy: {
        userId: assignedBy._id,
        userName: assignedBy.name,
        userRole: assignedBy.role
      },
      relatedData: {
        entityType: 'task',
        entityId: taskId,
        entityData: {
          taskType: 'repair',
          deviceModel: 'iPhone 12',
          estimatedTime: '2 hours'
        }
      },
      requiresAction: true,
      actionUrl: `/tasks/${taskId}`
    }
  );
}

// Example 3: Role-based notification (all admins)
async function exampleRoleNotification(saleOrderId, customerName) {
  await sendNotificationToAdmin(
    'Urgent: High Value Order',
    `A high-value sale order has been created by ${customerName}. Immediate attention required.`,
    {
      type: 'sale_order_created',
      priority: 'urgent',
      triggeredBy: {
        userId: null,
        userName: customerName,
        userRole: 'customer'
      },
      relatedData: {
        entityType: 'sale_order',
        entityId: saleOrderId,
        entityData: {
          customerName: customerName,
          orderValue: 50000,
          deviceCount: 3
        }
      },
      requiresAction: true,
      actionUrl: `/sale-orders/${saleOrderId}`
    }
  );
}

// Example 4: Inventory alert to inventory managers
async function exampleInventoryAlert(partId, partName, currentStock) {
  await sendNotificationToRole(
    'inventory-manager',
    'Low Stock Alert',
    `${partName} is running low. Current stock: ${currentStock}`,
    {
      type: 'inventory_low',
      priority: 'high',
      triggeredBy: {
        userId: null,
        userName: 'System',
        userRole: 'system'
      },
      relatedData: {
        entityType: 'part',
        entityId: partId,
        entityData: {
          partName: partName,
          currentStock: currentStock,
          minimumStock: 10
        }
      },
      requiresAction: true,
      actionUrl: `/inventory/parts/${partId}`
    }
  );
}

// Example 5: System-wide notification
async function exampleSystemNotification() {
  await sendNotificationToRole(
    'all', // This would need to be handled in the utility function
    'System Maintenance',
    'System maintenance scheduled for tonight at 2 AM. Please save your work.',
    {
      type: 'system_alert',
      priority: 'normal',
      triggeredBy: {
        userId: null,
        userName: 'System Administrator',
        userRole: 'admin'
      },
      relatedData: {
        entityType: 'system',
        entityData: {
          maintenanceType: 'scheduled',
          downtime: '2 hours',
          affectedServices: ['web', 'mobile']
        }
      },
      requiresAction: false,
      actionUrl: '/system-status'
    }
  );
}

// Example 6: Notification with custom expiry
async function exampleExpiringNotification(technicianId, taskId) {
  await sendNotificationToUser(
    technicianId,
    'Urgent Task Reminder',
    'This task is due in 1 hour. Please complete immediately.',
    {
      type: 'task_assigned',
      priority: 'urgent',
      triggeredBy: {
        userId: null,
        userName: 'Task Scheduler',
        userRole: 'system'
      },
      relatedData: {
        entityType: 'task',
        entityId: taskId,
        entityData: {
          dueTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
          isOverdue: false
        }
      },
      requiresAction: true,
      actionUrl: `/tasks/${taskId}`,
      // Custom expiry - notification expires in 2 hours
      expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000)
    }
  );
}

module.exports = {
  exampleBasicUserNotification,
  exampleEnhancedUserNotification,
  exampleRoleNotification,
  exampleInventoryAlert,
  exampleSystemNotification,
  exampleExpiringNotification
};
