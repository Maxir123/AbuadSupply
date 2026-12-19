const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

counterSchema.statics.nextSequence = async function nextSequence(name, session = null) {
  const opts = { upsert: true, new: true };
  if (session) opts.session = session;
  const doc = await this.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    opts
  );
  return doc.seq;
};

module.exports = mongoose.model('Counter', counterSchema);
