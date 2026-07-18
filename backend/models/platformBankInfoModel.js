const mongoose = require("mongoose");

/**
 * Singleton document — enforced by a fixed `singleton: "platform"` field with
 * a unique index. There is always exactly one platform bank info record.
 * Use findOneAndUpdate with upsert: true to create or update it.
 */
const platformBankInfoSchema = new mongoose.Schema(
  {
    singleton: {
      type: String,
      default: "platform",
      unique: true,
      immutable: true,
    },
    bankName: {
      type: String,
      required: [true, "Bank name is required"],
      trim: true,
    },
    accountNumber: {
      type: String,
      required: [true, "Account number is required"],
      trim: true,
    },
    accountHolderName: {
      type: String,
      required: [true, "Account holder name is required"],
      trim: true,
    },
    bankCode: {
      type: String,
      trim: true,
      default: "",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const PlatformBankInfo = mongoose.model("PlatformBankInfo", platformBankInfoSchema);
module.exports = PlatformBankInfo;
