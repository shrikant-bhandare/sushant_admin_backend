/**
 * Test Script for Enhanced Notification System
 * 
 * This script can be used to test the notification system
 * Run with: node test-notifications.js
 */

const mongoose = require('mongoose');
const config = require('./config');

// Import the notification utilities
const {
  sendNotificationToAdmin,
  sendNotificationToUser,
  sendNotificationToTechnician
} = require('./utils/notificationUtils');

// Mock user data for testing
const mockUsers = {
  admin: {
    _id: new mongoose.Types.ObjectId(),
    name: 'Test Admin',
    role: 'admin'
  },
  technician: {
    _id: new mongoose.Types.ObjectId(), 
    name: 'Test Technician',
    role: 'technician'
  }
};

async function testNotificationSystem() {
  try {
    console.log('🧪 Testing Enhanced Notification System...\n');

    // Connect to database
    await mongoose.connect(config.mongoUri);
    console.log('✅ Connected to database\n');

    // Test 1: Basic admin notification
    console.log('📧 Test 1: Sending basic admin notification...');
    const result1 = await sendNotificationToAdmin(
      'Test Notification',
      'This is a test notification from the enhanced system.'
    );
    console.log('Result:', result1.success ? '✅ Success' : '❌ Failed');
    console.log('');

    // Test 2: Enhanced notification with full context
    console.log('📧 Test 2: Sending enhanced notification with context...');
    const result2 = await sendNotificationToAdmin(
      'Enhanced Test Notification',
      'This notification includes full context and metadata.',
      {
        type: 'system_alert',
        priority: 'high',
        triggeredBy: {
          userId: mockUsers.admin._id,
          userName: mockUsers.admin.name,
          userRole: mockUsers.admin.role
        },
        relatedData: {
          entityType: 'test',
          entityData: {
            testType: 'notification_system',
            timestamp: new Date().toISOString()
          }
        },
        requiresAction: true,
        actionUrl: '/admin/notifications'
      }
    );
    console.log('Result:', result2.success ? '✅ Success' : '❌ Failed');
    console.log('');

    // Test 3: User-specific notification
    console.log('📧 Test 3: Sending user-specific notification...');
    const result3 = await sendNotificationToUser(
      mockUsers.technician._id.toString(),
      'Task Assignment',
      'You have been assigned a new repair task.',
      {
        type: 'task_assigned',
        priority: 'normal',
        triggeredBy: {
          userId: mockUsers.admin._id,
          userName: mockUsers.admin.name,
          userRole: mockUsers.admin.role
        },
        relatedData: {
          entityType: 'task',
          entityData: {
            deviceModel: 'iPhone 12',
            issueType: 'Screen replacement'
          }
        },
        requiresAction: true,
        actionUrl: '/tasks/test-task-123'
      }
    );
    console.log('Result:', result3.success ? '✅ Success' : '❌ Failed');
    console.log('');

    // Test 4: Role-based notification
    console.log('📧 Test 4: Sending role-based notification to all technicians...');
    const result4 = await sendNotificationToTechnician(
      'Workshop Notice',
      'Monthly team meeting scheduled for next Friday at 10 AM.',
      {
        type: 'general',
        priority: 'normal',
        triggeredBy: {
          userId: mockUsers.admin._id,
          userName: mockUsers.admin.name,
          userRole: mockUsers.admin.role
        },
        relatedData: {
          entityType: 'meeting',
          entityData: {
            meetingType: 'team_meeting',
            date: 'Next Friday',
            time: '10:00 AM'
          }
        },
        requiresAction: false,
        actionUrl: '/calendar/team-meeting'
      }
    );
    console.log('Result:', result4.success ? '✅ Success' : '❌ Failed');
    console.log('');

    console.log('🎉 All tests completed! Check the notification tab in your app to see the stored notifications.');
    console.log('');
    console.log('📊 Test Summary:');
    console.log(`✅ Basic notification: ${result1.success ? 'PASSED' : 'FAILED'}`);
    console.log(`✅ Enhanced notification: ${result2.success ? 'PASSED' : 'FAILED'}`);
    console.log(`✅ User notification: ${result3.success ? 'PASSED' : 'FAILED'}`);
    console.log(`✅ Role notification: ${result4.success ? 'PASSED' : 'FAILED'}`);

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.error(error);
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('\n🔐 Database connection closed');
    process.exit(0);
  }
}

// Run the test
if (require.main === module) {
  testNotificationSystem();
}

module.exports = { testNotificationSystem };
