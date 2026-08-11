const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticketController");

router.post("/create-ticket", ticketController.createTicket);

module.exports = router;
