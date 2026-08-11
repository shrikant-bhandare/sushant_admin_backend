const express = require("express");
const router = express.Router();
const CustomerController = require("../controllers/CustomerController");
const validationHandler = require("../middlewares/validations/validationHandler");
const { verifyAccessToken } = require("../middlewares/verifyToken");
const {
  addCustomerValidation,
  createOrUpdateCustomerValidation,
  getCustomerValidation,
  updateCustomerValidation,
  deleteCustomerValidation,
} = require("../middlewares/validations/customerValidation");

/**
 * @swagger
 * tags:
 *   name: Customers
 *   description: Customer management APIs
 */

/**
 * @swagger
 * /api/customers/add:
 *   post:
 *     summary: Add a new customer
 *     tags: [Customers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phoneNumber:
 *                 type: string
 *               alternativePhoneNumber:
 *                 type: string
 *               userId:
 *                 type: string
 *               devices:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     imei:
 *                       type: string
 *                     serialNumber:
 *                       type: string
 *                     deviceType:
 *                       type: string
 *                       description: Reference to the DeviceType _id
 *                     deviceModel:
 *                       type: string
 *                       description: Reference to the DeviceModel _id
 *     responses:
 *       201:
 *         description: Customer added successfully
 *       400:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.post("/add", addCustomerValidation, validationHandler, CustomerController.addCustomer);

/**
 * @swagger
 * /api/customers:
 *   get:
 *     summary: Get customer by phone number
 *     tags: [Customers]
 *     parameters:
 *       - in: query
 *         name: mobileNumber
 *         schema:
 *           type: string           
 *         required: true
 *         description: Customer's phone number
 *     responses:
 *       200:
 *         description: Customer retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/", getCustomerValidation, validationHandler, CustomerController.getCustomer);

/**
 * @swagger
 * /api/customers/{id}:
 *   put:
 *     summary: Update a customer by ID
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Customer ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               alternativePhoneNumber:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               devices:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     imei:
 *                       type: string
 *                     serialNumber:
 *                       type: string
 *     responses:
 *       200:
 *         description: Customer updated successfully
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Internal server error
 */
router.put("/:id", verifyAccessToken(), updateCustomerValidation, validationHandler, CustomerController.updateCustomer);

/**
 * @swagger
 * /api/customers/{id}:
 *   delete:
 *     summary: Delete a customer by ID
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Customer ID
 *     responses:
 *       200:
 *         description: Customer deleted successfully
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Internal server error
 */
router.delete("/:id", verifyAccessToken(), deleteCustomerValidation, validationHandler, CustomerController.deleteCustomer);

/**
 * @swagger
 * /api/customers/list:
 *   get:
 *     summary: List customers with pagination and optional userId filter
 *     tags: [Customers]
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         required: false
 *         description: Filter customers by userId
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         required: false
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         required: false
 *         description: Number of customers per page
 *     responses:
 *       200:
 *         description: Customers retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.post("/list", validationHandler, CustomerController.listCustomers);

/**
 * @swagger
 * /api/customers/search:
 *   get:
 *     summary: Search customers by name or phone number
 *     tags: [Customers]
 *     parameters:
 *       - in: query
 *         name: name
 *         schema:
 *           type: string
 *         required: false
 *         description: Customer's name (partial or full)
 *       - in: query
 *         name: phoneNumber
 *         schema:
 *           type: string
 *         required: false
 *         description: Customer's phone number (searches in both phoneNumber and alternativePhoneNumber)
 *     responses:
 *       200:
 *         description: Customers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: integer
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       phoneNumber:
 *                         type: string
 *                       alternativePhoneNumber:
 *                         type: string
 *                       userId:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                           email:
 *                             type: string
 *       404:
 *         description: No customers found
 *       500:
 *         description: Internal server error
 */
router.get("/search", validationHandler, CustomerController.customerSearch);

// Route to create or update a customer
router.post('/create-or-update', CustomerController.createOrUpdateCustomer);

// Route to get matching customer details
router.get("/search-matching", CustomerController.getMatchingCustomer);

module.exports = router;