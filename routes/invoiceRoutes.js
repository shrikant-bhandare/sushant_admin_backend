const express = require("express");
const router = express.Router();
const multer = require("multer");
const invoiceController = require("../controllers/invoiceController");

// Multer storage config
const storage = multer.diskStorage({
  destination: invoiceController.multerDestination,
  filename: invoiceController.multerFilename,
});
const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB
});

// POST /api/invoices/upload
router.post("/upload", upload.single("file"), invoiceController.uploadInvoice);

// POST /api/invoices/short-url - Create a short URL for invoice
router.post("/short-url", invoiceController.createShortUrl);

// GET /api/invoices/view/:ticketNumber - Branded invoice view/download page
router.get("/view/:ticketNumber", invoiceController.viewInvoice);

// GET /api/invoices/pdf/:orderId - Stream PDF binary to browser
router.get("/pdf/:orderId", invoiceController.servePdf);

module.exports = router;
