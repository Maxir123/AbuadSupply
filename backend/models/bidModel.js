const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  maxBid: { type: Number }, // For proxy bidding
  isAutoBid: { type: Boolean, default: false },
  isWinning: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "outbid", "winning", "won", "lost", "cancelled"], default: "active" },
  bidderInfo: {
    name: String,
    email: String,
    rating: Number,
  },
  ip: String,
  userAgent: String,
}, { timestamps: true });

bidSchema.index({ product: 1, amount: -1 });
bidSchema.index({ user: 1, createdAt: -1 });
bidSchema.index({ product: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Bid", bidSchema);
