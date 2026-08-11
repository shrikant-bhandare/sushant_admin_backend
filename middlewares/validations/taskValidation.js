const { body, param, query } = require("express-validator");

const createTaskValidation = [
  body("ticketNumber")
    .notEmpty()
    .withMessage("Ticket number is required.")
    .isString()
    .withMessage("Ticket number must be a string."),
  
  body("taskName")
    .notEmpty()
    .withMessage("Task name is required.")
    .isLength({ min: 3, max: 100 })
    .withMessage("Task name must be between 3 and 100 characters."),
  
  body("taskDescription")
    .notEmpty()
    .withMessage("Task description is required.")
    .isLength({ min: 10, max: 500 })
    .withMessage("Task description must be between 10 and 500 characters."),
  
  body("technician")
    .notEmpty()
    .withMessage("Technician is required.")
    .isMongoId()
    .withMessage("Technician must be a valid MongoDB ObjectId."),
  
  body("priorityLevel")
    .notEmpty()
    .withMessage("Priority level is required.")
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority level must be one of: Low, Medium, High."),
  
  body("note")
    .optional()
    .isLength({ max: 300 })
    .withMessage("Note cannot exceed 300 characters."),
  
  body("status")
    .optional()
    .isIn(["Pending", "InProgress", "Completed"])
    .withMessage("Status must be one of: Pending, InProgress, Completed."),
  
  body("saleOrderId")
    .notEmpty()
    .withMessage("Sale Order ID is required.")
    .isMongoId()
    .withMessage("Sale Order ID must be a valid MongoDB ObjectId."),
  
  body("parts")
    .optional()
    .isArray()
    .withMessage("Parts must be an array."),
  
  body("parts.*.deviceType")
    .optional()
    .isMongoId()
    .withMessage("Device type must be a valid MongoDB ObjectId."),
  
  body("parts.*.deviceModel")
    .optional()
    .isMongoId()
    .withMessage("Device model must be a valid MongoDB ObjectId."),
  
  body("parts.*.partType")
    .optional()
    .isMongoId()
    .withMessage("Part type must be a valid MongoDB ObjectId."),
  
  body("parts.*.partId")
    .optional()
    .isMongoId()
    .withMessage("Part ID must be a valid MongoDB ObjectId."),
  
  body("parts.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer.")
];

const updateTaskValidation = [
  param("id")
    .notEmpty()
    .withMessage("Task ID is required.")
    .isMongoId()
    .withMessage("Task ID must be a valid MongoDB ObjectId."),
  
  body("taskName")
    .optional()
    .isLength({ min: 3, max: 100 })
    .withMessage("Task name must be between 3 and 100 characters."),
  
  body("taskDescription")
    .optional()
    .isLength({ min: 10, max: 500 })
    .withMessage("Task description must be between 10 and 500 characters."),
  
  body("technician")
    .optional()
    .isMongoId()
    .withMessage("Technician must be a valid MongoDB ObjectId."),
  
  body("priorityLevel")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority level must be one of: Low, Medium, High."),
  
  body("status")
    .optional()
    .isIn(["Pending", "InProgress", "Completed"])
    .withMessage("Status must be one of: Pending, InProgress, Completed."),
  
  body("note")
    .optional()
    .isLength({ max: 300 })
    .withMessage("Note cannot exceed 300 characters."),
  
  body("parts")
    .optional()
    .isArray()
    .withMessage("Parts must be an array."),
  
  body("parts.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer."),
  
  body("parts.*.orderStatus")
    .optional()
    .isIn(["Pending", "Ordered", "Available", "Out of Stock"])
    .withMessage("Order status must be one of: Pending, Ordered, Available, Out of Stock.")
];

const getTaskByIdValidation = [
  param("id")
    .notEmpty()
    .withMessage("Task ID is required.")
    .isMongoId()
    .withMessage("Task ID must be a valid MongoDB ObjectId.")
];

const deleteTaskValidation = [
  param("id")
    .notEmpty()
    .withMessage("Task ID is required.")
    .isMongoId()
    .withMessage("Task ID must be a valid MongoDB ObjectId.")
];

const getTasksByTicketNumberValidation = [
  query("ticketNumber")
    .notEmpty()
    .withMessage("Ticket number is required.")
    .isString()
    .withMessage("Ticket number must be a string.")
];

const getFilteredTasksValidation = [
  query("status")
    .optional()
    .isIn(["Pending", "InProgress", "Completed"])
    .withMessage("Status must be one of: Pending, InProgress, Completed."),
  
  query("priorityLevel")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority level must be one of: Low, Medium, High."),
  
  query("technician")
    .optional()
    .isMongoId()
    .withMessage("Technician must be a valid MongoDB ObjectId.")
];

module.exports = {
  createTaskValidation,
  updateTaskValidation,
  getTaskByIdValidation,
  deleteTaskValidation,
  getTasksByTicketNumberValidation,
  getFilteredTasksValidation
};
