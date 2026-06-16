const mongoose = require("mongoose");

const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  warehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  type: {
    type: String,
    enum: ["incoming", "outgoing", "transfer", "adjustment", "return", "reservation"],
    required: true,
  },
  quantity: { type: Number, required: true },
  previousStock: { type: Number },
  newStock: { type: Number },
  reference: { type: String }, // Order ID, Purchase Order, etc.
  reason: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  notes: String,
}, { timestamps: true });

inventoryMovementSchema.index({ product: 1, createdAt: -1 });
inventoryMovementSchema.index({ warehouse: 1 });
inventoryMovementSchema.index({ type: 1 });

const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  warehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  quantity: { type: Number, required: true, default: 0 },
  reservedQuantity: { type: Number, default: 0 },
  availableQuantity: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 10 },
  status: {
    type: String,
    enum: ["in_stock", "low_stock", "out_of_stock", "backorder", "discontinued"],
    default: "out_of_stock",
  },
  allowBackorder: { type: Boolean, default: false },
  allowPreorder: { type: Boolean, default: false },
  preorderDate: Date,
  location: { aisle: String, shelf: String, bin: String },
}, { timestamps: true });

inventorySchema.index({ product: 1, warehouse: 1 }, { unique: true });
inventorySchema.index({ variant: 1, warehouse: 1 });
inventorySchema.index({ status: 1 });
inventorySchema.index({ quantity: 1 });

// Virtual: available = quantity - reserved
inventorySchema.virtual("available").get(function () {
  return this.quantity - this.reservedQuantity;
});

inventorySchema.set("toJSON", { virtuals: true });
inventorySchema.set("toObject", { virtuals: true });

// Pre-save: auto-update available and status
inventorySchema.pre("save", function (next) {
  this.availableQuantity = this.quantity - this.reservedQuantity;
  if (this.quantity <= 0) {
    this.status = "out_of_stock";
  } else if (this.quantity <= this.lowStockThreshold) {
    this.status = "low_stock";
  } else {
    this.status = "in_stock";
  }
  next();
});

const Inventory = mongoose.model("Inventory", inventorySchema);
const InventoryMovement = mongoose.model("InventoryMovement", inventoryMovementSchema);

module.exports = { Inventory, InventoryMovement };
