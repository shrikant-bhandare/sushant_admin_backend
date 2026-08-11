const express = require("express");
const router = express.Router();
const socialMediaController = require("../controllers/socialMediaController");

// Route to fetch all chats
router.get("/chats", socialMediaController.getAllChats);

// Route to send a message
router.post("/send-message", socialMediaController.sendMessage);

module.exports = router;
