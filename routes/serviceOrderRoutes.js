/**
 * serviceOrderRoutes.js
 * Routes for service order operations
 * Matches frontend ServiceOrder.jsx functionality
 */

const express = require('express');
const router = express.Router();
const ServiceOrderController = require('../controllers/ServiceOrderController');
const { verifyAccessToken } = require('../middlewares/verifyToken');

// Apply authentication middleware to all routes
router.use(verifyAccessToken());

/**
 * @route GET /api/service-orders
 * @desc Get service orders with pagination and filtering
 * @access Private
 * @query {number} page - Page number (default: 1)
 * @query {number} pageSize - Items per page (default: 10)
 * @query {string} status - Filter by status
 * @query {string} dateFrom - Filter orders from this date
 * @query {string} dateTo - Filter orders to this date
 * @query {string} customerName - Filter by customer name
 * @query {string} ticketNumber - Filter by ticket number
 * @query {string} sortBy - Sort field (default: createdAt)
 * @query {string} sortOrder - Sort order: asc/desc (default: desc)
 */
router.get('/', ServiceOrderController.getServiceOrders);

/**
 * @route GET /api/service-orders/search
 * @desc Search service orders
 * @access Private
 * @query {string} q - Search query (required)
 * @query {number} page - Page number (default: 1)
 * @query {number} pageSize - Items per page (default: 10)
 */
router.get('/search', ServiceOrderController.searchServiceOrders);

/**
 * @route GET /api/service-orders/stats
 * @desc Get service order statistics
 * @access Private
 * @query {string} dateFrom - Filter stats from this date
 * @query {string} dateTo - Filter stats to this date
 */
router.get('/stats', ServiceOrderController.getServiceOrderStats);

/**
 * @route GET /api/service-orders/:orderId
 * @desc Get a single service order by ID
 * @access Private
 * @param {string} orderId - Service order ID
 */
router.get('/:orderId', ServiceOrderController.getServiceOrder);

/**
 * @route GET /api/service-orders/:orderId/pdf
 * @desc Generate PDF for service order
 * @access Private
 * @param {string} orderId - Service order ID
 * @query {boolean} download - Whether to download the PDF (default: false)
 */
router.get('/:orderId/pdf', ServiceOrderController.generateServiceOrderPDF);

/**
 * @route POST /api/service-orders/:orderId/whatsapp
 * @desc Send service order via WhatsApp
 * @access Private
 * @param {string} orderId - Service order ID
 * @body {boolean} generatePDF - Whether to generate and attach PDF (default: true)
 * @body {string} customMessage - Custom message to send (optional)
 */
router.post('/:orderId/whatsapp', ServiceOrderController.sendServiceOrderWhatsApp);

/**
 * @route PUT /api/service-orders/:orderId/status
 * @desc Update service order status
 * @access Private
 * @param {string} orderId - Service order ID
 * @body {string} status - New status (pending/processing/in-progress/completed/cancelled)
 * @body {boolean} notifyCustomer - Whether to notify customer of status change (default: false)
 */
router.put('/:orderId/status', ServiceOrderController.updateServiceOrderStatus);

module.exports = router;
