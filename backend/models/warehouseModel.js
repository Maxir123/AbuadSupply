const mongoose = require("mongoose");

const warehouseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
  location: {
    address: String,
    city: String,
    state: String,
    country: { type: String, default: "NG" },
    zipCode: String,
    lat: Number,
    lng: Number,
  },
  isPrimary: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  contactPerson: { name: String, phone: String, email: String },
}, { timestamps: true });

warehouseSchema.index({ vendor: 1 });
warehouseSchema.index({ vendor: 1, isPrimary: 1 });

module.exports = mongoose.model("Warehouse", warehouseSchema);
