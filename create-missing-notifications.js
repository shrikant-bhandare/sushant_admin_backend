const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const config = require('./config');
const axios = require('axios');

async function createMissingNotificationTypes() {
  try {
    console.log('🔧 CREATING MISSING NOTIFICATION TYPES');
    console.log('=====================================');
    
    // Admin token for creating notifications
    const adminUser = { _id: '684aec5344640fb1bcc99b69', name: 'Admin', role: 'admin', email: 'admin@test.com' };
    const token = jwt.sign(adminUser, config.jwtAccessSecret, { expiresIn: '1h' });
    
    // Missing notification types with appropriate content
    const missingNotifications = [
      {
        title: 'Sale Order Created',
        message: 'New sale order #SO-2025-001 has been created for iPhone 14 Pro repair.',
        type: 'sale_order_created',
        targetRoles: ['receptionist', 'manager'],
        priority: 'normal',
        relatedData: {
          entityType: 'sale_order',
          entityData: { orderId: 'SO-2025-001', customerName: 'John Doe' }
        }
      },
      {
        title: 'Sale Order Status Updated',
        message: 'Sale order #SO-2025-001 status changed to "In Progress".',
        type: 'sale_order_status_notification',
        targetRoles: ['receptionist', 'customer'],
        priority: 'normal',
        relatedData: {
          entityType: 'sale_order',
          entityData: { orderId: 'SO-2025-001', status: 'In Progress' }
        }
      },
      {
        title: 'Task Assigned',
        message: 'You have been assigned a new task: Screen replacement for iPhone 14.',
        type: 'task_assigned',
        targetRoles: ['technician'],
        priority: 'high',
        relatedData: {
          entityType: 'task',
          entityData: { taskId: 'TASK-001', deviceType: 'iPhone 14' }
        }
      },
      {
        title: 'Task Status Updated',
        message: 'Task #TASK-001 status updated to "In Progress".',
        type: 'task_status_notification',
        targetRoles: ['technician', 'manager'],
        priority: 'normal',
        relatedData: {
          entityType: 'task',
          entityData: { taskId: 'TASK-001', status: 'In Progress' }
        }
      },
      {
        title: 'Task Completed',
        message: 'Task #TASK-001 has been completed successfully.',
        type: 'task_completed',
        targetRoles: ['manager', 'receptionist'],
        priority: 'normal',
        relatedData: {
          entityType: 'task',
          entityData: { taskId: 'TASK-001', completedBy: 'Technician 1' }
        }
      },
      {
        title: 'Ticket Updated',
        message: 'Support ticket #TIC-001 has been updated with new information.',
        type: 'ticket_updated',
        targetRoles: ['receptionist', 'manager'],
        priority: 'normal',
        relatedData: {
          entityType: 'ticket',
          entityData: { ticketId: 'TIC-001' }
        }
      },
      {
        title: 'Inventory Approved',
        message: 'Your inventory request for iPhone screens has been approved.',
        type: 'inventory_approved_notification',
        targetRoles: ['technician', 'inventory-manager'],
        priority: 'normal',
        relatedData: {
          entityType: 'inventory',
          entityData: { itemName: 'iPhone 14 Screen', quantity: 10 }
        }
      },
      {
        title: 'Inventory Request',
        message: 'New inventory request submitted for Samsung Galaxy parts.',
        type: 'inventory_request_notification',
        targetRoles: ['inventory-manager', 'manager'],
        priority: 'high',
        relatedData: {
          entityType: 'inventory',
          entityData: { itemName: 'Samsung Galaxy S23 Battery', requestedBy: 'Tech Team' }
        }
      },
      {
        title: 'Inventory Updated',
        message: 'Inventory levels updated: iPhone 14 screens now in stock.',
        type: 'inventory_update_notification',
        targetRoles: ['technician', 'receptionist'],
        priority: 'normal',
        relatedData: {
          entityType: 'inventory',
          entityData: { itemName: 'iPhone 14 Screen', newQuantity: 25 }
        }
      },
      {
        title: 'Low Stock Alert',
        message: 'CRITICAL: iPhone 13 batteries are running low (only 2 left).',
        type: 'low_stock_alert',
        targetRoles: ['inventory-manager', 'manager'],
        priority: 'urgent',
        relatedData: {
          entityType: 'inventory',
          entityData: { itemName: 'iPhone 13 Battery', currentStock: 2, threshold: 5 }
        }
      },
      {
        title: 'Part Request Created',
        message: 'New part request submitted for iPad Pro display replacement.',
        type: 'part_request_created_notification',
        targetRoles: ['inventory-manager', 'manager'],
        priority: 'normal',
        relatedData: {
          entityType: 'part_request',
          entityData: { partName: 'iPad Pro 12.9 Display', requestedBy: 'John Tech' }
        }
      },
      {
        title: 'Part Request Approved',
        message: 'Your part request for iPad Pro display has been approved.',
        type: 'part_request_approved_notification',
        targetRoles: ['technician'],
        priority: 'normal',
        relatedData: {
          entityType: 'part_request',
          entityData: { partName: 'iPad Pro 12.9 Display', approvedBy: 'Manager' }
        }
      },
      {
        title: 'Diagnostic Completed',
        message: 'Diagnostic test completed for iPhone 15 Pro - Water damage detected.',
        type: 'diagnostic_completed_notification',
        targetRoles: ['receptionist', 'customer'],
        priority: 'high',
        relatedData: {
          entityType: 'diagnostic_report',
          entityData: { deviceType: 'iPhone 15 Pro', issue: 'Water damage', cost: '$299' }
        }
      },
      {
        title: 'User Activity Alert',
        message: 'Unusual login activity detected for user account.',
        type: 'user_activity',
        targetRoles: ['admin'],
        priority: 'urgent',
        relatedData: {
          entityType: 'user',
          entityData: { userId: 'user123', activity: 'Multiple login attempts' }
        }
      },
      {
        title: 'Test Notification',
        message: 'This is a test notification for system validation.',
        type: 'test_notification',
        targetRoles: ['admin'],
        priority: 'low',
        relatedData: {
          entityType: 'other',
          entityData: { testType: 'System validation', timestamp: new Date() }
        }
      }
    ];
    
    console.log(`\n📝 Creating ${missingNotifications.length} missing notification types...\n`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (const notification of missingNotifications) {
      try {
        const response = await axios.post('http://localhost:3000/api/notifications/create', notification, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`✅ Created: ${notification.type} - "${notification.title}"`);
        successCount++;
      } catch (error) {
        console.log(`❌ Failed: ${notification.type} - ${error.response?.data?.error || error.message}`);
        failCount++;
      }
    }
    
    console.log(`\n📊 CREATION SUMMARY:`);
    console.log(`====================`);
    console.log(`✅ Successfully created: ${successCount}`);
    console.log(`❌ Failed to create: ${failCount}`);
    console.log(`📋 Total attempted: ${missingNotifications.length}`);
    
    if (successCount > 0) {
      console.log(`\n🎉 Success! ${successCount} new notification types have been added to your database.`);
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

createMissingNotificationTypes();
