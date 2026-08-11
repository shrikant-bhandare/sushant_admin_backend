const BiometricUser = require('../models/BiometricUser');
const Attendance = require('../models/Attendance');
const User = require('../models/users');

class BiometricController {
  
  // ============= BIOMETRIC USER MANAGEMENT =============
  
  // Create new biometric user
  async createBiometricUser(req, res) {
    try {
      const {
        userId,
        employeeId,
        name,
        email,
        phone,
        department,
        designation,
        workingHours,
        permissions,
        emergencyContact,
        address,
        salary
      } = req.body;

      // Check if user already exists
      const existingUser = await BiometricUser.findOne({
        $or: [
          { userId },
          { employeeId },
          { email }
        ]
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this userId, employeeId, or email'
        });
      }

      // Create new biometric user
      const biometricUser = new BiometricUser({
        userId,
        employeeId,
        name,
        email,
        phone,
        department,
        designation,
        workingHours: workingHours || {
          startTime: '09:00',
          endTime: '18:00',
          workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        },
        permissions: permissions || {
          canMarkAttendance: true,
          canViewOwnAttendance: true,
          canEditAttendance: false
        },
        emergencyContact,
        address,
        salary,
        createdBy: req.user?._id
      });

      const savedUser = await biometricUser.save();

      res.status(201).json({
        success: true,
        message: 'Biometric user created successfully',
        data: savedUser
      });

    } catch (error) {
      console.error('Error creating biometric user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create biometric user',
        error: error.message
      });
    }
  }

  // Get all biometric users
  async getAllBiometricUsers(req, res) {
    try {
      const { page = 1, limit = 10, department, isActive, search } = req.query;
      
      let query = {};
      
      if (department) {
        query.department = department;
      }
      
      if (isActive !== undefined) {
        query.isActive = isActive === 'true';
      }
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { employeeId: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }

      const users = await BiometricUser.find(query)
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await BiometricUser.countDocuments(query);

      res.json({
        success: true,
        data: users,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching biometric users:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch biometric users',
        error: error.message
      });
    }
  }

  // Get biometric user by ID
  async getBiometricUserById(req, res) {
    try {
      const user = await BiometricUser.findById(req.params.id)
        .populate('createdBy', 'name email');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      res.json({
        success: true,
        data: user
      });

    } catch (error) {
      console.error('Error fetching biometric user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch biometric user',
        error: error.message
      });
    }
  }

  // Update biometric user
  async updateBiometricUser(req, res) {
    try {
      const updates = req.body;
      delete updates._id; // Remove _id from updates

      const user = await BiometricUser.findByIdAndUpdate(
        req.params.id,
        updates,
        { new: true, runValidators: true }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      res.json({
        success: true,
        message: 'Biometric user updated successfully',
        data: user
      });

    } catch (error) {
      console.error('Error updating biometric user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update biometric user',
        error: error.message
      });
    }
  }

  // Delete biometric user
  async deleteBiometricUser(req, res) {
    try {
      const user = await BiometricUser.findByIdAndDelete(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      // Also delete related attendance records (optional)
      // await Attendance.deleteMany({ biometricUserId: req.params.id });

      res.json({
        success: true,
        message: 'Biometric user deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting biometric user:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete biometric user',
        error: error.message
      });
    }
  }

  // ============= BIOMETRIC TEMPLATE MANAGEMENT =============

  // Add biometric template
  async addBiometricTemplate(req, res) {
    try {
      const { userId, fingerIndex, template, quality = 0 } = req.body;

      const user = await BiometricUser.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      await user.addBiometricTemplate(fingerIndex, template, quality);

      res.json({
        success: true,
        message: 'Biometric template added successfully',
        data: user.biometricTemplates
      });

    } catch (error) {
      console.error('Error adding biometric template:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add biometric template',
        error: error.message
      });
    }
  }

  // Remove biometric template
  async removeBiometricTemplate(req, res) {
    try {
      const { userId, fingerIndex } = req.body;

      const user = await BiometricUser.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      await user.removeBiometricTemplate(fingerIndex);

      res.json({
        success: true,
        message: 'Biometric template removed successfully',
        data: user.biometricTemplates
      });

    } catch (error) {
      console.error('Error removing biometric template:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to remove biometric template',
        error: error.message
      });
    }
  }

  // ============= ATTENDANCE MANAGEMENT =============

  // Mark attendance (check-in/check-out)
  async markAttendance(req, res) {
    try {
      const {
        userId,
        employeeId,
        method = 'biometric',
        deviceId,
        fingerUsed,
        location,
        confidence = 100,
        image,
        action = 'checkin' // 'checkin' or 'checkout'
      } = req.body;

      // Find biometric user
      const biometricUser = await BiometricUser.findOne({
        $or: [
          { userId },
          { employeeId },
          { _id: userId }
        ]
      });

      if (!biometricUser) {
        return res.status(404).json({
          success: false,
          message: 'Biometric user not found'
        });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Find or create today's attendance record
      let attendance = await Attendance.findOne({
        userId: biometricUser.userId || biometricUser._id,
        date: today
      });

      const now = new Date();
      const attendanceData = {
        time: now,
        method,
        deviceId,
        fingerUsed,
        location,
        confidence,
        image
      };

      if (action === 'checkin') {
        if (!attendance) {
          // Create new attendance record
          attendance = new Attendance({
            userId: biometricUser.userId || biometricUser._id,
            employeeId: biometricUser.employeeId,
            biometricUserId: biometricUser._id,
            date: today,
            checkIn: attendanceData,
            status: 'Present'
          });
        } else if (attendance.checkIn.time) {
          return res.status(400).json({
            success: false,
            message: 'Already checked in today'
          });
        } else {
          attendance.checkIn = attendanceData;
          attendance.status = 'Present';
        }
      } else if (action === 'checkout') {
        if (!attendance || !attendance.checkIn.time) {
          return res.status(400).json({
            success: false,
            message: 'No check-in record found for today'
          });
        }
        if (attendance.checkOut.time) {
          return res.status(400).json({
            success: false,
            message: 'Already checked out today'
          });
        }
        attendance.checkOut = attendanceData;
      }

      // Calculate hours and save
      attendance.calculateHours();
      const savedAttendance = await attendance.save();

      res.json({
        success: true,
        message: `${action === 'checkin' ? 'Check-in' : 'Check-out'} successful`,
        data: savedAttendance
      });

    } catch (error) {
      console.error('Error marking attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark attendance',
        error: error.message
      });
    }
  }

  // Get today's attendance
  async getTodayAttendance(req, res) {
    try {
      const { userId } = req.params;

      const attendance = await Attendance.getTodayAttendance(userId);

      res.json({
        success: true,
        data: attendance
      });

    } catch (error) {
      console.error('Error fetching today attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch today attendance',
        error: error.message
      });
    }
  }

  // Get attendance by date range
  async getAttendanceByDateRange(req, res) {
    try {
      const { userId } = req.params;
      const { startDate, endDate, page = 1, limit = 10 } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'Start date and end date are required'
        });
      }

      const attendance = await Attendance.find({
        userId,
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      })
      .populate('biometricUserId', 'name employeeId department')
      .populate('userId', 'name email')
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

      const total = await Attendance.countDocuments({
        userId,
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      });

      res.json({
        success: true,
        data: attendance,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching attendance by date range:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch attendance',
        error: error.message
      });
    }
  }

  // Get all attendance (Admin/Reception)
  async getAllAttendance(req, res) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        startDate, 
        endDate, 
        department, 
        status, 
        search 
      } = req.query;

      let query = {};

      if (startDate && endDate) {
        query.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      if (status) {
        query.status = status;
      }

      const attendance = await Attendance.find(query)
        .populate({
          path: 'biometricUserId',
          match: department ? { department } : {},
          select: 'name employeeId department designation'
        })
        .populate('userId', 'name email')
        .populate('approvedBy', 'name')
        .populate('editedBy', 'name')
        .sort({ date: -1, 'checkIn.time': -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      // Filter out records where biometricUserId didn't match
      const filteredAttendance = attendance.filter(record => record.biometricUserId);

      // Apply search filter after population
      let finalAttendance = filteredAttendance;
      if (search) {
        finalAttendance = filteredAttendance.filter(record => 
          record.biometricUserId?.name?.toLowerCase().includes(search.toLowerCase()) ||
          record.biometricUserId?.employeeId?.toLowerCase().includes(search.toLowerCase())
        );
      }

      const total = finalAttendance.length;

      res.json({
        success: true,
        data: finalAttendance,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching all attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch attendance',
        error: error.message
      });
    }
  }

  // Update attendance manually
  async updateAttendance(req, res) {
    try {
      const { attendanceId } = req.params;
      const updates = req.body;

      const attendance = await Attendance.findById(attendanceId);
      if (!attendance) {
        return res.status(404).json({
          success: false,
          message: 'Attendance record not found'
        });
      }

      // Mark as manually edited
      updates.manuallyEdited = true;
      updates.editedBy = req.user?._id;
      updates.editReason = updates.editReason || 'Manual correction';

      const updatedAttendance = await Attendance.findByIdAndUpdate(
        attendanceId,
        updates,
        { new: true, runValidators: true }
      ).populate('biometricUserId', 'name employeeId department');

      // Recalculate hours if time was changed
      if (updates.checkIn || updates.checkOut) {
        updatedAttendance.calculateHours();
        await updatedAttendance.save();
      }

      res.json({
        success: true,
        message: 'Attendance updated successfully',
        data: updatedAttendance
      });

    } catch (error) {
      console.error('Error updating attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update attendance',
        error: error.message
      });
    }
  }

  // ============= REPORTS AND ANALYTICS =============

  // Get attendance summary
  async getAttendanceSummary(req, res) {
    try {
      const { startDate, endDate, userId } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'Start date and end date are required'
        });
      }

      let matchQuery = {
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };

      if (userId) {
        matchQuery.userId = userId;
      }

      const summary = await Attendance.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalWorkingHours: { $sum: '$workingHours' },
            totalOvertime: { $sum: '$overtime.duration' }
          }
        }
      ]);

      const totalDays = await Attendance.countDocuments(matchQuery);
      
      res.json({
        success: true,
        data: {
          summary,
          totalDays,
          period: { startDate, endDate }
        }
      });

    } catch (error) {
      console.error('Error generating attendance summary:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate attendance summary',
        error: error.message
      });
    }
  }

  // Get department wise attendance
  async getDepartmentAttendance(req, res) {
    try {
      const { date = new Date().toISOString().split('T')[0] } = req.query;

      const attendanceData = await Attendance.aggregate([
        {
          $match: {
            date: {
              $gte: new Date(date + 'T00:00:00.000Z'),
              $lte: new Date(date + 'T23:59:59.999Z')
            }
          }
        },
        {
          $lookup: {
            from: 'biometricusers',
            localField: 'biometricUserId',
            foreignField: '_id',
            as: 'biometricUser'
          }
        },
        {
          $unwind: '$biometricUser'
        },
        {
          $group: {
            _id: {
              department: '$biometricUser.department',
              status: '$status'
            },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.department',
            attendance: {
              $push: {
                status: '$_id.status',
                count: '$count'
              }
            },
            total: { $sum: '$count' }
          }
        }
      ]);

      res.json({
        success: true,
        data: attendanceData
      });

    } catch (error) {
      console.error('Error fetching department attendance:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch department attendance',
        error: error.message
      });
    }
  }

}

module.exports = new BiometricController();