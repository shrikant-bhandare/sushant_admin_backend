const express = require("express");
const router = express.Router();
const notificationTemplateController = require("../controllers/notificationTemplateController");
const { body } = require('express-validator');

// Validation middleware for template creation/update
const templateValidation = [
  body('title').notEmpty().withMessage('Title is required'),
  body('code').notEmpty().withMessage('Code is required'),
  body('body').notEmpty().withMessage('Body is required'),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Status must be active or inactive')
];

// Get all notification templates
router.get("/", notificationTemplateController.getAllTemplates);

// Get active templates only
router.get("/active", notificationTemplateController.getActiveTemplates);

// Get template by code
router.get("/code/:code", notificationTemplateController.getTemplateByCode);

// Get template by ID
router.get("/:id", notificationTemplateController.getTemplateById);

// Create new template
router.post("/", templateValidation, notificationTemplateController.createTemplate);

// Update template
router.put("/:id", templateValidation, notificationTemplateController.updateTemplate);

// Toggle template status
router.patch("/:id/toggle-status", notificationTemplateController.toggleTemplateStatus);

// Delete template
router.delete("/:id", notificationTemplateController.deleteTemplate);

// Bulk delete templates
router.delete("/bulk", notificationTemplateController.bulkDeleteTemplates);

module.exports = router;
