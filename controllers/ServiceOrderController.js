/**
 * ServiceOrderController.js
 * Backend controller for handling service order operations
 * Matches frontend ServiceOrder.jsx functionality
 */

const ServiceOrderComponent = require('../components/ServiceOrderComponent');
const SaleOrder = require('../models/SaleOrder');
const DiagnosticReport = require('../models/DiagnosticReport');
const ServiceOrderPDFService = require('../services/ServiceOrderPDFService');
const CustomerNotificationService = require('../services/whatsapp/CustomerNotificationService');

class ServiceOrderController {
  
  /**
   * Get a single service order by ID
   */
  static async getServiceOrder(req, res) {
    try {
      const { orderId } = req.params;
      
      // Fetch the sale order
      const order = await SaleOrder.findById(orderId);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Service order not found'
        });
      }

      // Fetch diagnostic report if exists
      let diagnosticsData = null;
      if (order.diagnosticReportId) {
        try {
          diagnosticsData = await DiagnosticReport.findById(order.diagnosticReportId);
        } catch (diagError) {
          console.error('Error fetching diagnostic report:', diagError);
          // Continue without diagnostics if fetch fails
        }
      }

      // Generate complete service order structure
      const serviceOrder = ServiceOrderComponent.generateCompleteServiceOrder(order, diagnosticsData);
      
      // Validate the order data
      const validation = ServiceOrderComponent.validateOrderData(order);
      
      res.status(200).json({
        success: true,
        data: serviceOrder,
        validation: validation,
        message: 'Service order retrieved successfully'
      });

    } catch (error) {
      console.error('Error fetching service order:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching service order',
        error: error.message
      });
    }
  }

  /**
   * Get service orders with pagination and filtering
   */
  static async getServiceOrders(req, res) {
    try {
      const {
        page = 1,
        pageSize = 10,
        status,
        dateFrom,
        dateTo,
        customerName,
        ticketNumber,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      // Build query
      let query = {};
      
      if (status) {
        query.status = status;
      }
      
      if (dateFrom || dateTo) {
        query.createdAt = {};
        if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
        if (dateTo) query.createdAt.$lte = new Date(dateTo);
      }
      
      if (customerName) {
        query.customerName = { $regex: customerName, $options: 'i' };
      }
      
      if (ticketNumber) {
        query.ticketNumber = { $regex: ticketNumber, $options: 'i' };
      }

      // Get total count
      const totalRecords = await SaleOrder.countDocuments(query);
      
      // Calculate pagination
      const pageNum = parseInt(page);
      const size = parseInt(pageSize);
      const skip = (pageNum - 1) * size;
      const totalPages = Math.ceil(totalRecords / size);

      // Build sort object
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Fetch orders
      const orders = await SaleOrder.find(query)
        .sort(sort)
        .skip(skip)
        .limit(size)
        .lean();

      // Generate service order table structure
      const serviceOrderTable = ServiceOrderComponent.generateServiceOrderTable(orders, {
        currentPage: pageNum,
        pageSize: size,
        totalPages: totalPages,
        totalRecords: totalRecords
      });

      res.status(200).json({
        success: true,
        data: serviceOrderTable,
        message: 'Service orders retrieved successfully'
      });

    } catch (error) {
      console.error('Error fetching service orders:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching service orders',
        error: error.message
      });
    }
  }

  /**
   * Generate PDF for service order
   */
  static async generateServiceOrderPDF(req, res) {
    try {
      const { orderId } = req.params;
      const { download = false } = req.query;

      // Fetch the sale order
      const order = await SaleOrder.findById(orderId);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Service order not found'
        });
      }

      // Fetch diagnostic report if exists
      let diagnosticsData = null;
      if (order.diagnosticReportId) {
        try {
          diagnosticsData = await DiagnosticReport.findById(order.diagnosticReportId);
        } catch (diagError) {
          console.error('Error fetching diagnostic report:', diagError);
        }
      }

      // Generate PDF using ServiceOrderPDFService
      const pdfPath = await ServiceOrderPDFService.generateServiceOrderPDF(order, diagnosticsData);

      if (download === 'true') {
        // Return file for download
        res.download(pdfPath, `service-order-${order.ticketNumber}.pdf`, (err) => {
          if (err) {
            console.error('Error downloading PDF:', err);
            res.status(500).json({
              success: false,
              message: 'Error downloading PDF'
            });
          }
        });
      } else {
        // Return PDF info
        res.status(200).json({
          success: true,
          data: {
            pdfPath: pdfPath,
            filename: `service-order-${order.ticketNumber}.pdf`,
            orderId: order._id,
            ticketNumber: order.ticketNumber
          },
          message: 'Service order PDF generated successfully'
        });
      }

    } catch (error) {
      console.error('Error generating service order PDF:', error);
      res.status(500).json({
        success: false,
        message: 'Error generating service order PDF',
        error: error.message
      });
    }
  }

  /**
   * Send service order via WhatsApp
   */
  static async sendServiceOrderWhatsApp(req, res) {
    try {
      const { orderId } = req.params;
      const { generatePDF = true, customMessage } = req.body;

      // Fetch the sale order
      const order = await SaleOrder.findById(orderId);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Service order not found'
        });
      }

      // Check if customer has phone number
      if (!order.phone && !order.customerPhone) {
        return res.status(400).json({
          success: false,
          message: 'Customer phone number not found'
        });
      }

      let pdfPath = null;
      
      if (generatePDF) {
        // Fetch diagnostic report if exists
        let diagnosticsData = null;
        if (order.diagnosticReportId) {
          try {
            diagnosticsData = await DiagnosticReport.findById(order.diagnosticReportId);
          } catch (diagError) {
            console.error('Error fetching diagnostic report:', diagError);
          }
        }

        // Generate PDF
        pdfPath = await ServiceOrderPDFService.generateServiceOrderPDF(order, diagnosticsData);
      }

      // Prepare message
      const defaultMessage = customMessage || `Hello ${ServiceOrderComponent.formatName(order.customerName)},

Your service order is ready. Please find the details ${pdfPath ? 'attached' : 'below'}.

Service Order #: ${order.ticketNumber}
Date: ${new Date(order.createdAt).toLocaleDateString()}
Device: ${order.deviceModel || order.model?.name || 'N/A'}

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;

      // Send WhatsApp notification
      const phoneNumber = order.phone || order.customerPhone;
      
      // Prepare data for CustomerNotificationService
      const diagnosisData = {
        customerName: ServiceOrderComponent.formatName(order.customerName),
        customerPhone: phoneNumber,
        orderId: order.ticketNumber || order.orderNumber,
        deviceModel: order.deviceModel || order.model?.name || 'N/A',
        issuesFound: order.items?.map(item => item.issue || item.description).join(', ') || 'Various issues',
        repairCost: ServiceOrderUtils.formatCurrency(ServiceOrderUtils.calculateOrderTotals(order).grandTotal),
        timeRequired: '2-3 business days',
        supportPhone: '9579682717',
        serviceOrderPdfPath: pdfPath
      };

      const result = await CustomerNotificationService.sendDiagnosisCompletedMessage(diagnosisData);

      if (result.success) {
        res.status(200).json({
          success: true,
          data: {
            messageId: result.messageId,
            phoneNumber: phoneNumber,
            pdfPath: pdfPath,
            orderId: order._id
          },
          message: 'Service order sent via WhatsApp successfully'
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to send service order via WhatsApp',
          error: result.error
        });
      }

    } catch (error) {
      console.error('Error sending service order via WhatsApp:', error);
      res.status(500).json({
        success: false,
        message: 'Error sending service order via WhatsApp',
        error: error.message
      });
    }
  }

  /**
   * Update service order status
   */
  static async updateServiceOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { status, notifyCustomer = false } = req.body;

      // Validate status
      const validStatuses = ['pending', 'processing', 'in-progress', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Valid statuses are: ' + validStatuses.join(', ')
        });
      }

      // Update the order
      const updatedOrder = await SaleOrder.findByIdAndUpdate(
        orderId,
        { status: status },
        { new: true }
      );

      if (!updatedOrder) {
        return res.status(404).json({
          success: false,
          message: 'Service order not found'
        });
      }

      // Send notification if requested
      if (notifyCustomer && (updatedOrder.phone || updatedOrder.customerPhone)) {
        try {
          const statusMessage = `Hello ${ServiceOrderComponent.formatName(updatedOrder.customerName)},

Your service order status has been updated.

Service Order #: ${updatedOrder.ticketNumber}
New Status: ${status.toUpperCase()}
Date: ${new Date().toLocaleDateString()}

Thank you for choosing our services!

Best regards,
Sushant Computerized Mobile Repaire Center Team`;

          const phoneNumber = updatedOrder.phone || updatedOrder.customerPhone;
          
          // Prepare data for status update
          const statusUpdateData = {
            customerName: ServiceOrderComponent.formatName(updatedOrder.customerName),
            customerPhone: phoneNumber,
            orderId: updatedOrder.ticketNumber || updatedOrder.orderNumber,
            deviceModel: updatedOrder.deviceModel || updatedOrder.model?.name || 'N/A',
            status: status.toUpperCase(),
            progress: this.getStatusProgress(status),
            updateMessage: `Your service order status has been updated to ${status.toUpperCase()}`,
            nextSteps: this.getNextSteps(status),
            supportPhone: '9579682717'
          };

          await CustomerNotificationService.sendStatusUpdate(statusUpdateData);
        } catch (notificationError) {
          console.error('Error sending status update notification:', notificationError);
          // Continue with success response even if notification fails
        }
      }

      // Generate updated service order structure
      const serviceOrder = ServiceOrderComponent.generateCompleteServiceOrder(updatedOrder);

      res.status(200).json({
        success: true,
        data: serviceOrder,
        message: 'Service order status updated successfully'
      });

    } catch (error) {
      console.error('Error updating service order status:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating service order status',
        error: error.message
      });
    }
  }

  /**
   * Get service order statistics
   */
  static async getServiceOrderStats(req, res) {
    try {
      const { dateFrom, dateTo } = req.query;

      // Build date query
      let dateQuery = {};
      if (dateFrom || dateTo) {
        dateQuery.createdAt = {};
        if (dateFrom) dateQuery.createdAt.$gte = new Date(dateFrom);
        if (dateTo) dateQuery.createdAt.$lte = new Date(dateTo);
      }

      // Get status counts
      const statusStats = await SaleOrder.aggregate([
        { $match: dateQuery },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$total' }
          }
        }
      ]);

      // Get total orders and revenue
      const totalStats = await SaleOrder.aggregate([
        { $match: dateQuery },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$total' },
            averageOrderValue: { $avg: '$total' }
          }
        }
      ]);

      // Format response
      const stats = {
        statusBreakdown: statusStats.reduce((acc, stat) => {
          acc[stat._id || 'pending'] = {
            count: stat.count,
            totalAmount: stat.totalAmount || 0
          };
          return acc;
        }, {}),
        overall: totalStats[0] || {
          totalOrders: 0,
          totalRevenue: 0,
          averageOrderValue: 0
        }
      };

      res.status(200).json({
        success: true,
        data: stats,
        message: 'Service order statistics retrieved successfully'
      });

    } catch (error) {
      console.error('Error fetching service order statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching service order statistics',
        error: error.message
      });
    }
  }

  /**
   * Search service orders
   */
  static async searchServiceOrders(req, res) {
    try {
      const { q, page = 1, pageSize = 10 } = req.query;

      if (!q) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      // Build search query
      const searchQuery = {
        $or: [
          { ticketNumber: { $regex: q, $options: 'i' } },
          { customerName: { $regex: q, $options: 'i' } },
          { phone: { $regex: q, $options: 'i' } },
          { customerPhone: { $regex: q, $options: 'i' } },
          { deviceModel: { $regex: q, $options: 'i' } },
          { 'model.name': { $regex: q, $options: 'i' } },
          { 'deviceBrand.name': { $regex: q, $options: 'i' } }
        ]
      };

      // Get total count
      const totalRecords = await SaleOrder.countDocuments(searchQuery);
      
      // Calculate pagination
      const pageNum = parseInt(page);
      const size = parseInt(pageSize);
      const skip = (pageNum - 1) * size;
      const totalPages = Math.ceil(totalRecords / size);

      // Fetch orders
      const orders = await SaleOrder.find(searchQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(size)
        .lean();

      // Generate service order table structure
      const serviceOrderTable = ServiceOrderComponent.generateServiceOrderTable(orders, {
        currentPage: pageNum,
        pageSize: size,
        totalPages: totalPages,
        totalRecords: totalRecords
      });

      res.status(200).json({
        success: true,
        data: {
          ...serviceOrderTable,
          searchQuery: q
        },
        message: 'Service orders search completed successfully'
      });

    } catch (error) {
      console.error('Error searching service orders:', error);
      res.status(500).json({
        success: false,
        message: 'Error searching service orders',
        error: error.message
      });
    }
  }

  /**
   * Get status progress percentage
   */
  static getStatusProgress(status) {
    const statusProgress = {
      'pending': 10,
      'processing': 30,
      'in-progress': 60,
      'completed': 100,
      'cancelled': 0
    };
    return statusProgress[status?.toLowerCase()] || 0;
  }

  /**
   * Get next steps based on status
   */
  static getNextSteps(status) {
    const nextSteps = {
      'pending': 'Your order is in queue for diagnosis',
      'processing': 'Our technician is examining your device',
      'in-progress': 'Repair work is currently in progress',
      'completed': 'Your device is ready for pickup',
      'cancelled': 'Order has been cancelled. Contact support for details'
    };
    return nextSteps[status?.toLowerCase()] || 'Contact support for updates';
  }
}

module.exports = ServiceOrderController;
