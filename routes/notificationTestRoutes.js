const express = require('express');
const router = express.Router();
const {
  runAllNotificationTests,
  testSpecificScenario,
  checkNotificationStorage,
  diagnoseUser,
  getTestScenarios,
  getUsersWithTokens
} = require('../controllers/notificationTestController');

// GET routes
router.get('/scenarios', getTestScenarios); // Get all available test scenarios
router.get('/users', getUsersWithTokens); // Get users with device tokens
router.get('/storage', checkNotificationStorage); // Check notification database storage
router.get('/diagnose/:userId', diagnoseUser); // Diagnose specific user

// POST routes
router.post('/run-all', runAllNotificationTests); // Run comprehensive test suite
router.post('/test-scenario', testSpecificScenario); // Test specific scenario

module.exports = router;
