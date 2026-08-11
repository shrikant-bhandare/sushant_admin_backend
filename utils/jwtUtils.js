const jwt = require("jsonwebtoken");
const {
  jwtAccessSecret,
  jwtRefreshSecret,
  jwtAccessTokenTimeout,
  jwtRefreshTokenTimeout,
} = require("../config");

exports.generateAccessToken = (user) => {
  return jwt.sign(
    {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    jwtAccessSecret,
    {
      expiresIn: jwtAccessTokenTimeout,
    }
  );
};

exports.generateRefreshToken = (user) => {
  return jwt.sign(
    {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    jwtRefreshSecret,
    {
      expiresIn: jwtRefreshTokenTimeout,
    }
  );
};
