
const express = require("express");
const router = express.Router();
const taskController = require("../controllers/taskController");
const { verifyAccessToken } = require("../middlewares/verifyToken");
// Part Used History
router.get("/parts-used-history", taskController.getPartUsedHistory);
/**
 * @swagger
 * /api/task/list-tasks:
 *   get:
 *     summary: Retrieve a list of tasks
 *     tags: [Tasks]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter tasks by status
 *       - in: query
 *         name: priorityLevel
 *         schema:
 *           type: string
 *         description: Filter tasks by priority level
 *       - in: query
 *         name: technician
 *         schema:
 *           type: string
 *         description: Filter tasks by technician ID
 *     responses:
 *       200:
 *         description: A list of tasks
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
 *                     $ref: '#/components/schemas/task'
 *       500:
 *         description: Internal server error
 */
router.get("/list-tasks", taskController.listTasks);

/**
 * @swagger
 * /api/task/get-task/{id}:
 *   get:
 *     summary: Retrieve a task by ID
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the task
 *     responses:
 *       200:
 *         description: A single task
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
 *                   $ref: '#/components/schemas/task'
 *       404:
 *         description: Task not found
 *       500:
 *         description: Internal server error
 */
router.get("/get-task/:id", taskController.getTaskById);

/**
 * @swagger
 * /api/task/create-task:
 *   post:
 *     summary: Create a new task
 *     tags: [Tasks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ticketNumber:
 *                 type: string
 *                 description: The unique ticket number for the task
 *                 example: "TICKET-12345"
 *               taskName:
 *                 type: string
 *                 description: The name of the task
 *                 example: "Replace iPhone screen"
 *               taskDescription:
 *                 type: string
 *                 description: A detailed description of the task
 *                 example: "Replace the broken screen of an iPhone 12."
 *               technician:
 *                 type: string
 *                 description: The ID of the assigned technician
 *                 example: "642f1b2c3d4e5f6789012345"
 *               priorityLevel:
 *                 type: string
 *                 enum: [Low, Medium, High]
 *                 description: The priority level of the task
 *                 example: "High"
 *               note:
 *                 type: string
 *                 description: Additional notes for the task
 *                 example: "Customer requested expedited service."
 *               status:
 *                 type: string
 *                 enum: [Pending, InProgress, Completed]
 *                 description: The current status of the task
 *                 example: "Pending"
 *               parts:
 *                 type: array
 *                 description: List of parts required for the task
 *                 items:
 *                   type: object
 *                   properties:
 *                     deviceType:
 *                       type: string
 *                       description: The ID of the device type
 *                       example: "642f1b2c3d4e5f6789012346"
 *                     deviceModel:
 *                       type: string
 *                       description: The ID of the device model
 *                       example: "642f1b2c3d4e5f6789012347"
 *                     partType:
 *                       type: string
 *                       description: The ID of the part type
 *                       example: "642f1b2c3d4e5f6789012348"
 *                     partId:
 *                       type: string
 *                       description: The ID of the part
 *                       example: "642f1b2c3d4e5f6789012349"
 *                     quantity:
 *                       type: integer
 *                       description: The quantity of the part
 *                       example: 2
 *     responses:
 *       201:
 *         description: Task created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 status:
 *                   type: string
 *                   example: "Success"
 *                 message:
 *                   type: string
 *                   example: "Task created successfully."
 *                 data:
 *                   $ref: '#/components/schemas/task'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statusCode:
 *                   type: integer
 *                   example: 400
 *                 status:
 *                   type: string
 *                   example: "Error"
 *                 message:
 *                   type: string
 *                   example: "Failed to create task."
 *                 data:
 *                   type: object
 *                   properties:
 *                     error:
 *                       type: string
 *                       example: "Validation failed for the provided data."
 */
router.post("/create-task", verifyAccessToken(), taskController.createTask);

/**
 * @swagger
 * /api/task/update-task/{id}:
 *   put:
 *     summary: Update a task by ID
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ticketNumber:
 *                 type: string
 *                 description: The unique ticket number for the task
 *                 example: "TICKET-12345"
 *               taskName:
 *                 type: string
 *                 description: The name of the task
 *                 example: "Replace iPhone screen"
 *               taskDescription:
 *                 type: string
 *                 description: A detailed description of the task
 *                 example: "Replace the broken screen of an iPhone 12."
 *               technician:
 *                 type: string
 *                 description: The ID of the assigned technician
 *                 example: "642f1b2c3d4e5f6789012345"
 *               priorityLevel:
 *                 type: string
 *                 enum: [Low, Medium, High]
 *                 description: The priority level of the task
 *                 example: "High"
 *               note:
 *                 type: string
 *                 description: Additional notes for the task
 *                 example: "Customer requested expedited service."
 *               status:
 *                 type: string
 *                 enum: [Pending, InProgress, Completed]
 *                 description: The current status of the task
 *                 example: "Pending"
 *               parts:
 *                 type: array
 *                 description: List of parts required for the task
 *                 items:
 *                   type: object
 *                   properties:
 *                     deviceType:
 *                       type: string
 *                       description: The ID of the device type
 *                       example: "642f1b2c3d4e5f6789012346"
 *                     deviceModel:
 *                       type: string
 *                       description: The ID of the device model
 *                       example: "642f1b2c3d4e5f6789012347"
 *                     partType:
 *                       type: string
 *                       description: The ID of the part type
 *                       example: "642f1b2c3d4e5f6789012348"
 *                     partId:
 *                       type: string
 *                       description: The ID of the part
 *                       example: "642f1b2c3d4e5f6789012349"
 *                     quantity:
 *                       type: integer
 *                       description: The quantity of the part
 *                       example: 2
 *     responses:
 *       200:
 *         description: Task updated successfully
 *       404:
 *         description: Task not found
 *       400:
 *         description: Validation error
 */
router.put("/update-task/:id",verifyAccessToken(), taskController.updateTask);

/**
 * @swagger
 * /api/task/delete-task/{id}:
 *   delete:
 *     summary: Delete a task by ID
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the task
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       404:
 *         description: Task not found
 */
router.delete("/delete-task/:id", verifyAccessToken(), taskController.deleteTask);

/**
 * @swagger
 * /api/task/get-tasks-by-ticket-number:
 *   get:
 *     summary: Retrieve tasks by ticket number
 *     tags: [Tasks]
 *     parameters:
 *       - in: query
 *         name: ticketNumber
 *         required: true
 *         schema:
 *           type: string
 *         description: The ticket number to filter tasks
 *     responses:
 *       200:
 *         description: A list of tasks with the specified ticket number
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
 *                     $ref: '#/components/schemas/task'
 *       404:
 *         description: No tasks found with the specified ticket number
 *       500:
 *         description: Internal server error
 */
router.get("/get-tasks-by-ticket-number", taskController.getTasksByTicketNumber);

/**
 * @swagger
 * /api/task/filter:
 *   get:
 *     summary: Retrieve tasks with filters
 *     tags: [Tasks]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter tasks by status
 *       - in: query
 *         name: priorityLevel
 *         schema:
 *           type: string
 *         description: Filter tasks by priority level
 *       - in: query
 *         name: technician
 *         schema:
 *           type: string
 *         description: Filter tasks by technician ID
 *       - in: query
 *         name: ticketNumber
 *         schema:
 *           type: string
 *         description: Filter tasks by ticket number
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter tasks created from this date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter tasks created up to this date
 *     responses:
 *       200:
 *         description: A list of filtered tasks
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
 *                   example: "Filtered tasks retrieved successfully."
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/task'
 *       500:
 *         description: Internal server error
 */
router.post("/filter", taskController.getFilteredTasks);

module.exports = router;