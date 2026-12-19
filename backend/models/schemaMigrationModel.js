const mongoose = require('mongoose');

const schemaMigrationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    description: { type: String },
    stats: { type: mongoose.Schema.Types.Mixed },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SchemaMigration', schemaMigrationSchema);
