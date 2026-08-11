const mongoose = require('mongoose');

const checkItemSchema = new mongoose.Schema({
  working: { type: Boolean, default: true },
  description: { type: String, default: '' }
}, { _id: false });

const DiagnosticReportSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'SaleOrder' },
  issuesDetected: [String],
  hasCopyParts: Boolean,
  serviceHistoryDetected: Boolean,
  checks: {
    camera: checkItemSchema,
    battery: checkItemSchema,
    backGlass: checkItemSchema,
    modelModem: checkItemSchema,
    frontCamera: checkItemSchema,
    mic: checkItemSchema,
    sound: checkItemSchema,
    buttons: checkItemSchema,
    display: checkItemSchema,
    wifi: checkItemSchema,
    faceId: checkItemSchema,
    flashLight: checkItemSchema,
    backCamera: checkItemSchema,
    proximitySensor: checkItemSchema,
    chargingJack: checkItemSchema,
    panicReport: checkItemSchema,
    bodyBackpanel: checkItemSchema,
    camerasFlashlight: checkItemSchema,
    fullQuotation: checkItemSchema,
    logicBoard: checkItemSchema,
    screen: checkItemSchema,
    speakers: checkItemSchema,
    volumeButtons: checkItemSchema,
  },
  description: String,
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.models.DiagnosticReport || mongoose.model('DiagnosticReport', DiagnosticReportSchema);