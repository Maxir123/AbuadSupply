const mongoose = require('mongoose');
const { koboField } = require('../core/money');

const withdrawalRequestSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    amount: koboField({ required: true }),
    fee: koboField({ defaultValue: 0 }),
    netAmount: koboField(),

    bankAccountDetails: {
      accountName: { type: String },
      bankName: { type: String },
      accountNumber: { type: String },
      recipientCode: { type: String },
    },

    status: {
      type: String,
      enum: ['pending', 'processing', 'approved', 'paid', 'failed', 'cancelled'],
      default: 'pending',
    },
    paystackTransferId: { type: String },
    adminNotes: { type: String },

    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    processedAt: { type: Date },
    completedAt: { type: Date },
    reference: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

withdrawalRequestSchema.index({ vendorId: 1, status: 1 });
withdrawalRequestSchema.index({ status: 1, createdAt: -1 });
withdrawalRequestSchema.index(
  { reference: 1 },
  { unique: true, partialFilterExpression: { reference: { $type: 'string' } } }
);
withdrawalRequestSchema.index(
  { paystackTransferId: 1 },
  { unique: true, partialFilterExpression: { paystackTransferId: { $type: 'string' } } }
);

module.exports = mongoose.model('WithdrawalRequest', withdrawalRequestSchema);
