const User = require('../models/users');
const NotificationService = require('../services/NotificationService');
const NotificationController = require('../controllers/NotificationController');
const Notification = require('../models/Notification');
const PartRequest = require('../models/PartRequest');
const Task = require('../models/task');
const SaleOrder = require('../models/SaleOrder');
const Part = require('../models/Part');
const {
  sendInventoryRequestNotification,
  sendInventoryApprovedNotification,
  sendTaskAssignedNotification,
  sendTaskStatusUpdateNotification,
  sendNotificationToAdmin,
  sendNotificationToRole,
  sendLowStockAlert,
  sendInventoryUpdateNotification,
  sendSaleOrderStatusNotification
} = require('../utils/notificationUtils');

const notificationService = new NotificationService();

class NotificationTestManager {
  constructor() {
    this.testResults = [];
  }

  async logTest(testName, success, message, details = {}) {
    const result = {
      test: testName,
      success,
      message,
      details,
      timestamp: new Date()
    };
    this.testResults.push(result);
    
    const status = success ? '✅' : '❌';
    console.log(`${status} ${testName}: ${message}`);
    if (Object.keys(details).length > 0) {
      console.log('   Details:', details);
    }
  }

  async checkDatabaseStorage(notificationType, timeWindow = 5000) {
    // Check if notification was actually stored in database
    const cutoffTime = new Date(Date.now() - timeWindow);
    const dbNotifications = await Notification.find({
      type: notificationType,
      createdAt: { $gte: cutoffTime }
    }).sort({ createdAt: -1 }).limit(5);

    return {
      found: dbNotifications.length > 0,
      count: dbNotifications.length,
      latest: dbNotifications[0] || null
    };
  }

  // ===========================================
  // TECHNICIAN NOTIFICATION TESTS
  // ===========================================

  async testTechnicianTaskAssigned() {
    console.log('\n👨‍🔧 Testing: Technician - New Task Assigned');
    
    try {
      const technician = await User.findOne({ role: 'technician' });
      if (!technician) {
        await this.logTest('Technician Task Assigned', false, 'No technician found');
        return false;
      }

      const admin = await User.findOne({ role: 'admin' });
      const mockTask = {
        _id: 'test-task-' + Date.now(),
        saleOrder: { customerName: 'Test Customer', ticketNumber: 'TEST-001' },
        technician: technician._id,
        status: 'Assigned'
      };

      const result = await sendTaskAssignedNotification(
        mockTask,
        {
          userId: admin?._id || technician._id,
          userName: admin?.name || 'System',
          userRole: admin?.role || 'system'
        }
      );

      // Check database storage
      const dbCheck = await this.checkDatabaseStorage('task_assigned');

      await this.logTest(
        'Technician Task Assigned',
        result?.success && dbCheck.found,
        `Task assignment notification - DB stored: ${dbCheck.found}`,
        { technicianId: technician._id, dbNotifications: dbCheck.count, result }
      );

      return result?.success && dbCheck.found;
    } catch (error) {
      await this.logTest('Technician Task Assigned', false, error.message);
      return false;
    }
  }

  async testTechnicianTaskStatusUpdates() {
    console.log('\n👨‍🔧 Testing: Technician - Task Status Updates');
    
    const statuses = [
      { from: 'Pending', to: 'In-Progress', priority: 'normal' },
      { from: 'In-Progress', to: 'Completed', priority: 'high' },
      { from: 'Assigned', to: 'Pending', priority: 'normal' }
    ];

    let allPassed = true;

    for (const statusChange of statuses) {
      try {
        const technician = await User.findOne({ role: 'technician' });
        if (!technician) continue;

        const mockTask = {
          _id: 'test-task-' + Date.now(),
          saleOrder: { customerName: 'Test Customer', ticketNumber: 'TEST-002' },
          technician: technician._id,
          status: statusChange.to
        };

        const result = await sendTaskStatusUpdateNotification(
          mockTask,
          statusChange.to,
          statusChange.from,
          {
            userId: technician._id,
            userName: technician.name,
            userRole: technician.role
          }
        );

        const dbCheck = await this.checkDatabaseStorage('task_updated');

        const testPassed = result?.success && dbCheck.found;
        if (!testPassed) allPassed = false;

        await this.logTest(
          `Task Status: ${statusChange.from} → ${statusChange.to}`,
          testPassed,
          `Status update notification - DB stored: ${dbCheck.found}`,
          { statusChange, dbNotifications: dbCheck.count }
        );

      } catch (error) {
        await this.logTest(`Task Status: ${statusChange.from} → ${statusChange.to}`, false, error.message);
        allPassed = false;
      }
    }

    return allPassed;
  }

  async testTechnicianInventoryApproved() {
    console.log('\n👨‍🔧 Testing: Technician - Inventory Approved');
    
    try {
      const technician = await User.findOne({ role: 'technician' });
      const admin = await User.findOne({ role: 'admin' });
      
      if (!technician) {
        await this.logTest('Technician Inventory Approved', false, 'No technician found');
        return false;
      }

      const result = await sendInventoryApprovedNotification(
        technician._id,
        {
          partName: 'iPhone 14 Screen',
          quantity: 1,
          requestId: 'test-request-' + Date.now(),
          taskId: 'test-task-' + Date.now(),
          ticketNumber: 'TEST-003'
        },
        {
          userId: admin?._id || technician._id,
          userName: admin?.name || 'Admin',
          userRole: admin?.role || 'admin'
        }
      );

      const dbCheck = await this.checkDatabaseStorage('inventory_approved');

      await this.logTest(
        'Technician Inventory Approved',
        result?.success && dbCheck.found,
        `Inventory approval notification - DB stored: ${dbCheck.found}`,
        { technicianId: technician._id, dbNotifications: dbCheck.count }
      );

      return result?.success && dbCheck.found;
    } catch (error) {
      await this.logTest('Technician Inventory Approved', false, error.message);
      return false;
    }
  }

  // ===========================================
  // INVENTORY NOTIFICATION TESTS
  // ===========================================

  async testInventoryRequest() {
    console.log('\n📦 Testing: Inventory - Request Inventory');
    
    try {
      const technician = await User.findOne({ role: 'technician' });
      if (!technician) {
        await this.logTest('Inventory Request', false, 'No technician found');
        return false;
      }

      const result = await sendInventoryRequestNotification(
        {
          partName: 'iPhone 13 Battery',
          quantity: 2,
          requestId: 'test-request-' + Date.now(),
          taskId: 'test-task-' + Date.now(),
          ticketNumber: 'TEST-004'
        },
        {
          userId: technician._id,
          userName: technician.name,
          userRole: technician.role
        }
      );

      const dbCheck = await this.checkDatabaseStorage('inventory_request');

      await this.logTest(
        'Inventory Request',
        result?.success && dbCheck.found,
        `Inventory request notification - DB stored: ${dbCheck.found}`,
        { requesterId: technician._id, dbNotifications: dbCheck.count }
      );

      return result?.success && dbCheck.found;
    } catch (error) {
      await this.logTest('Inventory Request', false, error.message);
      return false;
    }
  }

  async testInventoryLowStock() {
    console.log('\n📦 Testing: Inventory - Low Stock Alert');
    
    try {
      const result = await sendLowStockAlert(
        {
          partName: 'iPhone 12 Camera',
          currentStock: 2,
          minStock: 10,
          partId: 'test-part-' + Date.now()
        },
        {
          userId: 'system',
          userName: 'System',
          userRole: 'system'
        }
      );

      const dbCheck = await this.checkDatabaseStorage('inventory_low');

      await this.logTest(
        'Inventory Low Stock Alert',
        result?.success && dbCheck.found,
        `Low stock alert notification - DB stored: ${dbCheck.found}`,
        { dbNotifications: dbCheck.count }
      );

      return result?.success && dbCheck.found;
    } catch (error) {
      await this.logTest('Inventory Low Stock Alert', false, error.message);
      return false;
    }
  }

  async testInventoryUpdates() {
    console.log('\n📦 Testing: Inventory - Stock Updates');
    
    try {
      const admin = await User.findOne({ role: 'admin' });
      
      const result = await sendInventoryUpdateNotification(
        {
          partName: 'iPhone 11 Charging Port',
          oldStock: 5,
          newStock: 15,
          partId: 'test-part-' + Date.now(),
          changeType: 'increased'
        },
        {
          userId: admin?._id || 'system',
          userName: admin?.name || 'System',
          userRole: admin?.role || 'admin'
        }
      );

      const dbCheck = await this.checkDatabaseStorage('inventory_updated');

      await this.logTest(
        'Inventory Stock Updates',
        result?.success && dbCheck.found,
        `Stock update notification - DB stored: ${dbCheck.found}`,
        { dbNotifications: dbCheck.count }
      );

      return result?.success && dbCheck.found;
    } catch (error) {
      await this.logTest('Inventory Stock Updates', false, error.message);
      return false;
    }
  }

  // ===========================================
  // RECEPTION NOTIFICATION TESTS
  // ===========================================

  async testReceptionTaskUpdates() {
    console.log('\n🏢 Testing: Reception - Task Status Updates');
    
    const receptionStatuses = [
      { status: 'In-Progress', message: 'Task is now being worked on' },
      { status: 'Pending', message: 'Task waiting for technician' },
      { status: 'Completed', message: 'Task finished' }
    ];

    let allPassed = true;

    for (const statusInfo of receptionStatuses) {
      try {
        const technician = await User.findOne({ role: 'technician' });
        if (!technician) continue;

        const mockTask = {
          _id: 'test-task-' + Date.now(),
          saleOrder: { customerName: 'Reception Test Customer', ticketNumber: 'REC-001' },
          technician: technician._id,
          status: statusInfo.status
        };

        // Send notification to reception role
        const result = await sendNotificationToRole(
          'reception',
          `Task ${statusInfo.status}`,
          statusInfo.message,
          {
            type: 'task_updated',
            priority: statusInfo.status === 'Completed' ? 'high' : 'normal',
            triggeredBy: {
              userId: technician._id,
              userName: technician.name,
              userRole: technician.role
            }
          }
        );

        const dbCheck = await this.checkDatabaseStorage('task_updated');

        const testPassed = result?.success && dbCheck.found;
        if (!testPassed) allPassed = false;

        await this.logTest(
          `Reception Task: ${statusInfo.status}`,
          testPassed,
          `Reception task notification - DB stored: ${dbCheck.found}`,
          { status: statusInfo.status, dbNotifications: dbCheck.count }
        );

      } catch (error) {
        await this.logTest(`Reception Task: ${statusInfo.status}`, false, error.message);
        allPassed = false;
      }
    }

    return allPassed;
  }

  async testReceptionSaleOrderUpdates() {
    console.log('\n🏢 Testing: Reception - Sale Order Status Updates');
    
    const saleOrderStatuses = [
      { status: 'New', message: 'New sale order created', priority: 'high' },
      { status: 'Diagnosed', message: 'Order has been diagnosed', priority: 'normal' },
      { status: 'Task Created', message: 'Task created for the order', priority: 'normal' },
      { status: 'Post-Diagnosed', message: 'Post-diagnosis completed', priority: 'normal' },
      { status: 'Convert to Sale', message: 'Converting to final sale', priority: 'high' },
      { status: 'Completed', message: 'Order fully completed', priority: 'high' }
    ];

    let allPassed = true;

    for (const statusInfo of saleOrderStatuses) {
      try {
        // Send notification to reception and admin
        const result = await sendNotificationToRole(
          'reception',
          `Sale Order: ${statusInfo.status}`,
          statusInfo.message,
          {
            type: 'sale_order_updated',
            priority: statusInfo.priority,
            triggeredBy: {
              userId: 'system',
              userName: 'System',
              userRole: 'system'
            }
          }
        );

        const dbCheck = await this.checkDatabaseStorage('sale_order_updated');

        const testPassed = result?.success && dbCheck.found;
        if (!testPassed) allPassed = false;

        await this.logTest(
          `Sale Order: ${statusInfo.status}`,
          testPassed,
          `Sale order notification - DB stored: ${dbCheck.found}`,
          { status: statusInfo.status, dbNotifications: dbCheck.count }
        );

      } catch (error) {
        await this.logTest(`Sale Order: ${statusInfo.status}`, false, error.message);
        allPassed = false;
      }
    }

    return allPassed;
  }

  async testReceptionInventoryNotifications() {
    console.log('\n🏢 Testing: Reception - Inventory Notifications');
    
    const inventoryTypes = [
      { type: 'request', title: 'Inventory Request', message: 'New part requests submitted' },
      { type: 'approved', title: 'Inventory Approved', message: 'Requests have been approved' },
      { type: 'low', title: 'Inventory Low', message: 'Low stock alerts for awareness' },
      { type: 'added', title: 'Inventory Added', message: 'New stock notifications' }
    ];

    let allPassed = true;

    for (const invType of inventoryTypes) {
      try {
        const result = await sendNotificationToRole(
          'reception',
          invType.title,
          invType.message,
          {
            type: `inventory_${invType.type}`,
            priority: invType.type === 'low' ? 'high' : 'normal',
            triggeredBy: {
              userId: 'system',
              userName: 'System',
              userRole: 'system'
            }
          }
        );

        const dbCheck = await this.checkDatabaseStorage(`inventory_${invType.type}`);

        const testPassed = result?.success && dbCheck.found;
        if (!testPassed) allPassed = false;

        await this.logTest(
          `Reception Inventory: ${invType.title}`,
          testPassed,
          `Reception inventory notification - DB stored: ${dbCheck.found}`,
          { type: invType.type, dbNotifications: dbCheck.count }
        );

      } catch (error) {
        await this.logTest(`Reception Inventory: ${invType.title}`, false, error.message);
        allPassed = false;
      }
    }

    return allPassed;
  }

  // ===========================================
  // COMPREHENSIVE TEST RUNNER
  // ===========================================

  async runAllNotificationScenarios(userId = null) {
    console.log('🧪 Starting COMPREHENSIVE Notification Test Suite for ALL Scenarios...\n');
    console.log('📊 This will test ALL notification types mentioned in requirements\n');
    
    this.testResults = [];
    
    // Test 1: Device Token Check
    await this.testUserDeviceTokens();
    
    if (userId) {
      await this.testFirebaseNotification(userId);
      await this.testDatabaseNotification(userId);
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🔧 TECHNICIAN NOTIFICATION TESTS');
    console.log('='.repeat(60));
    
    await this.testTechnicianTaskAssigned();
    await this.testTechnicianTaskStatusUpdates();
    await this.testTechnicianInventoryApproved();
    
    console.log('\n' + '='.repeat(60));
    console.log('📦 INVENTORY NOTIFICATION TESTS');
    console.log('='.repeat(60));
    
    await this.testInventoryRequest();
    await this.testInventoryLowStock();
    await this.testInventoryUpdates();
    
    console.log('\n' + '='.repeat(60));
    console.log('🏢 RECEPTION NOTIFICATION TESTS');
    console.log('='.repeat(60));
    
    await this.testReceptionTaskUpdates();
    await this.testReceptionSaleOrderUpdates();
    await this.testReceptionInventoryNotifications();
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 COMPREHENSIVE TEST SUMMARY');
    console.log('='.repeat(60));
    
    const passed = this.testResults.filter(r => r.success).length;
    const total = this.testResults.length;
    
    console.log(`✅ Passed: ${passed}/${total} tests (${Math.round((passed/total)*100)}%)`);
    console.log(`❌ Failed: ${total - passed}/${total} tests`);
    
    if (total - passed > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.testResults.filter(r => !r.success).forEach(test => {
        console.log(`   - ${test.test}: ${test.message}`);
      });
      
      console.log('\n💡 COMMON ISSUES TO CHECK:');
      console.log('   1. Device tokens not registered (users need to login)');
      console.log('   2. Firebase configuration issues');
      console.log('   3. Database connection problems');
      console.log('   4. Missing notification utility functions');
      console.log('   5. User roles not properly set up');
    } else {
      console.log('\n🎉 ALL TESTS PASSED! Notification system is working perfectly!');
    }
    
    // Check database storage summary
    const dbStorageResults = this.testResults.filter(r => r.details.dbNotifications !== undefined);
    const dbStorageSuccess = dbStorageResults.filter(r => r.details.dbNotifications > 0).length;
    
    console.log(`\n💾 DATABASE STORAGE: ${dbStorageSuccess}/${dbStorageResults.length} notifications stored`);
    
    return {
      passed,
      total,
      success: passed === total,
      dbStorageRate: dbStorageResults.length > 0 ? `${Math.round((dbStorageSuccess/dbStorageResults.length)*100)}%` : 'N/A',
      results: this.testResults
    };
  }

  getResults() {
    return {
      passed: this.testResults.filter(r => r.success).length,
      total: this.testResults.length,
      results: this.testResults
    };
  }
}

module.exports = NotificationTestManager;
