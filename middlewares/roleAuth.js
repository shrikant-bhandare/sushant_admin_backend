// Role-based access control middleware
const roleAuth = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }

      const userRole = req.user.role;
      
      // If no roles specified, allow all authenticated users
      if (allowedRoles.length === 0) {
        return next();
      }
      
      // Check if user role is allowed
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ 
          success: false, 
          message: `Access denied. Required roles: ${allowedRoles.join(', ')}. Your role: ${userRole}` 
        });
      }

      next();
    } catch (err) {
      console.error("Role authorization error:", err);
      return res.status(500).json({ 
        success: false, 
        message: "Authorization error" 
      });
    }
  };
};

module.exports = roleAuth;