const jwt = require("jsonwebtoken");
const config = require("../config");

exports.verifyAccessToken =
  (roles = []) =>
  (req, res, next) => {
    const token = req.header("Authorization");
    if (!token) return res.status(401).json({ error: "Access token required" });

    try {
      console.log("Authorization Token:========>", token);
      const decoded = jwt.verify(
        token.replace("Bearer ", ""),
        config.jwtAccessSecret
      );
      req.user = decoded;
      console.log("user------->",req.user);
      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(403).json({ error: "Permission denied" });
      }
      next();
    } catch (err) {
      console.error("Token verification error:", err);
      return res.status(401).json({ error: "Invalid or expired access token" });
    }
  };

exports.verifyRefreshToken = (req, res, next) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
  if (!refreshToken)
    return res.status(401).json({ error: "Refresh token required" });

  try {
    const decoded = jwt.verify(refreshToken, config.jwtRefreshSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired refresh token" });
  }
};
