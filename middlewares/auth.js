const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/users");

// Authentication middleware
const auth = async (req, res, next) => {
  try {
    const token = req.header("Authorization");
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: "Access token required" 
      });
    }

    // Extract token from "Bearer <token>"
    const cleanToken = token.replace("Bearer ", "");
    
    const decoded = jwt.verify(cleanToken, config.jwtAccessSecret);
    
    // Get user details
    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error("Authentication error:", err);
    return res.status(401).json({ 
      success: false, 
      message: "Invalid or expired access token" 
    });
  }
};

module.exports = auth;