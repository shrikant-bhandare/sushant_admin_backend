const authService = require("../services/authService");

exports.register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    const { user, accessToken, refreshToken } = await authService.registerUser(
      username,
      email,
      password,
      role
    );
    res.cookie("refreshToken", refreshToken, { httpOnly: true });
    res.status(201).json({ user, accessToken });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, deviceToken } = req.body;
    const { user, accessToken, refreshToken } = await authService.loginUser(
      email,
      password,
      deviceToken
    );
    res.cookie("refreshToken", refreshToken, { httpOnly: true });
    res.status(200).json({ user, accessToken });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken)
      return res.status(403).json({ error: "Refresh token missing" });

    const newAccessToken = await authService.refreshAccessToken(refreshToken);
    res.json({ accessToken: newAccessToken });
  } catch (error) {
    res.status(403).json({ error: error.message });
  }
};
