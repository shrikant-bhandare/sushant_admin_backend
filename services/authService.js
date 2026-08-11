const User = require("../models/users");
const {
  generateAccessToken,
  generateRefreshToken,
} = require("../utils/jwtUtils");

exports.registerUser = async (name, email, password, role) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new Error("User already exists");

  const user = new User({ name, email, password, role });
  await user.save();

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return { user, accessToken, refreshToken };
};

exports.loginUser = async (email, password, deviceToken) => {
  const user = await User.findOne({ email });
  if (!user || !(await user.comparePassword(password))) {
    throw new Error("Invalid credentials");
  }

  // Handle device token storage if provided
  if (deviceToken) {
    // Check if device token already exists
    const existingTokenIndex = user.deviceTokens.deviceToken === deviceToken ? 0 : -1;

    if (existingTokenIndex !== -1) {
      // Update existing token's date
      user.deviceTokens.deviceTokenDate = new Date();
    } else {
      // Add new device token at index 0 (most recent)
      user.deviceTokens={
        deviceToken: deviceToken,
        deviceTokenDate: new Date(),
      };
    }

    await user.save();
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return { user, accessToken, refreshToken };
};

exports.refreshAccessToken = async (refreshToken) => {
  const tokenDoc = await Token.findOne({ refreshToken });
  if (!tokenDoc) throw new Error("Invalid refresh token");

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id);
  if (!user) throw new Error("User not found");

  const newAccessToken = generateAccessToken(user);
  return newAccessToken;
};
