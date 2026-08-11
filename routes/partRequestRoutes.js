const express = require("express");
const router = express.Router();
const PartRequestController = require("../controllers/PartRequestController");

/**
 * @swagger
 * tags:
 *   name: PartRequests
 *   description: Part request management APIs
 */

/**
 * @swagger
 * /api/part-requests:
 *   post:
 *     summary: Create multiple part requests
 *     tags: [PartRequests]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               parts:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     part:
 *                       type: string
 *                       description: ID of the part being requested
 *                       example: "6440a1f4b5d3c2a1e8f9b123"
 *                     quantity:
 *                       type: number
 *                       description: Quantity of the part requested
 *                       example: 5
 *                     taskId:
 *                       type: string
 *                       description: ID of the task associated with the request
 *                       example: "6440a1f4b5d3c2a1e8f9b789"
 *                     ticketNumber:
 *                       type: string
 *                       description: Ticket number from the SaleOrder
 *                       example: "SO12345"
 *               requestedBy:
 *                 type: string
 *                 description: ID of the user making the request
 *                 example: "6440a1f4b5d3c2a1e8f9b456"
 *     responses:
 *       201:
 *         description: Part requests created successfully
 *       400:
 *         description: Bad request (e.g., invalid data)
 *       500:
 *         description: Internal server error
 */
router.post("/", PartRequestController.createPartRequest);

/**
 * @swagger
 * /api/part-requests:
 *   get:
 *     summary: Get all part requests
 *     tags: [PartRequests]
 *     responses:
 *       200:
 *         description: List of part requests retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                     description: ID of the part request
 *                     example: "6440a1f4b5d3c2a1e8f9b123"
 *                   part:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                         description: ID of the part
 *                         example: "6440a1f4b5d3c2a1e8f9b456"
 *                       name:
 *                         type: string
 *                         description: Name of the part
 *                         example: "Battery"
 *                       deviceType:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                             description: ID of the device type
 *                             example: "6440a1f4b5d3c2a1e8f9b789"
 *                           name:
 *                             type: string
 *                             description: Name of the device type
 *                             example: "Smartphone"
 *                       deviceModel:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                             description: ID of the device model
 *                             example: "6440a1f4b5d3c2a1e8f9b987"
 *                           name:
 *                             type: string
 *                             description: Name of the device model
 *                             example: "iPhone 12"
 *                       partType:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                             description: ID of the part type
 *                             example: "6440a1f4b5d3c2a1e8f9b654"
 *                           name:
 *                             type: string
 *                             description: Name of the part type
 *                             example: "Battery"
 *                   quantity:
 *                     type: number
 *                     description: Quantity of the part requested
 *                     example: 5
 *                   status:
 *                     type: string
 *                     description: Status of the request (Pending, Approved, Rejected)
 *                     example: "Pending"
 *                   requestedBy:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                         description: ID of the user who made the request
 *                         example: "6440a1f4b5d3c2a1e8f9b321"
 *                       name:
 *                         type: string
 *                         description: Name of the user
 *                         example: "John Doe"
 *                       email:
 *                         type: string
 *                         description: Email of the user
 *                         example: "john.doe@example.com"
 *                   taskId:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                         description: ID of the task
 *                         example: "6440a1f4b5d3c2a1e8f9b111"
 *                       title:
 *                         type: string
 *                         description: Title of the task
 *                         example: "Repair Task"
 *                       description:
 *                         type: string
 *                         description: Description of the task
 *                         example: "Replace battery"
 *                   ticketNumber:
 *                     type: string
 *                     description: Ticket number from the SaleOrder
 *                     example: "SO12345"
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date and time the request was created
 *                     example: "2025-04-19T12:34:56.789Z"
 *       500:
 *         description: Internal server error
 */
router.get("/", PartRequestController.getPartRequests);

/**
 * @swagger
 * /api/part-requests/{id}:
 *   patch:
 *     summary: Update the status of a part request
 *     tags: [PartRequests]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the part request to update
 *         example: "6440a1f4b5d3c2a1e8f9b789"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Approved, Rejected]
 *                 description: New status of the part request
 *                 example: "Approved"
 *     responses:
 *       200:
 *         description: Part request updated successfully
 *       404:
 *         description: Part request not found
 *       500:
 *         description: Internal server error
 */
router.patch("/:id", PartRequestController.updatePartRequestStatus);

module.exports = router;