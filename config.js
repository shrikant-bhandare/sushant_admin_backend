const dotenv = require("dotenv");
const path = require("path");

const envFile =
  process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env.development";

dotenv.config({ path: path.resolve(__dirname, envFile) });

module.exports = {
  env: process.env.NODE_ENV,
  port: process.env.PORT,
  mongoURI: process.env.MONGO_URI,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtAccessTokenTimeout: process.env.JWT_ACCESS_EXPIRATION,
  jwtRefreshTokenTimeout: process.env.JWT_REFRESH_EXPIRATION,
  serverBaseUrl: process.env.SERVER_BASE_URL,
};
