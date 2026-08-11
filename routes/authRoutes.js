const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const {
  validateRegisterInputs,
  validateLoginInputs,
} = require("../middlewares/validations/authValidation");
const validationHandler = require("../middlewares/validations/validationHandler");
const { verifyRefreshToken } = require("../middlewares/verifyToken");

router.post(
  "/register",
  validateRegisterInputs,
  validationHandler,
  authController.register
);
router.post(
  "/login",
  validateLoginInputs,
  validationHandler,
  authController.login
);
router.post(
  "/refresh-token",
  validationHandler,
  verifyRefreshToken,
  authController.refreshToken
);

module.exports = router;
