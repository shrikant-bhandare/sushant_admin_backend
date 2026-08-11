// Load environment variables first
require('dotenv').config({ path: '.env.development' });
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/users');

async function checkAllTechnicians() {
  try {
    console.log('🔍 Checking All Technicians and Their Device Tokens...');
    console.log('='.repeat(60));

    // Connect to database
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to database');

    // Find all technicians
    const technicians = await User.find({ role: 'technician' });
    
    console.log(`👥 Found ${technicians.length} technicians in the database:`);
    console.log('='.repeat(60));

    if (technicians.length === 0) {
      console.log('❌ No technicians found in database');
      return;
    }

    technicians.forEach((tech, index) => {
      const deviceTokenCount = tech.deviceTokens ? tech.deviceTokens.length : 0;
      const fcmTokenExists = tech.fcmToken ? 'Yes' : 'No';
      const lastLogin = tech.lastLogin ? tech.lastLogin : 'Never';
      const isActive = tech.isActive ? 'Active' : 'Inactive';
      
      console.log(`\n${index + 1}. 👤 ${tech.name || 'No Name'}`);
      console.log(`   📧 Email: ${tech.email || 'No Email'}`);
      console.log(`   🆔 ID: ${tech._id}`);
      console.log(`   📱 Device Tokens: ${deviceTokenCount}`);
      console.log(`   🔔 FCM Token: ${fcmTokenExists}`);
      console.log(`   🕐 Last Login: ${lastLogin}`);
      console.log(`   ⚡ Status: ${isActive}`);
      
      if (tech.deviceTokens && tech.deviceTokens.length > 0) {
        console.log(`   📲 Device Token Details:`);
        tech.deviceTokens.forEach((tokenObj, tokenIndex) => {
          const tokenPreview = tokenObj.deviceToken ? tokenObj.deviceToken.substring(0, 20) + '...' : 'Invalid token';
          const platform = tokenObj.platform || 'Unknown';
          const lastUsed = tokenObj.lastUsed || 'Never';
          console.log(`      ${tokenIndex + 1}. ${tokenPreview} (${platform}) - Last used: ${lastUsed}`);
        });
      }
      
      if (tech.fcmToken) {
        const fcmPreview = tech.fcmToken.substring(0, 20) + '...';
        console.log(`   🔔 FCM Token: ${fcmPreview}`);
      }
    });

    // Find technicians with device tokens
    const techniciansWithTokens = technicians.filter(tech => 
      (tech.deviceTokens && tech.deviceTokens.length > 0) || tech.fcmToken
    );

    console.log('\n' + '='.repeat(60));
    console.log('📊 SUMMARY:');
    console.log(`Total Technicians: ${technicians.length}`);
    console.log(`With Device Tokens: ${techniciansWithTokens.length}`);
    console.log(`Without Tokens: ${technicians.length - techniciansWithTokens.length}`);

    if (techniciansWithTokens.length > 0) {
      console.log('\n✅ Technicians Ready for Notifications:');
      techniciansWithTokens.forEach((tech, index) => {
        const tokenCount = tech.deviceTokens ? tech.deviceTokens.length : 0;
        const hasFCM = tech.fcmToken ? 1 : 0;
        const totalTokens = tokenCount + hasFCM;
        console.log(`   ${index + 1}. ${tech.name} - ${totalTokens} token(s) (ID: ${tech._id})`);
      });

      // Test notification with the first technician that has tokens
      const testTech = techniciansWithTokens[0];
      console.log(`\n🧪 Testing notification with: ${testTech.name}`);
      
      // Import notification function
      const { sendNotificationToUser } = require('./utils/notificationUtils');
      
      const testResult = await sendNotificationToUser(
        testTech._id.toString(),
        'Test Notification for Technician',
        `Hello ${testTech.name}! This is a test notification to verify your device receives notifications properly.`,
        {
          type: 'general',
          priority: 'normal',
          triggeredBy: {
            userId: testTech._id,
            userName: 'System Test',
            userRole: 'system'
          }
        }
      );

      console.log('📊 Test Result:', testResult ? '✅ Success' : '❌ Failed');

      // Check if notification was stored in database
      const Notification = require('./models/Notification');
      const storedNotifications = await Notification.find({ 
        'recipients.userId': testTech._id 
      }).sort({ createdAt: -1 }).limit(1);

      if (storedNotifications.length > 0) {
        const notif = storedNotifications[0];
        console.log('💾 Latest notification in database:');
        console.log(`   📝 Title: ${notif.title}`);
        console.log(`   📅 Created: ${notif.createdAt}`);
        console.log(`   📊 Status: ${notif.status}`);
      }

    } else {
      console.log('\n⚠️ No technicians have device tokens registered!');
      console.log('💡 Technicians need to:');
      console.log('   1. Log into the mobile/web app');
      console.log('   2. Allow notification permissions');
      console.log('   3. The app will automatically register their device token');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔐 Database connection closed');
  }
}

// Run the check
checkAllTechnicians();
