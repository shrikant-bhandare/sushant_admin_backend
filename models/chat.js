// models/Chat.js
const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  contactName: String,
  contactNumber: String,
  platform: { type: String, default: 'WhatsApp' },
  lastMessage: String,
  lastUpdated: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Chat', chatSchema);
