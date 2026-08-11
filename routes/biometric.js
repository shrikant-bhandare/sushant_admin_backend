const express = require('express');
const router = express.Router();
const BiometricController = require('../controllers/BiometricController');
const BiometricDeviceController = require('../controllers/BiometricDeviceController');
const auth = require('../middlewares/auth');
const roleAuth = require('../middlewares/roleAuth');

// ============= BIOMETRIC USER ROUTES =============

// Create new biometric user (Admin/Reception only)
router.post('/users', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricController.createBiometricUser
);

// Get all biometric users (Admin/Reception/Manager)
router.get('/users', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricController.getAllBiometricUsers
);

// Get biometric user by ID
router.get('/users/:id', 
  auth, 
  BiometricController.getBiometricUserById
);

// Update biometric user (Admin/Reception only)
router.put('/users/:id', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricController.updateBiometricUser
);

// Delete biometric user (Admin only)
router.delete('/users/:id', 
  auth, 
  roleAuth(['admin']), 
  BiometricController.deleteBiometricUser
);

// ============= BIOMETRIC TEMPLATE ROUTES =============

// Add biometric template
router.post('/templates/add', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricController.addBiometricTemplate
);

// Remove biometric template
router.post('/templates/remove', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricController.removeBiometricTemplate
);

// ============= ATTENDANCE ROUTES =============

// Mark attendance (check-in/check-out)
router.post('/attendance/mark', 
  auth, 
  BiometricController.markAttendance
);

// Get today's attendance for a user
router.get('/attendance/today/:userId', 
  auth, 
  BiometricController.getTodayAttendance
);

// Get attendance by date range for a user
router.get('/attendance/user/:userId', 
  auth, 
  BiometricController.getAttendanceByDateRange
);

// Get all attendance (Admin/Reception/Manager)
router.get('/attendance', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricController.getAllAttendance
);

// Update attendance manually (Admin/Reception only)
router.put('/attendance/:attendanceId', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricController.updateAttendance
);

// ============= REPORTS AND ANALYTICS ROUTES =============

// Get attendance summary
router.get('/reports/summary', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricController.getAttendanceSummary
);

// Get department wise attendance
router.get('/reports/department', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricController.getDepartmentAttendance
);

// ============= DEVICE MANAGEMENT ROUTES =============

// Create new device (Admin only)
router.post('/devices', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.createDevice
);

// Get all devices
router.get('/devices', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricDeviceController.getAllDevices
);

// Get device by ID
router.get('/devices/:id', 
  auth, 
  roleAuth(['admin', 'receptionist', 'manager']), 
  BiometricDeviceController.getDeviceById
);

// Update device (Admin only)
router.put('/devices/:id', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.updateDevice
);

// Delete device (Admin only)
router.delete('/devices/:id', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.deleteDevice
);

// ============= DEVICE CONTROL ROUTES =============

// Test device connection
router.post('/devices/:id/test', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricDeviceController.testConnection
);

// Restart device
router.post('/devices/:id/restart', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.restartDevice
);

// Sync users to device
router.post('/devices/:id/sync-users', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricDeviceController.syncUsersToDevice
);

// Download attendance from device
router.post('/devices/:id/download-attendance', 
  auth, 
  roleAuth(['admin', 'receptionist']), 
  BiometricDeviceController.downloadAttendance
);

// ============= DEVICE CONFIGURATION ROUTES =============

// Get device configuration
router.get('/devices/:id/config', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.getDeviceConfig
);

// Update device configuration
router.put('/devices/:id/config', 
  auth, 
  roleAuth(['admin']), 
  BiometricDeviceController.updateDeviceConfig
);

// ============= DEVICE STATISTICS ROUTES =============

// Get device statistics
router.get('/devices-stats', 
  auth, 
  roleAuth(['admin', 'manager']), 
  BiometricDeviceController.getDeviceStats
);

// Get device health report
router.get('/devices-health', 
  auth, 
  roleAuth(['admin', 'manager']), 
  BiometricDeviceController.getDeviceHealth
);

// Record device scan
router.post('/devices/record-scan', 
  auth, 
  BiometricDeviceController.recordScan
);

// ============= PUBLIC ROUTES (for biometric devices) =============

// Mark attendance from device (no auth required, but should have device token)
router.post('/device/attendance', BiometricController.markAttendance);

// Health check for biometric devices
router.get('/device/health', (req, res) => {
  res.json({
    success: true,
    message: 'Biometric system is running',
    timestamp: new Date(),
    version: '1.0.0'
  });
});

module.exports = router;