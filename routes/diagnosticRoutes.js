const express = require('express');
const router = express.Router();
const diagnosticController = require('../controllers/diagnosticController');

/**
 * @swagger
 * tags:
 *   name: Diagnostics
 *   description: Diagnostic report management
 */

/**
 * @swagger
 * /api/diagnostics:
 *   post:
 *     summary: Create a new diagnostic report
 *     tags: [Diagnostics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       201:
 *         description: Diagnostic report created successfully
 *       500:
 *         description: Failed to create diagnostic report
 */
router.post('/', diagnosticController.createDiagnosticReport);

/**
 * @swagger
 * /api/diagnostics:
 *   get:
 *     summary: Retrieve all diagnostic reports
 *     tags: [Diagnostics]
 *     responses:
 *       200:
 *         description: List of diagnostic reports
 *       500:
 *         description: Failed to retrieve diagnostic reports
 */
router.get('/', diagnosticController.getDiagnosticReports);

/**
 * @swagger
 * /api/diagnostics/{id}:
 *   put:
 *     summary: Update a diagnostic report
 *     tags: [Diagnostics]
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
 *         description: Diagnostic report updated
 *       404:
 *         description: Diagnostic report not found
 *       500:
 *         description: Failed to update diagnostic report
 */
router.put('/:id', diagnosticController.updateDiagnosticReport);

/**
 * @swagger
 * /api/diagnostics/{id}:
 *   delete:
 *     summary: Soft delete a diagnostic report
 *     tags: [Diagnostics]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Diagnostic report soft deleted
 *       404:
 *         description: Diagnostic report not found
 *       500:
 *         description: Failed to delete diagnostic report
 */
router.delete('/:id', diagnosticController.deleteDiagnosticReport);

/**
 * @swagger
 * /api/diagnostics/{id}:
 *   get:
 *     summary: Retrieve a diagnostic report by ID
 *     tags: [Diagnostics]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the diagnostic report
 *     responses:
 *       200:
 *         description: Diagnostic report retrieved successfully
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
 *                   example: Diagnostic report retrieved successfully
 *                 data:
 *                   type: object
 *       404:
 *         description: Diagnostic report not found
 *       500:
 *         description: Failed to retrieve diagnostic report
 */
router.get('/:id', diagnosticController.getDiagnosticReportById);

module.exports = router;