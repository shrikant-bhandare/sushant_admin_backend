const mongoose = require("mongoose");
const crypto = require("crypto");

const shortUrlSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    targetUrl: {
      type: String,
      required: true,
    },
    ticketNumber: {
      type: String,
      index: true,
    },
    type: {
      type: String,
      enum: ["invoice", "receipt", "other"],
      default: "invoice",
    },
    clicks: {
      type: Number,
      default: 0,
    },
    lastClickedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null, // null = never expires
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Generate a unique short code (8 chars, URL-safe)
shortUrlSchema.statics.generateCode = function () {
  return crypto.randomBytes(6).toString("base64url").substring(0, 8);
};

// Create a short URL entry
shortUrlSchema.statics.createShortUrl = async function ({
  targetUrl,
  ticketNumber,
  type = "invoice",
  expiresAt = null,
  createdBy = null,
  metadata = {},
}) {
  // Check if a short URL already exists for this ticket and type
  const existing = await this.findOne({
    ticketNumber,
    type,
    isActive: true,
  });

  if (existing) {
    // Update the target URL in case the invoice was regenerated
    existing.targetUrl = targetUrl;
    existing.metadata = { ...existing.metadata, ...metadata };
    await existing.save();
    return existing;
  }

  // Generate a unique code
  let code;
  let attempts = 0;
  do {
    code = this.generateCode();
    const exists = await this.findOne({ code });
    if (!exists) break;
    attempts++;
  } while (attempts < 10);

  return await this.create({
    code,
    targetUrl,
    ticketNumber,
    type,
    expiresAt,
    createdBy,
    metadata,
  });
};

// Record a click
shortUrlSchema.statics.recordClick = async function (code) {
  return await this.findOneAndUpdate(
    { code, isActive: true },
    {
      $inc: { clicks: 1 },
      $set: { lastClickedAt: new Date() },
    },
    { new: true }
  );
};

module.exports = mongoose.model("ShortUrl", shortUrlSchema);
