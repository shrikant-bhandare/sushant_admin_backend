const { body, query, param } = require("express-validator");

const addCustomerValidation = [
  body("phoneNumber")
    .notEmpty()
    .withMessage("Phone number is required.")
    .isMobilePhone()
    .withMessage("Invalid phone number."),
  body("alternativePhoneNumber")
    .notEmpty()
    .withMessage("Alternative phone number is required.")
    .isMobilePhone()
    .withMessage("Invalid alternative phone number."),
  body("userId").notEmpty().withMessage("User ID is required.")
];

const createOrUpdateCustomerValidation = [
  body("name")
    .notEmpty()
    .withMessage("Name is required."),
  body("phoneNumber")
    .notEmpty()
    .withMessage("Phone number is required.")
    .isLength({ min: 10 })
    .withMessage("Phone number must be at least 10 digits."),
  body("email")
    .optional()
    .isEmail()
    .withMessage("Invalid email address."),
  body("alternativePhoneNumber")
    .optional()
    .isLength({ min: 10 })
    .withMessage("Alternative phone number must be at least 10 digits."),
];

const getCustomerValidation = [
  query("mobileNumber")
    .notEmpty()
    .withMessage("Mobile number is required.")
    .isMobilePhone()
    .withMessage("Invalid mobile number."),
];

const updateCustomerValidation = [
  param("id").notEmpty().withMessage("Customer ID is required."),
  body("name").optional().notEmpty().withMessage("Name cannot be empty."),
  body("phoneNumber")
    .optional()
    .isLength({ min: 10 })
    .withMessage("Phone number must be at least 10 digits."),
  body("alternativePhoneNumber")
    .optional()
    .isLength({ min: 10 })
    .withMessage("Alternative phone number must be at least 10 digits."),
  body("email")
    .optional()
    .isEmail()
    .withMessage("Invalid email address."),
];

const deleteCustomerValidation = [
  param("id").notEmpty().withMessage("Customer ID is required."),
];

module.exports = {
  addCustomerValidation,
  createOrUpdateCustomerValidation,
  getCustomerValidation,
  updateCustomerValidation,
  deleteCustomerValidation,
};