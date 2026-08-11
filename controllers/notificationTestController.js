const NotificationTestManager = require('../utils/NotificationTestManager');
const User = require('../models/users');
const Notification = require('../models/Notification');

const testManager = new NotificationTestManager();

// Run comprehensive tests for all notification scenarios
const runAllNotificationTests = async (req, res) => {
  try {
    console.log('🧪 Starting Comprehensive Notification Test Suite...');
    const { userId } = req.body;
    
    const results = await testManager.runAllNotificationScenarios(userId);
    
    res.json({
      success: true,
      message: 'All notification scenario tests completed',
      summary: {
        passed: results.passed,
        total: results.total,
        successRate: `${Math.round((results.passed/results.total)*100)}%`,
        dbStorageRate: results.dbStorageRate
      },
      results: results.results
    });
  } catch (error) {
    console.error('Test suite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error running notification tests',
      error: error.message
    });
  }
};

// Test specific notification scenario
const testSpecificScenario = async (req, res) => {
  try {
    const { scenario, userId } = req.body;
    let result;

    switch (scenario) {
      case 'technician_task_assigned':
        result = await testManager.testTechnicianTaskAssigned();
        break;
      
      case 'technician_task_status':
        result = await testManager.testTechnicianTaskStatusUpdates();
        break;
      
      case 'technician_inventory_approved':
        result = await testManager.testTechnicianInventoryApproved();
        break;
      
      case 'inventory_request':
        result = await testManager.testInventoryRequest();
        break;
      
      case 'inventory_low_stock':
        result = await testManager.testInventoryLowStock();
        break;
      
      case 'inventory_updates':
        result = await testManager.testInventoryUpdates();
        break;
      
      case 'reception_task_updates':
        result = await testManager.testReceptionTaskUpdates();
        break;
      
      case 'reception_sale_order':
        result = await testManager.testReceptionSaleOrderUpdates();
        break;
      
      case 'reception_inventory':
        result = await testManager.testReceptionInventoryNotifications();
        break;
      
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid scenario. Available: technician_task_assigned, technician_task_status, technician_inventory_approved, inventory_request, inventory_low_stock, inventory_updates, reception_task_updates, reception_sale_order, reception_inventory'
        });
    }

    res.json({
      success: true,
      scenario,
      result,
      message: `Test completed for scenario: ${scenario}`
    });
  } catch (error) {
    console.error('Specific test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error running specific test',
      error: error.message
    });
  }
};

// Check database storage for notifications
const checkNotificationStorage = async (req, res) => {
  try {
    const { timeWindow = 60000 } = req.query; // Default 1 minute
    const cutoffTime = new Date(Date.now() - parseInt(timeWindow));

    // Get all notifications created recently
    const recentNotifications = await Notification.find({
      createdAt: { $gte: cutoffTime }
    }).sort({ createdAt: -1 });

    // Group by type
    const byType = {};
    recentNotifications.forEach(notif => {
      if (!byType[notif.type]) {
        byType[notif.type] = 0;
      }
      byType[notif.type]++;
    });

    // Check for missing notification types
    const expectedTypes = [
      'task_assigned', 'task_updated', 'inventory_approved', 'inventory_request',
      'inventory_low', 'inventory_updated', 'sale_order_updated'
    ];

    const missingTypes = expectedTypes.filter(type => !byType[type]);

    res.json({
      success: true,
      summary: {
        total: recentNotifications.length,
        timeWindow: `${timeWindow/1000} seconds`,
        byType,
        missingTypes
      },
      notifications: recentNotifications.slice(0, 20) // Last 20 notifications
    });
  } catch (error) {
    console.error('Storage check error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking notification storage',
      error: error.message
    });
  }
};

// Get user diagnosis information
const diagnoseUser = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check device tokens
    const deviceTokenCount = user.deviceTokens?.length || 0;
    const lastToken = user.deviceTokens?.[deviceTokenCount - 1];

    // Check recent notifications
    const recentNotifications = await Notification.find({
      targetUsers: userId,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    }).sort({ createdAt: -1 }).limit(10);

    // Check notification settings (if available)
    const notificationSettings = user.notificationSettings || {};

    const diagnosis = {
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        email: user.email
      },
      deviceTokens: {
        count: deviceTokenCount,
        hasTokens: deviceTokenCount > 0,
        lastRegistered: lastToken?.timestamp || null,
        lastToken: lastToken?.deviceToken ? 
          lastToken.deviceToken.substring(0, 20) + '...' : null
      },
      recentNotifications: {
        count: recentNotifications.length,
        notifications: recentNotifications.map(n => ({
          type: n.type,
          title: n.title,
          createdAt: n.createdAt,
          read: n.readBy?.some(r => r.userId.toString() === userId)
        }))
      },
      settings: notificationSettings,
      recommendations: []
    };

    // Add recommendations
    if (deviceTokenCount === 0) {
      diagnosis.recommendations.push('User needs to login and register device token');
    }
    
    if (recentNotifications.length === 0) {
      diagnosis.recommendations.push('No recent notifications - check notification triggers');
    }
    
    if (deviceTokenCount > 0 && recentNotifications.length === 0) {
      diagnosis.recommendations.push('Device token exists but no notifications - check Firebase configuration');
    }

    res.json({
      success: true,
      diagnosis
    });
  } catch (error) {
    console.error('User diagnosis error:', error);
    res.status(500).json({
      success: false,
      message: 'Error diagnosing user',
      error: error.message
    });
  }
};

// Get available test scenarios
const getTestScenarios = async (req, res) => {
  try {
    const scenarios = {
      technician: [
        {
          id: 'technician_task_assigned',
          name: 'New Task Assigned',
          description: 'When a task is assigned to a technician',
          priority: 'High',
          recipients: 'Assigned technician + admins/managers'
        },
        {
          id: 'technician_task_status',
          name: 'Task Status Updates',
          description: 'Pending, In-Progress, Completed status changes',
          priority: 'Normal to High',
          recipients: 'Technician + reception + admins'
        },
        {
          id: 'technician_inventory_approved',
          name: 'Inventory Approved',
          description: 'When inventory request is approved',
          priority: 'Normal',
          recipients: 'Requesting technician'
        }
      ],
      inventory: [
        {
          id: 'inventory_request',
          name: 'Request Inventory',
          description: 'When technician requests parts',
          priority: 'Normal',
          recipients: 'Inventory managers + reception'
        },
        {
          id: 'inventory_low_stock',
          name: 'Inventory Low Stock',
          description: 'When stock falls below minimum threshold',
          priority: 'High',
          recipients: 'Inventory managers + admins'
        },
        {
          id: 'inventory_updates',
          name: 'Inventory Updates',
          description: 'When stock is added/modified',
          priority: 'Normal',
          recipients: 'Inventory managers + admins'
        }
      ],
      reception: [
        {
          id: 'reception_task_updates',
          name: 'Task Status Updated',
          description: 'In-Process, Pending, Completed for reception',
          priority: 'Normal to High',
          recipients: 'Reception staff'
        },
        {
          id: 'reception_sale_order',
          name: 'Sale Order Status Updated',
          description: 'New, Diagnosed, Task Created, etc.',
          priority: 'Normal to High',
          recipients: 'Reception staff + admins'
        },
        {
          id: 'reception_inventory',
          name: 'Inventory Notifications for Reception',
          description: 'All inventory-related updates for reception',
          priority: 'Normal',
          recipients: 'Reception staff'
        }
      ]
    };

    res.json({
      success: true,
      scenarios,
      totalScenarios: Object.values(scenarios).flat().length
    });
  } catch (error) {
    console.error('Get scenarios error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting test scenarios',
      error: error.message
    });
  }
};

// Get users with device tokens for testing
const getUsersWithTokens = async (req, res) => {
  try {
    const users = await User.find({}, 'name email role deviceTokens')
      .sort({ name: 1 });
    
    const usersWithTokens = users.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      deviceTokenCount: user.deviceTokens?.length || 0,
      hasTokens: (user.deviceTokens?.length || 0) > 0,
      lastTokenUpdate: user.deviceTokens?.length > 0 
        ? user.deviceTokens[user.deviceTokens.length - 1].timestamp || 
          user.deviceTokens[user.deviceTokens.length - 1].lastUpdated
        : null
    }));
    
    const summary = {
      totalUsers: users.length,
      usersWithTokens: usersWithTokens.filter(u => u.hasTokens).length,
      totalTokens: usersWithTokens.reduce((sum, u) => sum + u.deviceTokenCount, 0)
    };
    
    res.status(200).json({
      success: true,
      summary,
      users: usersWithTokens
    });
    
  } catch (error) {
    console.error('❌ Error getting users with tokens:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

module.exports = {
  runAllNotificationTests,
  testSpecificScenario,
  checkNotificationStorage,
  diagnoseUser,
  getTestScenarios,
  getUsersWithTokens
};
