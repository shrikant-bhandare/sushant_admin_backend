const mongoose = require("mongoose");
const userModel = require("../models/users");
const NotificationService = require("../services/NotificationService");


// Add or update device token for a user
exports.addOrUpdateDeviceToken = async (req, res) => {
  try {
    const userId = req.params.id;
    const { deviceToken } = req.body;
    
    console.log('Device token request:', { userId, deviceToken });
    
    if (!deviceToken) {
      return res.status(400).json({ 
        statusCode: 400, 
        status: 'Error', 
        message: 'Device token is required.' 
      });
    }

    // Validate if userId is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ 
        statusCode: 400, 
        status: 'Error', 
        message: 'Invalid user ID format.' 
      });
    }
    
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        statusCode: 404, 
        status: 'Error', 
        message: 'User not found.' 
      });
    }
    const existingToken = user.deviceTokens.deviceToken;
    if (existingToken) {
      existingToken.deviceTokenDate = new Date();
    } else {
      user.deviceTokens = { deviceToken, deviceTokenDate: new Date() };
    }
    
    await user.save();

    // Send welcome notification
    try {
      const notificationService = new NotificationService();
      const sampleTitle = "Successful Login";
      const sampleBody = "Welcome to Sushant Computerized Mobile Repaire Center!";
      const response = await notificationService.sendNotification(deviceToken, sampleTitle, sampleBody);
      console.log("Welcome notification sent successfully:", response);
    } catch (notificationError) {
      console.error("Failed to send welcome notification:", notificationError);
      // Don't fail the request if notification fails
    }

    return res.status(200).json({ 
      statusCode: 200, 
      status: 'Success', 
      message: 'Device token added/updated successfully.',
      data: { userId, tokenCount: user.deviceTokens.length }
    });
    
  } catch (error) {
    console.error('Device token update error:', error);
    return res.status(500).json({ 
      statusCode: 500, 
      status: 'Error', 
      message: 'Internal server error: ' + error.message 
    });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const { role } = req.query; // Extract role from query parameters
    const filter = role ? { role } : {}; // Apply filter if role is provided
    const users = await userModel.find(filter);
    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Users retrieved successfully.",
      data: users
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "User not found.",
        data: null
      });
    }
    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "User retrieved successfully.",
      data: user
    });
  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "All fields are required: name, email, password, and role.",
        data: null
      });
    }

    // Validate role
    const validRoles = ["customer", "admin", "manager", "technician", "receptionist", "diagnostic-technician", "inventory-manager", "sales-manager"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Invalid role provided.",
        data: null
      });
    }

    // Check if user with email already exists
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "User with this email already exists.",
        data: null
      });
    }

    // Create new user
    const newUser = new userModel({
      name,
      email,
      password, // Will be hashed by the pre-save middleware
      role
    });

    // Save user to database
    const savedUser = await newUser.save();

    // Remove password from response
    const userResponse = savedUser.toObject();
    delete userResponse.password;

    res.status(201).json({
      statusCode: 201,
      status: 'Success',
      message: "User created successfully.",
      data: userResponse
    });

  } catch (error) {
    // Handle duplicate email error (in case of race condition)
    if (error.code === 11000) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Email already exists.",
        data: { error: error.message }
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Validation failed.",
        data: { error: error.message }
      });
    }

    // Handle other errors
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong while creating user.",
      data: { error: error.message }
    });
  }
};

// Update user by ID
exports.updateUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const updateData = req.body;

    // Remove password from update data if it exists (handle separately for security)
    if (updateData.password) {
      delete updateData.password;
    }

    // Check if user exists
    const existingUser = await userModel.findById(userId);
    if (!existingUser) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "User not found.",
        data: null
      });
    }

    // Update user with new data
    const updatedUser = await userModel.findByIdAndUpdate(
      userId,
      updateData,
      {
        new: true, // Return updated document
        runValidators: true // Run schema validators
      }
    );

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "User updated successfully.",
      data: updatedUser
    });

  } catch (error) {
    // Handle duplicate email error
    if (error.code === 11000) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Email already exists.",
        data: { error: error.message }
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Validation failed.",
        data: { error: error.message }
      });
    }

    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

// Delete user by ID
exports.deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists and delete
    const deletedUser = await userModel.findByIdAndDelete(userId);

    if (!deletedUser) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "User not found.",
        data: null
      });
    }

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "User deleted successfully.",
      data: deletedUser
    });

  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

// Update user password separately (for security)
exports.updateUserPassword = async (req, res) => {
  try {
    const userId = req.params.id;
    const { currentPassword, newPassword } = req.body;

    // Validate required fields
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Current password and new password are required.",
        data: null
      });
    }

    // Find user
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        statusCode: 404,
        status: 'Error',
        message: "User not found.",
        data: null
      });
    }



    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        statusCode: 400,
        status: 'Error',
        message: "Current password is incorrect.",
        data: null
      });
    }

    // Update password
    user.password = newPassword;
    await user.save(); // This will trigger the pre-save hook to hash the password

    res.status(200).json({
      statusCode: 200,
      status: 'Success',
      message: "Password updated successfully.",
      data: null
    });

  } catch (error) {
    res.status(500).json({
      statusCode: 500,
      status: 'Error',
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};
