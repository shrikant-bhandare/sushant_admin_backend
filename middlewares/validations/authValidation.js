const { body } = require("express-validator");

exports.validateRegisterInputs = [
  body("username").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("role")
    .isIn(["admin", "customer", "technician", "manager", "receptionist", "diagnostic-technician", "inventory-manager"])
    .withMessage("Invalid role"),
];

exports.validateLoginInputs = [
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];
