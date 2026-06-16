const mongoose = require("mongoose");

const collectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true },
  description: { type: String },
  image: { url: String, publicId: String },
  banner: { url: String, publicId: String },
  type: {
    type: String,
    enum: ["manual", "automated", "smart"],
    default: "manual",
  },
  rules: [{
    field: { type: String },
    operator: { type: String, enum: ["equals", "contains", "greater_than", "less_than", "starts_with"] },
    value: mongoose.Schema.Types.Mixed,
  }],
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  seo: {
    title: String,
    description: String,
    keywords: [String],
  },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
  startDate: Date,
  endDate: Date,
}, { timestamps: true });

collectionSchema.index({ slug: 1 });
collectionSchema.index({ isActive: 1, isFeatured: 1, sortOrder: -1 });
collectionSchema.index({ vendor: 1 });

module.exports = mongoose.model("Collection", collectionSchema);
