const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name: { type: String },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  title: { type: String },
  images: [
    {
      url: { type: String, required: true },
      public_id: { type: String },
    },
  ],
  videos: [{ url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  helpfulCount: { type: Number, default: 0 },
  helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["pending", "approved", "rejected", "flagged"], default: "pending" },
  moderationNote: String,
  createdAt: { type: Date, default: Date.now },
});

// Enforce one review per user per product
reviewSchema.index({ user: 1, product: 1 }, { unique: true });
// Index for fast querying of a product's reviews
reviewSchema.index({ product: 1, status: 1 });

module.exports = mongoose.model("Review", reviewSchema);
