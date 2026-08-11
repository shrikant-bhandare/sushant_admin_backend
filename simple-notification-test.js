// Load environment variables first
require('dotenv').config({ path: '.env.development' });
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/users');

// Import notification functions
const { sendNotificationToUser } = require('./utils/notificationUtils');

// Simple test function
async function testNotifications() {
  try {
    console.log('🚀 Starting Simple Notification Tests...');
    console.log('='.repeat(50));

    // Connect to database
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to database');

    // Find any existing user or create a test user
    let testUser = await User.findOne({});
    
    if (!testUser) {
      console.log('👤 No users found, creating test user...');
      testUser = new User({
        name: 'Test User',
        email: 'test@sushantnangrepatil.com',
        role: 'technician',
        fcmToken: 'test_token_123456',
        password: 'testpass123',
        isActive: true
      });
      await testUser.save();
      console.log('✅ Test user created');
    } else {
      console.log(`✅ Using existing user: ${testUser.name} (${testUser.role})`);
    }

    // Test 1: Simple notification
    console.log('\n📱 Test 1: Simple Notification Test');
    const result1 = await sendNotificationToUser(
      testUser._id.toString(),
      'Test Notification',
      'This is a test notification to verify the system is working',
      {
        type: 'test',
        timestamp: new Date().toISOString()
      }
    );
    
    if (result1) {
      console.log('✅ Notification sent successfully');
      console.log('📊 Result:', JSON.stringify(result1, null, 2));
    } else {
      console.log('❌ Notification failed');
    }

    // Test 2: Task Assignment Notification
    console.log('\n📋 Test 2: Task Assignment Notification');
    const result2 = await sendNotificationToUser(
      testUser._id.toString(),
      'New Task Assigned',
      'You have been assigned to repair iPhone 12 Pro - Screen Replacement',
      {
        type: 'task_assigned',
        taskId: new mongoose.Types.ObjectId(),
        ticketNumber: 'TC-10001',
        deviceModel: 'iPhone 12 Pro',
        repairType: 'Screen Replacement',
        priority: 'high',
        timestamp: new Date().toISOString()
      }
    );
    
    if (result2) {
      console.log('✅ Task assignment notification sent');
      console.log('📊 Result:', JSON.stringify(result2, null, 2));
    } else {
      console.log('❌ Task assignment notification failed');
    }

    // Test 3: Inventory Notification
    console.log('\n📦 Test 3: Inventory Notification');
    const result3 = await sendNotificationToUser(
      testUser._id.toString(),
      'Inventory Request Approved',
      'Your request for iPhone 12 Pro Screen (Qty: 2) has been approved',
      {
        type: 'inventory_approved',
        partName: 'iPhone 12 Pro Screen',
        quantity: 2,
        requestId: new mongoose.Types.ObjectId(),
        timestamp: new Date().toISOString()
      }
    );
    
    if (result3) {
      console.log('✅ Inventory notification sent');
      console.log('📊 Result:', JSON.stringify(result3, null, 2));
    } else {
      console.log('❌ Inventory notification failed');
    }

    console.log('\n' + '='.repeat(50));
    console.log('🎉 All notification tests completed!');
    console.log('\n📋 Summary:');
    console.log('• Test 1 (Simple):', result1 ? '✅ Success' : '❌ Failed');
    console.log('• Test 2 (Task):', result2 ? '✅ Success' : '❌ Failed');
    console.log('• Test 3 (Inventory):', result3 ? '✅ Success' : '❌ Failed');

    // Check if notifications were stored in database
    console.log('\n💾 Checking database storage...');
    const Notification = require('./models/Notification');
    const storedNotifications = await Notification.find({ userId: testUser._id }).sort({ createdAt: -1 }).limit(5);
    
    console.log(`📊 Found ${storedNotifications.length} notifications in database for this user`);
    storedNotifications.forEach((notif, index) => {
      console.log(`${index + 1}. ${notif.title} - ${notif.createdAt}`);
    });

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.error('Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔐 Database connection closed');
  }
}

// Run the tests
testNotifications();
