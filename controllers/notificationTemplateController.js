const notificationTemplateService = require('../services/notificationTemplateService');
const { validationResult } = require('express-validator');

/**
 * Create a new notification template
 * POST /api/notification-templates
 */
exports.createTemplate = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { errors: errors.array() }
      });
    }

    const result = await notificationTemplateService.createTemplate(req.body);
    
    if (result.success) {
      return res.status(201).json({
        statusCode: 201,
        status: "Template created successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get all notification templates
 * GET /api/notification-templates
 */
exports.getAllTemplates = async (req, res) => {
  try {
    const { page, limit, sortBy, sortOrder, status, code, title } = req.query;
    
    const filters = {};
    if (status) filters.status = status;
    if (code) filters.code = code;
    if (title) filters.title = title;

    const options = {
      page: page || 1,
      limit: limit || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc'
    };

    const result = await notificationTemplateService.getAllTemplates(filters, options);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Templates retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get a single notification template by ID
 * GET /api/notification-templates/:id
 */
exports.getTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationTemplateService.getTemplateById(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Template retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get a notification template by code
 * GET /api/notification-templates/code/:code
 */
exports.getTemplateByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const result = await notificationTemplateService.getTemplateByCode(code);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Template retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Update a notification template
 * PUT /api/notification-templates/:id
 */
exports.updateTemplate = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        statusCode: 400,
        status: "Validation failed",
        data: { errors: errors.array() }
      });
    }

    const { id } = req.params;
    const result = await notificationTemplateService.updateTemplate(id, req.body);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Template updated successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Delete a notification template
 * DELETE /api/notification-templates/:id
 */
exports.deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationTemplateService.deleteTemplate(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Template deleted successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Bulk delete notification templates
 * DELETE /api/notification-templates/bulk
 */
exports.bulkDeleteTemplates = async (req, res) => {
  try {
    const { templateIds } = req.body;
    
    if (!templateIds || !Array.isArray(templateIds) || templateIds.length === 0) {
      return res.status(400).json({
        statusCode: 400,
        status: "Template IDs array is required",
        data: {}
      });
    }

    const result = await notificationTemplateService.bulkDeleteTemplates(templateIds);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Templates deleted successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Toggle template status (active/inactive)
 * PATCH /api/notification-templates/:id/toggle-status
 */
exports.toggleTemplateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await notificationTemplateService.toggleTemplateStatus(id);
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Template status updated successfully",
        data: result.data
      });
    } else {
      return res.status(404).json({
        statusCode: 404,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};

/**
 * Get active templates only
 * GET /api/notification-templates/active
 */
exports.getActiveTemplates = async (req, res) => {
  try {
    const result = await notificationTemplateService.getActiveTemplates();
    
    if (result.success) {
      return res.status(200).json({
        statusCode: 200,
        status: "Active templates retrieved successfully",
        data: result.data
      });
    } else {
      return res.status(400).json({
        statusCode: 400,
        status: result.message,
        data: {}
      });
    }
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      status: "Error",
      message: "Something went wrong.",
      data: { error: error.message }
    });
  }
};