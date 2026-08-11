const express = require("express");
const router = express.Router();
const messageController = require("../controllers/messageController");

// Route to send a message via SMS
router.post("/send-sms", messageController.sendSMS);

// Route to send a message via WhatsApp
router.post("/send-whatsapp", messageController.sendWhatsApp);
// Route to handle incoming messages from Twilio
router.post("/incoming", messageController.handleIncomingMessage);
// Route to send a welcome message

module.exports = router;
