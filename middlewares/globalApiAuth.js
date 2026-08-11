const jwt = require("jsonwebtoken");
const config = require("../config");

/**
 * Global API Authentication Middleware
 * 
 * Applied at the app level to protect all /api/* routes.
 * Public routes (login, register, etc.) are explicitly exempted.
 */

// Routes that should NOT require authentication
const publicRoutes = [
  // Auth routes
  { method: "POST", path: "/api/auth/login" },
  { method: "POST", path: "/api/auth/register" },
  { method: "POST", path: "/api/auth/refresh-token" },

  // Invoice public view (customer-facing pages via short URL)
  { method: "GET", pattern: /^\/api\/invoices\/view\/.+/ },

  // Invoice PDF streaming (binary served to browser)
  { method: "GET", pattern: /^\/api\/invoices\/pdf\/.+/ },

  // Short URL redirect
  { method: "GET", pattern: /^\/s\/.+/ },
];

function isPublicRoute(method, path) {
  return publicRoutes.some((route) => {
    // Match method
    if (route.method !== "ANY" && route.method !== method) return false;

    // Match by exact path
    if (route.path && route.path === path) return true;

    // Match by regex pattern
    if (route.pattern && route.pattern.test(path)) return true;

    return false;
  });
}

const globalApiAuth = (req, res, next) => {
  // Skip non-API routes (static files, short URLs handled separately, etc.)
  if (!req.path.startsWith("/api/")) {
    return next();
  }

  // Skip public routes
  if (isPublicRoute(req.method, req.path)) {
    return next();
  }

  // Extract token
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access token is required. Please login first.",
    });
  }

  const token = authHeader.replace("Bearer ", "");

  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Access token has expired. Please refresh your token.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid access token.",
    });
  }
};

module.exports = globalApiAuth;
