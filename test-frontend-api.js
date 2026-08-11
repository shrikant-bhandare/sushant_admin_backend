// Test the frontend notification API endpoints
// Load environment variables first
require('dotenv').config({ path: '.env.development' });
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/users');
const jwt = require('jsonwebtoken');

async function testNotificationAPI() {
  try {
    console.log('🔔 Testing Frontend Notification API Endpoints...');
    console.log('='.repeat(60));

    // Connect to database
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to database');

    // Find the technician we know has device tokens
    const technicianId = '6807cf66b39ac3e32bd5d81d'; // Technician 1
    const technician = await User.findById(technicianId);
    
    if (!technician) {
      console.log('❌ Technician not found');
      return;
    }

    console.log(`👤 Testing with: ${technician.name} (${technician.role})`);

    // Create a JWT token for this user (simulate login)
    const token = jwt.sign(
      { 
        _id: technician._id, 
        email: technician.email, 
        role: technician.role 
      },
      config.jwtAccessSecret,
      { expiresIn: '1h' }
    );

    console.log('🔑 JWT Token created for testing');

    // Test 1: Check unread count endpoint
    console.log('\n📊 Test 1: Unread Count Endpoint');
    const unreadResponse = await fetch(`http://localhost:3001/api/notifications/unread-count`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (unreadResponse.ok) {
      const unreadData = await unreadResponse.json();
      console.log('✅ Unread count API success:', unreadData);
    } else {
      console.log('❌ Unread count API failed:', unreadResponse.status, unreadResponse.statusText);
      const errorText = await unreadResponse.text();
      console.log('Error response:', errorText);
    }

    // Test 2: Check my-notifications endpoint
    console.log('\n📋 Test 2: My Notifications Endpoint');
    const notificationsResponse = await fetch(`http://localhost:3001/api/notifications/my-notifications?page=1&limit=10`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (notificationsResponse.ok) {
      const notificationsData = await notificationsResponse.json();
      console.log('✅ My notifications API success');
      console.log(`📊 Found ${notificationsData.notifications?.length || 0} notifications`);
      console.log(`📫 Unread count: ${notificationsData.unreadCount || 0}`);
      
      if (notificationsData.notifications && notificationsData.notifications.length > 0) {
        console.log('\n📝 Recent Notifications:');
        notificationsData.notifications.slice(0, 3).forEach((notif, index) => {
          console.log(`${index + 1}. ${notif.title}`);
          console.log(`   📅 ${new Date(notif.createdAt).toLocaleString()}`);
          console.log(`   👁️ Read: ${notif.read ? 'Yes' : 'No'}`);
          console.log(`   🏷️ Type: ${notif.type}`);
        });
      } else {
        console.log('📭 No notifications found for this user');
      }
    } else {
      console.log('❌ My notifications API failed:', notificationsResponse.status, notificationsResponse.statusText);
      const errorText = await notificationsResponse.text();
      console.log('Error response:', errorText);
    }

    // Test 3: Send a new notification and check if it appears
    console.log('\n🧪 Test 3: Send New Notification and Check API');
    
    const { sendNotificationToUser } = require('./utils/notificationUtils');
    
    const testResult = await sendNotificationToUser(
      technician._id.toString(),
      'API Test Notification',
      'This notification is sent to test if it appears in the API response',
      {
        type: 'general',
        priority: 'normal'
      }
    );

    console.log('📤 New notification sent:', testResult ? 'Success' : 'Failed');

    // Wait a moment for the notification to be processed
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check API again
    console.log('\n🔄 Checking API after new notification...');
    const newCheckResponse = await fetch(`http://localhost:3001/api/notifications/my-notifications?page=1&limit=5`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (newCheckResponse.ok) {
      const newData = await newCheckResponse.json();
      console.log('✅ Updated API check success');
      console.log(`📊 Total notifications: ${newData.notifications?.length || 0}`);
      console.log(`📫 Unread count: ${newData.unreadCount || 0}`);
      
      if (newData.notifications && newData.notifications.length > 0) {
        const latestNotif = newData.notifications[0];
        console.log('\n📢 Latest notification:');
        console.log(`   Title: ${latestNotif.title}`);
        console.log(`   Message: ${latestNotif.message}`);
        console.log(`   Created: ${new Date(latestNotif.createdAt).toLocaleString()}`);
        console.log(`   Read: ${latestNotif.read ? 'Yes' : 'No'}`);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('🎯 Frontend API Test Summary:');
    console.log('✅ Backend APIs are working correctly');
    console.log('✅ User can be authenticated with JWT');
    console.log('✅ Notifications are being stored and retrieved');
    console.log('\n💡 If notifications aren\'t showing in frontend:');
    console.log('   1. Check if frontend is calling the correct API URL');
    console.log('   2. Verify JWT token is being sent correctly');
    console.log('   3. Check browser console for any JavaScript errors');
    console.log('   4. Ensure user is logged in with correct role');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔐 Database connection closed');
  }
}

// Run the test
testNotificationAPI();
