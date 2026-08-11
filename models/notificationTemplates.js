const mongoose = require('mongoose');

const NotificationTemplatesSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, required: true },
  body: { type: String, required: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'inactive' },
  ImagePath: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const NotificationTemplates = mongoose.model('notification_templates', NotificationTemplatesSchema);

module.exports = NotificationTemplates;