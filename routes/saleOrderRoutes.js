const express = require("express");
const router = express.Router();

const saleOrderController = require('../controllers/saleOrderController');

// const authMiddleware = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: SaleOrders
 *   description: Sale Order management
 */

// router.use(authMiddleware);

/**
 * @swagger
 * components:
 *   schemas:
 *     SaleOrder:
 *       type: object
 *       properties:
 *         customerName:
 *           type: string
 *         phone:
 *           type: string
 *         date:
 *           type: string
 *           format: date
 *         model:
 *           type: string
 *         deviceBrand:
 *           type: string
 *         technicianName:
 *           type: string
 *         imeiNumber:
 *           type: string
 *         assetsReceived:
 *           type: string
 *         paymentType:
 *           type: string
 *         preDiagnosed:
 *           type: string
 *         color:
 *           type: string
 *         referenceNumber:
 *           type: string
 *         discount:
 *           type: number
 *         tax:
 *           type: number
 *         total:
 *           type: number
 *         department:
 *           type: string
 *         items:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               serialNumber:
 *                 type: string
 *               description:
 *                 type: string
 *               quantity:
 *                 type: number
 *               unit:
 *                 type: string
 *               pricePerUnit:
 *                 type: number
 *               discount:
 *                 type: number
 *               tax:
 *                 type: number
 *               amount:
 *                 type: number
 */

/**
 * @swagger
 * /api/sale-orders:
 *   post:
 *     summary: Create a new sale order
 *     tags: [SaleOrders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SaleOrder'
 *     responses:
 *       201:
 *         description: Sale order created successfully
 *       500:
 *         description: Failed to create sale order
 */
router.post("/", saleOrderController.createSaleOrder);

/**
 * @swagger
 * /api/sale-orders:
 *   get:
 *     summary: Retrieve all sale orders
 *     tags: [SaleOrders]
 *     parameters:
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Sale orders retrieved successfully
 *       500:
 *         description: Failed to fetch sale orders
 */
router.get("/", saleOrderController.getSaleOrders);

/**
 * @swagger
 * /api/sale-orders/filter:
 *   post:
 *     summary: Retrieve filtered sale orders with pagination
 *     tags: [SaleOrders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               customerName:
 *                 type: string
 *                 description: Filter by customer name (case-insensitive)
 *               phone:
 *                 type: string
 *                 description: Filter by phone number (case-insensitive)
 *               model:
 *                 type: string
 *                 description: Filter by device model (case-insensitive)
 *               dateFrom:
 *                 type: string
 *                 format: date
 *                 description: Filter by start date (inclusive)
 *               dateTo:
 *                 type: string
 *                 format: date
 *                 description: Filter by end date (inclusive)
 *               page:
 *                 type: integer
 *                 default: 1
 *                 description: The page number to retrieve (default is 1)
 *               pageSize:
 *                 type: integer
 *                 default: 10
 *                 description: The number of records per page (default is 10)
 *     responses:
 *       200:
 *         description: Filtered sale orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Filtered sale orders retrieved successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/SaleOrder'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     totalRecords:
 *                       type: integer
 *                       example: 50
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     pageSize:
 *                       type: integer
 *                       example: 10
 *                     totalPages:
 *                       type: integer
 *                       example: 5
 *       500:
 *         description: Failed to filter sale orders
 */
router.post('/filter', saleOrderController.filterSaleOrders);

/**
 * @swagger
 * /api/sale-orders/{id}:
 *   put:
 *     summary: Update a sale order
 *     tags: [SaleOrders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SaleOrder'
 *     responses:
 *       200:
 *         description: Sale order updated successfully
 *       404:
 *         description: Sale order not found
 */
router.put("/:id", saleOrderController.updateSaleOrder);

/**
 * @swagger
 * /api/sale-orders/{id}:
 *   delete:
 *     summary: Soft delete a sale order
 *     tags: [SaleOrders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sale order soft deleted successfully
 *       404:
 *         description: Sale order not found
 */
router.delete("/:id", saleOrderController.deleteSaleOrder);


/**
 * @swagger
 * /api/sale-orders/{id}:
 *   get:
 *     summary: Retrieve a sale order by ID
 *     tags: [SaleOrders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the sale order
 *     responses:
 *       200:
 *         description: Sale order retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SaleOrder'
 *       404:
 *         description: Sale order not found
 *       500:
 *         description: Failed to retrieve sale order
 */
router.get("/taxable", saleOrderController.getTaxableOrders);
router.get("/non-taxable", saleOrderController.getNonTaxableOrders);

// Get next ticket number - must be before /:id route
router.get('/next-ticket-number', saleOrderController.getNextTicketNumber);

// Get ticket number statistics and analytics
router.get('/ticket-stats', saleOrderController.getTicketNumberStats);
router.get('/ticket-analysis', saleOrderController.getTicketNumberAnalysis);

/**
 * @swagger
 * /api/sale-orders/{id}/return:
 *   post:
 *     summary: Process return for a completed/paid order
 *     tags: [SaleOrders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the sale order to return
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               returnReason:
 *                 type: string
 *                 description: Reason for the return
 *               returnNote:
 *                 type: string
 *                 description: Additional notes about the return
 *               returnedAt:
 *                 type: string
 *                 format: date-time
 *                 description: Return timestamp (optional, defaults to current time)
 *             required:
 *               - returnReason
 *               - returnNote
 *     responses:
 *       200:
 *         description: Return processed successfully
 *       400:
 *         description: Invalid request or order cannot be returned
 *       404:
 *         description: Sale order not found
 *       500:
 *         description: Failed to process return
 */
router.post('/:id/return', saleOrderController.processReturnOrder);

// Get audit/change logs for a specific order — must be before /:id GET
router.get('/:id/logs', saleOrderController.getOrderAuditLogs);

router.get('/:id', saleOrderController.getSaleOrderById);
router.put('/:id/status',saleOrderController.updateSaleOrderStatus);

module.exports = router;

