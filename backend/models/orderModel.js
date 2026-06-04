const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  items: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },

      name: {
        type: String,
        required: true,
      },

      quantity: {
        type: Number,
        required: true,
      },

      price: {
        type: Number,
        required: true,
      },
    },
  ],

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Vendor",
    required: true,
  },

  // UPDATED SHIPPING ADDRESS
  shippingAddress: {
    deliveryType: {
      type: String,
      enum: ["campus", "external"],
      required: true,
    },

    fullName: {
      type: String,
      required: true,
    },

    // CAMPUS DELIVERY FIELDS
    hostelName: {
      type: String,
      required: function () {
        return this.deliveryType === "campus";
      },
    },

    roomNumber: {
      type: String,
      required: function () {
        return this.deliveryType === "campus";
      },
    },

    phoneNumber: {
      type: String,
      required: function () {
        return this.deliveryType === "campus";
      },
    },

    // EXTERNAL DELIVERY FIELDS
    address: {
      type: String,
      required: function () {
        return this.deliveryType === "external";
      },
    },

    city: {
      type: String,
      required: function () {
        return this.deliveryType === "external";
      },
    },

    postalCode: {
      type: String,
      required: function () {
        return this.deliveryType === "external";
      },
    },

    country: {
      type: String,
      required: function () {
        return this.deliveryType === "external";
      },
    },
  },

  totalPrice: {
    type: Number,
    required: true,
  },

  status: {
    type: String,
    enum: [
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
      "Processing refund",
      "refund_approved",
      "refund_rejected",
    ],
    default: "processing",
  },

  paymentInfo: {
    transactionId: {
      type: String,
    },

    status: {
      type: String,
      enum: ["Pending", "Completed", "Failed"],
      default: "Pending",
    },

    method: {
      type: String,
    },
  },

  isPaid: {
    type: Boolean,
    default: false,
  },

  paidAt: {
    type: Date,
  },

  deliveredAt: {
    type: Date,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});
orderSchema.index({ vendorId: 1 });
orderSchema.index({ vendorId: 1, status: 1 });
orderSchema.index({ createdAt: -1 });
module.exports = mongoose.model("Order", orderSchema);