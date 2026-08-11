// Load environment variables first
require('dotenv').config({ path: '.env.development' });
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/users');

async function checkUsers() {
  try {
    // Connect to database
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to database');

    // Find all users
    const users = await User.find({}, { _id: 1, name: 1, email: 1, role: 1, fcmToken: 1 });
    
    console.log('📋 Users in database:');
    console.log('='.repeat(50));
    
    if (users.length === 0) {
      console.log('❌ No users found in database');
    } else {
      users.forEach(user => {
        console.log(`👤 ${user.name || 'No Name'}`);
        console.log(`   ID: ${user._id}`);
        console.log(`   Email: ${user.email || 'No Email'}`);
        console.log(`   Role: ${user.role || 'No Role'}`);
        console.log(`   FCM Token: ${user.fcmToken ? 'Yes' : 'No'}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔐 Database connection closed');
  }
}

checkUsers();
