const mongoose = require('mongoose');

const NotificationLogsSchema = new mongoose.Schema({
    code: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    userId: { type: String, required: true },
    read: { type: Boolean, default: false },
    sent: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date },
});

const NotificationLogs = mongoose.model('notification_logs', NotificationLogsSchema);

module.exports = NotificationLogs;