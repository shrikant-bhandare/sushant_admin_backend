const express = require("express");
const router = express.Router();
const AddressController = require("../controllers/AddressController");

/**
 * @swagger
 * /api/address:
 *   post:
 *     summary: Create a new address
 *     tags: [Address]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               addressLine1:
 *                 type: string
 *                 example: "123 Main Street"
 *               addressLine2:
 *                 type: string
 *                 example: "Suite 4B"
 *               apartment:
 *                 type: string
 *                 example: "Apartment 12"
 *               area:
 *                 type: string
 *                 example: "Downtown"
 *               city:
 *                 type: string
 *                 example: "New York"
 *               state:
 *                 type: string
 *                 example: "NY"
 *               pincode:
 *                 type: string
 *                 example: "10001"
 *               userId:  # Added userId field
 *                 type: string
 *                 example: "643d1f9b8f1b2c001c8e4e5a"
 *     responses:
 *       201:
 *         description: Address created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   example: "643d1f9b8f1b2c001c8e4e5a"
 *                 addressLine1:
 *                   type: string
 *                   example: "123 Main Street"
 *                 addressLine2:
 *                   type: string
 *                   example: "Suite 4B"
 *                 apartment:
 *                   type: string
 *                   example: "Apartment 12"
 *                 area:
 *                   type: string
 *                   example: "Downtown"
 *                 city:
 *                   type: string
 *                   example: "New York"
 *                 state:
 *                   type: string
 *                   example: "NY"
 *                 pincode:
 *                   type: string
 *                   example: "10001"
 *                 userId:  # Added userId in response
 *                   type: string
 *                   example: "643d1f9b8f1b2c001c8e4e5a"
 */
router.post("/", AddressController.createAddress);

/**
 * @swagger
 * /api/address:
 *   get:
 *     summary: Retrieve all addresses with pagination and filtering
 *     tags: [Address]
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter addresses by user ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of addresses per page
 *     responses:
 *       200:
 *         description: A list of addresses with pagination metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 status:
 *                   type: string
 *                   example: "Success"
 *                 message:
 *                   type: string
 *                   example: "Addresses retrieved successfully."
 *                 data:
 *                   type: object
 *                   properties:
 *                     addresses:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                             example: "643d1f9b8f1b2c001c8e4e5b"
 *                           addressLine1:
 *                             type: string
 *                             example: "123 Main Street"
 *                           city:
 *                             type: string
 *                             example: "New York"
 *                           state:
 *                             type: string
 *                             example: "NY"
 *                           pincode:
 *                             type: string
 *                             example: "10001"
 *                           userId:
 *                             type: string
 *                             example: "643d1f9b8f1b2c001c8e4e5a"
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           example: 50
 *                         page:
 *                           type: integer
 *                           example: 1
 *                         limit:
 *                           type: integer
 *                           example: 10
 *                         totalPages:
 *                           type: integer
 *                           example: 5
 */
router.get("/", AddressController.listAddresses);

/**
 * @swagger
 * /api/address/{id}:
 *   get:
 *     summary: Retrieve an address by ID
 *     tags: [Address]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Address retrieved successfully
 */
router.get("/:id", AddressController.getAddressById);

/**
 * @swagger
 * /api/address/{id}:
 *   put:
 *     summary: Update an address by ID
 *     tags: [Address]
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
 *             type: object
 *     responses:
 *       200:
 *         description: Address updated successfully
 */
router.put("/:id", AddressController.updateAddress);

/**
 * @swagger
 * /api/address/{id}:
 *   delete:
 *     summary: Delete an address by ID
 *     tags: [Address]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Address deleted successfully
 */
router.delete("/:id", AddressController.deleteAddress);

module.exports = router;