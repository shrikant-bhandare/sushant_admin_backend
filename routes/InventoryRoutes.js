const express = require("express");
const router = express.Router();
const validationHandler = require("../middlewares/validations/validationHandler");
const InventoryController = require("../controllers/InventoryController");

/**
 * @swagger
 * tags:
 *   name: Inventory Routes
 *   description: API endpoints for managing inventory
 */

/**
 * @swagger
 * /api/inventory/device-model:
 *   post:
 *     summary: Add a new device model
 *     tags: [Inventory Routes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: iPhone 13
 *               deviceType:
 *                 type: string
 *                 example: Smartphone
 *     responses:
 *       201:
 *         description: Device model added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: number
 *                   example: 201
 *                 status:
 *                   type: string
 *                   example: Success
 *                 message:
 *                   type: string
 *                   example: Device model added successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     deviceModel:
 *                       type: object
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post("/device-model", InventoryController.addDeviceModel);

/**
 * @swagger
 * /api/inventory/device-models:
 *   get:
 *     summary: Get all device models
 *     tags: [Inventory Routes]
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: number
 *                   example: 200
 *                 status:
 *                   type: string
 *                   example: Success
 *                 message:
 *                   type: string
 *                   example: Retrieved successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     IPhoneModels:
 *                       type: array
 *                       items:
 *                         type: object
 *       500:
 *         description: Internal server error
 */
router.get("/device-models", InventoryController.getDeviceModels);

/**
 * @swagger
 * /api/inventory/part-type:
 *   post:
 *     summary: Add a new part type
 *     tags: [Inventory Routes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 example: Screen
 *     responses:
 *       201:
 *         description: Part type added successfully
 *       500:
 *         description: Internal server error
 */
router.post("/part-type", validationHandler, InventoryController.addPartType);

/**
 * @swagger
 * /api/inventory/part-types:
 *   get:
 *     summary: Get all part types
 *     tags: [Inventory Routes]
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/part-types", validationHandler, InventoryController.getPartTypes);

/**
 * @swagger
 * /api/inventory/device-part:
 *   post:
 *     summary: Add a new device part
 *     tags: [Inventory Routes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               device:
 *                 type: string
 *                 example: iPhone
 *               deviceModel:
 *                 type: string
 *                 example: iPhone 13
 *               partType:
 *                 type: string
 *                 example: Screen
 *               name:
 *                 type: string
 *                 example: iPhone 13 Screen
 *               price:
 *                 type: number
 *                 example: 199.99
 *               stock:
 *                 type: number
 *                 example: 50
 *               description:
 *                 type: string
 *                 example: High-quality replacement screen
 *               imageUrl:
 *                 type: string
 *                 example: http://example.com/image.jpg
 *     responses:
 *       201:
 *         description: Device part added successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post("/device-part", InventoryController.createDevicePart);

/**
 * @swagger
 * /api/inventory/device-part:
 *   get:
 *     summary: Get all device parts
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: number
 *         description: Number of items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *         description: Field to sort by
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/device-part", InventoryController.getDeviceParts);

/**
 * @swagger
 * /api/inventory/add-device-type:
 *   post:
 *     summary: Add a new device type
 *     tags: [Inventory Routes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Smartphone
 *     responses:
 *       201:
 *         description: Device type added successfully
 *       400:
 *         description: Error adding device type
 */
router.post("/add-device-type", InventoryController.addDeviceType);

/**
 * @swagger
 * /api/inventory/device-types:
 *   get:
 *     summary: Get all device types
 *     tags: [Inventory Routes]
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *       500:
 *         description: Error fetching device types
 */
router.get("/device-types", InventoryController.getAllDeviceTypes);

/**
 * @swagger
 * /api/inventory/device-models/{deviceTypeId}:
 *   get:
 *     summary: Get device models by device type
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: path
 *         name: deviceTypeId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the device type
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *       500:
 *         description: Error fetching device models
 */
router.get(
  "/device-models/:deviceTypeId",
  InventoryController.getModelsByDeviceType
);

/**
 * @swagger
 * /api/inventory/search:
 *   get:
 *     summary: Search inventory
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/search", InventoryController.searchInventory);

/**
 * @swagger
 * /api/inventory/device-part/{id}:
 *   put:
 *     summary: Update an inventory item
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the inventory item to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: number
 *     responses:
 *       200:
 *         description: Item updated successfully
 *       404:
 *         description: Item not found
 *       500:
 *         description: Failed to update item
 */
router.put("/device-part/:id", InventoryController.updateInventoryItem);

/**
 * @swagger
 * /api/inventory/device-part/{id}:
 *   delete:
 *     summary: Delete an inventory item
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the inventory item to delete
 *     responses:
 *       200:
 *         description: Item deleted successfully
 *       404:
 *         description: Item not found
 *       500:
 *         description: Failed to delete item
 */
router.delete("/device-part/:id", InventoryController.deleteInventoryItem);

/**
 * @swagger
 * /api/inventory/search:
 *   get:
 *     summary: Search inventory
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/search", InventoryController.searchInventory);

/**
 * @swagger
 * /api/inventory/part/{id}:
 *   get:
 *     summary: Retrieve a part by ID
 *     tags: [Parts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Part retrieved successfully
 *       404:
 *         description: Part not found
 *       500:
 *         description: Internal server error
 */
router.get("/part/:id", InventoryController.getPartById);

/**
 * @swagger
 * /api/inventory/part/{id}:
 *   put:
 *     summary: Update a part by ID
 *     tags: [Parts]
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
 *             properties:
 *               name:
 *                 type: string
 *               deviceType:
 *                 type: string
 *               deviceModel:
 *                 type: string
 *               partType:
 *                 type: string
 *               stock:
 *                 type: number
 *               price:
 *                 type: number
 *     responses:
 *       200:
 *         description: Part updated successfully
 *       404:
 *         description: Part not found
 *       500:
 *         description: Internal server error
 */
router.put("/part/:id", validationHandler, InventoryController.updatePartById);

/**
 * @swagger
 * /api/inventory/part/{id}:
 *   delete:
 *     summary: Delete a part by ID
 *     tags: [Parts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Part deleted successfully
 *       404:
 *         description: Part not found
 *       500:
 *         description: Internal server error
 */
router.delete("/part/:id", InventoryController.deletePartById);

/**
 * @swagger
 * /api/inventory/part:
 *   post:
 *     summary: Create a new part
 *     tags: [Parts]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               deviceType:
 *                 type: string
 *               deviceModel:
 *                 type: string
 *               partType:
 *                 type: string
 *               stock:
 *                 type: number
 *                 example: 100
 *               price:
 *                 type: number
 *                 example: 199.99
 *     responses:
 *       201:
 *         description: Part created successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 *   get:
 *     summary: Retrieve all parts
 *     tags: [Parts]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: number
 *         description: Number of items per page
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: Search by part name
 *       - in: query
 *         name: deviceType
 *         schema:
 *           type: string
 *         description: Filter by device type (ObjectId)
 *       - in: query
 *         name: deviceModel
 *         schema:
 *           type: string
 *         description: Filter by device model (ObjectId)
 *       - in: query
 *         name: partType
 *         schema:
 *           type: string
 *         description: Filter by part type (ObjectId)
 *     responses:
 *       200:
 *         description: Parts retrieved successfully
 *       500:
 *         description: Internal server error
 */
router
  .route("/part")
  .post(validationHandler, InventoryController.createPart)
  .get(InventoryController.getAllParts);

/**
 * @swagger
 * /api/inventory/part/{id}/stock:
 *   patch:
 *     summary: Update the stock of a part
 *     tags: [Parts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the part to update stock
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               stock:
 *                 type: number
 *                 example: 100
 *     responses:
 *       200:
 *         description: Stock updated successfully
 *       404:
 *         description: Part not found
 *       500:
 *         description: Failed to update stock
 */
router.patch("/part/:id/stock", InventoryController.updatePartStock);

/**
 * @swagger
 * /api/inventory/device-type/{id}:
 *   put:
 *     summary: Update a device type
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the device type to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Smartphone
 *     responses:
 *       200:
 *         description: Device type updated successfully
 *       404:
 *         description: Device type not found
 *       500:
 *         description: Failed to update device type
 */
router.put("/device-type/:id", InventoryController.updateDeviceType);

/**
 * @swagger
 * /api/inventory/device-models/{id}:
 *   put:
 *     summary: Update a device model
 *     tags: [Inventory Routes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the device model to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: iPhone 13
 *               deviceType:
 *                 type: string
 *                 example: Smartphone
 *     responses:
 *       200:
 *         description: Device model updated successfully
 *       404:
 *         description: Device model not found
 *       500:
 *         description: Failed to update device model
 */
router.put("/device-model/:id", InventoryController.updateDeviceModel);

/**
 * @swagger
 * /api/inventory/all-device-models:
 *   get:
 *     summary: Get all device models
 *     tags: [Inventory Routes]
 *     responses:
 *       200:
 *         description: Retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: number
 *                   example: 200
 *                 status:
 *                   type: string
 *                   example: Success
 *                 message:
 *                   type: string
 *                   example: Retrieved successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Internal server error
 */
router.get("/all-device-models", InventoryController.getAllDeviceModels);

module.exports = router;