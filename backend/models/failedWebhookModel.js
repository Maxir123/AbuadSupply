const mongoose = require('mongoose');

const failedWebhookSchema = new mongoose.Schema({
  event: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  error: { type: String, required: true },
  status: { type: String, enum: ['pending', 'resolved'], default: 'pending' },
}, { timestamps: true });

failedWebhookSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('FailedWebhook', failedWebhookSchema);
