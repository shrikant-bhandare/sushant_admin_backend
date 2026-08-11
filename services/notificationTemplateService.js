const NotificationTemplates = require('../models/notificationTemplates');
const mongoose = require('mongoose');

class NotificationTemplateService {
  
  /**
   * Create a new notification template
   * @param {Object} templateData - Template data
   * @returns {Promise<Object>} Created template
   */
  async createTemplate(templateData) {
    try {
      const template = new NotificationTemplates(templateData);
      const savedTemplate = await template.save();
      return {
        success: true,
        data: savedTemplate,
        message: 'Template created successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to create template',
        error: error
      };
    }
  }

  /**
   * Get all notification templates with optional filters
   * @param {Object} filters - Optional filters
   * @param {Object} options - Pagination and sorting options
   * @returns {Promise<Object>} Templates list
   */
  async getAllTemplates(filters = {}, options = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const query = {};
      
      // Apply filters
      if (filters.status) {
        query.status = filters.status;
      }
      if (filters.code) {
        query.code = { $regex: filters.code, $options: 'i' };
      }
      if (filters.title) {
        query.title = { $regex: filters.title, $options: 'i' };
      }

      const templates = await NotificationTemplates
        .find(query)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean();

      const total = await NotificationTemplates.countDocuments(query);

      return {
        success: true,
        data: {
          templates,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        },
        message: 'Templates retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve templates',
        error: error
      };
    }
  }

  /**
   * Get a single notification template by ID
   * @param {String} templateId - Template ID
   * @returns {Promise<Object>} Template
   */
  async getTemplateById(templateId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        return {
          success: false,
          message: 'Invalid template ID'
        };
      }

      const template = await NotificationTemplates.findById(templateId).lean();
      
      if (!template) {
        return {
          success: false,
          message: 'Template not found'
        };
      }

      return {
        success: true,
        data: template,
        message: 'Template retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve template',
        error: error
      };
    }
  }

  /**
   * Get a template by code
   * @param {String} code - Template code
   * @returns {Promise<Object>} Template
   */
  async getTemplateByCode(code) {
    try {
      const template = await NotificationTemplates.findOne({ code }).lean();
      
      if (!template) {
        return {
          success: false,
          message: 'Template not found'
        };
      }

      return {
        success: true,
        data: template,
        message: 'Template retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve template',
        error: error
      };
    }
  }

  /**
   * Update a notification template
   * @param {String} templateId - Template ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated template
   */
  async updateTemplate(templateId, updateData) {
    try {
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        return {
          success: false,
          message: 'Invalid template ID'
        };
      }

      const updatedTemplate = await NotificationTemplates.findByIdAndUpdate(
        templateId,
        updateData,
        { new: true, runValidators: true }
      ).lean();

      if (!updatedTemplate) {
        return {
          success: false,
          message: 'Template not found'
        };
      }

      return {
        success: true,
        data: updatedTemplate,
        message: 'Template updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to update template',
        error: error
      };
    }
  }

  /**
   * Delete a notification template
   * @param {String} templateId - Template ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteTemplate(templateId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        return {
          success: false,
          message: 'Invalid template ID'
        };
      }

      const deletedTemplate = await NotificationTemplates.findByIdAndDelete(templateId);

      if (!deletedTemplate) {
        return {
          success: false,
          message: 'Template not found'
        };
      }

      return {
        success: true,
        data: deletedTemplate,
        message: 'Template deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to delete template',
        error: error
      };
    }
  }

  /**
   * Bulk delete templates
   * @param {Array} templateIds - Array of template IDs
   * @returns {Promise<Object>} Deletion result
   */
  async bulkDeleteTemplates(templateIds) {
    try {
      const validIds = templateIds.filter(id => mongoose.Types.ObjectId.isValid(id));
      
      if (validIds.length === 0) {
        return {
          success: false,
          message: 'No valid template IDs provided'
        };
      }

      const result = await NotificationTemplates.deleteMany({
        _id: { $in: validIds }
      });

      return {
        success: true,
        data: {
          deletedCount: result.deletedCount,
          requested: templateIds.length,
          validIds: validIds.length
        },
        message: `${result.deletedCount} templates deleted successfully`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to delete templates',
        error: error
      };
    }
  }

  /**
   * Toggle template status (active/inactive)
   * @param {String} templateId - Template ID
   * @returns {Promise<Object>} Updated template
   */
  async toggleTemplateStatus(templateId) {
    try {
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        return {
          success: false,
          message: 'Invalid template ID'
        };
      }

      const template = await NotificationTemplates.findById(templateId);
      
      if (!template) {
        return {
          success: false,
          message: 'Template not found'
        };
      }

      template.status = template.status === 'active' ? 'inactive' : 'active';
      const updatedTemplate = await template.save();

      return {
        success: true,
        data: updatedTemplate,
        message: `Template status changed to ${updatedTemplate.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to toggle template status',
        error: error
      };
    }
  }

  /**
   * Get active templates only
   * @returns {Promise<Object>} Active templates
   */
  async getActiveTemplates() {
    try {
      const templates = await NotificationTemplates
        .find({ status: 'active' })
        .sort({ createdAt: -1 })
        .lean();

      return {
        success: true,
        data: templates,
        message: 'Active templates retrieved successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to retrieve active templates',
        error: error
      };
    }
  }
}

module.exports = new NotificationTemplateService();