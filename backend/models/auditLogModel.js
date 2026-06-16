const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true, index: true },
  entity: { type: String, required: true }, // Product, Order, User, Vendor, etc.
  entityId: { type: mongoose.Schema.Types.ObjectId },
  performedBy: {
    type: { type: String, enum: ["user", "vendor", "admin", "system"] },
    id: { type: mongoose.Schema.Types.ObjectId },
    email: String,
    name: String,
  },
  description: { type: String },
  changes: {
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
  },
  ip: { type: String },
  userAgent: { type: String },
  status: { type: String, enum: ["success", "failure", "pending"], default: "success" },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ "performedBy.id": 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
