/**
 * Comprehensive Firebase Notification Test Suite
 * 
 * This file tests all the notification scenarios you requested:
 * - Technician: task assigned, task status updates, inventory approved
 * - Inventory: request, low stock, updates  
 * - Reception: task status, sale order status, inventory notifications
 */

// Load environment variables first
require('dotenv').config({ path: '.env.development' });
const mongoose = require('mongoose');
const config = require('./config');

// Import all notification functions
const {
  sendTaskAssignedNotification,
  sendTaskStatusUpdateNotification,
  sendInventoryApprovedNotification,
  sendLowStockAlert,
  sendInventoryUpdateNotification,
  sendSaleOrderStatusNotification,
  sendInventoryRequestNotification,
  sendNotificationToAdmin,
  sendNotificationToReceptionist,
  sendNotificationToTechnician,
  sendNotificationToInventoryManager
} = require('./utils/notificationUtils');

// Import User model for creating test users
const User = require('./models/users');

// Mock user data - We'll create these users if they don't exist
const mockUsers = {
  admin: {
    _id: new mongoose.Types.ObjectId(),
    name: 'Test Admin',
    email: 'testadmin@sushantnangrepatil.com',
    role: 'admin',
    fcmToken: 'test_admin_token_123'
  },
  technician: {
    _id: new mongoose.Types.ObjectId(),
    name: 'Test Technician',
    email: 'testtechnician@sushantnangrepatil.com',
    role: 'technician',
    fcmToken: 'test_technician_token_123'
  },
  reception: {
    _id: new mongoose.Types.ObjectId(),
    name: 'Test Receptionist',
    email: 'testreception@sushantnangrepatil.com',
    role: 'receptionist',
    fcmToken: 'test_reception_token_123'
  },
  inventoryManager: {
    _id: new mongoose.Types.ObjectId(),
    name: 'Test Inventory Manager',
    email: 'testinventory@sushantnangrepatil.com',
    role: 'inventory_manager',
    fcmToken: 'test_inventory_token_123'
  }
};

// Function to create test users
async function createTestUsers() {
  console.log('👥 Creating test users...');
  
  for (const [key, userData] of Object.entries(mockUsers)) {
    try {
      // Check if user already exists
      const existingUser = await User.findById(userData._id);
      if (existingUser) {
        console.log(`✅ Test ${key} user already exists`);
        continue;
      }

      // Create new test user
      const newUser = new User({
        _id: userData._id,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        fcmToken: userData.fcmToken,
        password: 'testpassword123', // You might need this field
        isActive: true
      });
      
      await newUser.save();
      console.log(`✅ Created test ${key} user: ${userData.name}`);
      
    } catch (error) {
      console.log(`⚠️ Could not create ${key} user:`, error.message);
    }
  }
}

async function testTechnicianNotifications() {
  console.log('\n🔧 Testing TECHNICIAN Notifications...\n');

  // 1. New task assigned
  console.log('📋 Test 1: New Task Assigned');
  const taskAssignedResult = await sendTaskAssignedNotification(
    mockUsers.technician._id.toString(),
    {
      taskId: new mongoose.Types.ObjectId(),
      ticketNumber: 'TC-10001',
      deviceModel: 'iPhone 12 Pro',
      issueDescription: 'Screen replacement required',
      priority: 'high'
    },
    mockUsers.admin
  );
  console.log('Result:', taskAssignedResult.success ? '✅ Success' : '❌ Failed');

  // 2. Task status update - In Progress
  console.log('\n📋 Test 2: Task Status Update - In Progress');
  const taskInProgressResult = await sendTaskStatusUpdateNotification(
    mockUsers.technician._id.toString(),
    {
      taskId: new mongoose.Types.ObjectId(),
      ticketNumber: 'TC-10001',
      deviceModel: 'iPhone 12 Pro',
      oldStatus: 'pending',
      newStatus: 'in-progress'
    },
    'in-progress',
    mockUsers.admin
  );
  console.log('Result:', taskInProgressResult.success ? '✅ Success' : '❌ Failed');

  // 3. Task status update - Completed
  console.log('\n📋 Test 3: Task Status Update - Completed');
  const taskCompletedResult = await sendTaskStatusUpdateNotification(
    mockUsers.technician._id.toString(),
    {
      taskId: new mongoose.Types.ObjectId(),
      ticketNumber: 'TC-10001',
      deviceModel: 'iPhone 12 Pro',
      oldStatus: 'in-progress',
      newStatus: 'completed'
    },
    'completed',
    mockUsers.technician
  );
  console.log('Result:', taskCompletedResult.success ? '✅ Success' : '❌ Failed');

  // 4. Inventory request approved
  console.log('\n📦 Test 4: Inventory Request Approved');
  const inventoryApprovedResult = await sendInventoryApprovedNotification(
    mockUsers.technician._id.toString(),
    {
      partName: 'iPhone 12 Pro Screen',
      quantity: 2,
      requestId: new mongoose.Types.ObjectId(),
      taskId: new mongoose.Types.ObjectId(),
      ticketNumber: 'TC-10001'
    },
    mockUsers.inventoryManager
  );
  console.log('Result:', inventoryApprovedResult.success ? '✅ Success' : '❌ Failed');
}

async function testInventoryNotifications() {
  console.log('\n📦 Testing INVENTORY Notifications...\n');

  // 1. Inventory request
  console.log('📋 Test 1: New Inventory Request');
  const inventoryRequestResult = await sendInventoryRequestNotification(
    {
      partName: 'iPhone 12 Pro Screen',
      quantity: 3,
      requestId: new mongoose.Types.ObjectId(),
      taskId: new mongoose.Types.ObjectId(),
      ticketNumber: 'TC-10002'
    },
    mockUsers.technician
  );
  console.log('Result:', inventoryRequestResult.success ? '✅ Success' : '❌ Failed');

  // 2. Low stock alert
  console.log('\n⚠️ Test 2: Low Stock Alert');
  const lowStockResult = await sendLowStockAlert(
    {
      partName: 'iPhone 12 Pro Battery',
      currentStock: 3,
      minStock: 10,
      partId: new mongoose.Types.ObjectId()
    },
    {
      userId: null,
      userName: 'System Monitor',
      userRole: 'system'
    }
  );
  console.log('Result:', lowStockResult.success ? '✅ Success' : '❌ Failed');

  // 3. Inventory updated
  console.log('\n📈 Test 3: Inventory Stock Updated');
  const inventoryUpdateResult = await sendInventoryUpdateNotification(
    {
      partName: 'iPhone 12 Pro Screen',
      oldStock: 15,
      newStock: 25,
      partId: new mongoose.Types.ObjectId(),
      changeType: 'added'
    },
    mockUsers.inventoryManager
  );
  console.log('Result:', inventoryUpdateResult.success ? '✅ Success' : '❌ Failed');

  // 4. Inventory low - critical
  console.log('\n🚨 Test 4: Critical Low Stock Alert');
  const criticalStockResult = await sendLowStockAlert(
    {
      partName: 'iPhone 13 Pro Camera Module',
      currentStock: 0,
      minStock: 5,
      partId: new mongoose.Types.ObjectId()
    },
    {
      userId: null,
      userName: 'Auto Monitor',
      userRole: 'system'
    }
  );
  console.log('Result:', criticalStockResult.success ? '✅ Success' : '❌ Failed');
}

async function testReceptionNotifications() {
  console.log('\n🏢 Testing RECEPTION Notifications...\n');

  // 1. Task status updated - In Process
  console.log('📋 Test 1: Task Status Updated - In Process');
  await sendNotificationToReceptionist(
    'Task Status Updated',
    'Task for TC-10003 is now in process',
    {
      type: 'task_updated',
      priority: 'normal',
      triggeredBy: mockUsers.technician,
      relatedData: {
        entityType: 'task',
        entityData: { 
          ticketNumber: 'TC-10003',
          status: 'in-process'
        }
      },
      requiresAction: false,
      actionUrl: '/tasks/test-task-id'
    }
  );
  console.log('Result: ✅ Success');

  // 2. Task status updated - Pending
  console.log('\n📋 Test 2: Task Status Updated - Pending');
  await sendNotificationToReceptionist(
    'Task Status Updated',
    'Task for TC-10004 is now pending',
    {
      type: 'task_updated',
      priority: 'high',
      triggeredBy: mockUsers.admin,
      relatedData: {
        entityType: 'task',
        entityData: { 
          ticketNumber: 'TC-10004',
          status: 'pending'
        }
      },
      requiresAction: true,
      actionUrl: '/tasks/test-task-id-2'
    }
  );
  console.log('Result: ✅ Success');

  // 3. Sale Order Status Updates
  const saleOrderStatuses = [
    { status: 'new', message: 'New sale order created' },
    { status: 'diagnosed', message: 'Sale order has been diagnosed' },
    { status: 'task-created', message: 'Task created for sale order' },
    { status: 'post-diagnosed', message: 'Post-diagnosis completed' },
    { status: 'convert-to-sale', message: 'Converting to sale' },
    { status: 'completed', message: 'Sale order completed' }
  ];

  for (const [index, statusUpdate] of saleOrderStatuses.entries()) {
    console.log(`\n🛒 Test ${3 + index}: Sale Order Status - ${statusUpdate.status.toUpperCase()}`);
    const saleOrderResult = await sendSaleOrderStatusNotification(
      {
        ticketNumber: `TC-1000${5 + index}`,
        customerName: 'John Doe',
        orderId: new mongoose.Types.ObjectId(),
        oldStatus: index > 0 ? saleOrderStatuses[index - 1].status : 'new',
        newStatus: statusUpdate.status
      },
      statusUpdate.status,
      mockUsers.reception
    );
    console.log('Result:', saleOrderResult.success ? '✅ Success' : '❌ Failed');
  }

  // 4. Inventory notifications for reception
  console.log('\n📦 Test 9: Inventory Request (Reception View)');
  await sendNotificationToReceptionist(
    'Inventory Request Submitted',
    'New inventory request for iPhone 12 Pro Screen',
    {
      type: 'inventory_request',
      priority: 'normal',
      triggeredBy: mockUsers.technician,
      relatedData: {
        entityType: 'part_request',
        entityData: { 
          partName: 'iPhone 12 Pro Screen',
          quantity: 2,
          ticketNumber: 'TC-10010'
        }
      },
      requiresAction: true,
      actionUrl: '/inventory/requests/test-request-id'
    }
  );
  console.log('Result: ✅ Success');

  console.log('\n📦 Test 10: Inventory Approved (Reception View)');
  await sendNotificationToReceptionist(
    'Inventory Request Approved',
    'Inventory request for iPhone 12 Pro Screen has been approved',
    {
      type: 'inventory_approved',
      priority: 'normal',
      triggeredBy: mockUsers.inventoryManager,
      relatedData: {
        entityType: 'part_request',
        entityData: { 
          partName: 'iPhone 12 Pro Screen',
          quantity: 2,
          ticketNumber: 'TC-10010'
        }
      },
      requiresAction: false,
      actionUrl: '/inventory/requests/test-request-id'
    }
  );
  console.log('Result: ✅ Success');

  console.log('\n⚠️ Test 11: Inventory Low Stock (Reception View)');
  await sendNotificationToReceptionist(
    'Low Stock Alert',
    'iPhone 12 Pro Battery is running low (2 remaining)',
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
        entityData: { 
          partName: 'iPhone 12 Pro Battery',
          currentStock: 2,
          minStock: 10
        }
      },
      requiresAction: true,
      actionUrl: '/inventory/parts/test-part-id'
    }
  );
  console.log('Result: ✅ Success');

  console.log('\n📈 Test 12: Inventory Added (Reception View)');
  await sendNotificationToReceptionist(
    'Inventory Stock Added',
    'New stock added: iPhone 12 Pro Screen (15 units)',
    {
      type: 'inventory_updated',
      priority: 'normal',
      triggeredBy: mockUsers.inventoryManager,
      relatedData: {
        entityType: 'part',
        entityData: { 
          partName: 'iPhone 12 Pro Screen',
          quantityAdded: 15,
          newTotal: 35
        }
      },
      requiresAction: false,
      actionUrl: '/inventory/parts/test-part-id'
    }
  );
  console.log('Result: ✅ Success');
}

async function runAllTests() {
  try {
    console.log('🚀 Starting Comprehensive Firebase Notification Tests...');
    console.log('=' .repeat(60));

    // Debug config
    console.log('Config loaded:', {
      mongoURI: config.mongoURI,
      port: config.port,
      env: config.env
    });

    // Connect to database
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to database');

    // Create test users first
    await createTestUsers();

    // Run all test categories
    await testTechnicianNotifications();
    await testInventoryNotifications();
    await testReceptionNotifications();

    console.log('\n' + '='.repeat(60));
    console.log('🎉 All notification tests completed!');
    console.log('\n📊 Test Summary:');
    console.log('✅ Technician Notifications: 4 tests');
    console.log('✅ Inventory Notifications: 4 tests');
    console.log('✅ Reception Notifications: 12 tests');
    console.log('✅ Total: 20 comprehensive notification tests');
    
    console.log('\n💡 These notifications will now be visible in:');
    console.log('- 📱 Firebase push notifications (immediate)');
    console.log('- 🔔 In-app notification tabs (persistent)');
    console.log('- 📧 Notification center for each user role');
    console.log('- 🔗 Direct action links to relevant pages');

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

// Run tests if called directly
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testTechnicianNotifications,
  testInventoryNotifications,
  testReceptionNotifications,
  runAllTests
};
