const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true },
  description: { type: String },
  image: { url: String, publicId: String },
  icon: { type: String },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    default: null,
  },
  ancestors: [{
    _id: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    name: String,
    slug: String,
  }],
  level: { type: Number, default: 0 },
  path: { type: String }, // slug path e.g. "electronics/computers/laptops"
  productCount: { type: Number, default: 0 },
  seo: {
    metaTitle: String,
    metaDescription: String,
    metaKeywords: [String],
  },
  attributes: [{
    name: { type: String },
    type: { type: String, enum: ["text", "number", "boolean", "select", "multi_select", "color"] },
    required: { type: Boolean, default: false },
    options: [String],
    filterable: { type: Boolean, default: true },
    searchable: { type: Boolean, default: true },
  }],
  taxSettings: {
    taxClass: String,
    taxRate: { type: Number, default: 0 },
    isTaxable: { type: Boolean, default: false },
  },
  shippingSettings: {
    requiresShipping: { type: Boolean, default: true },
    weightUnit: { type: String, enum: ["g", "kg", "lb"], default: "g" },
    flatRate: Number,
    freeShipping: { type: Boolean, default: false },
  },
}, { timestamps: true });

categorySchema.index({ slug: 1 });
categorySchema.index({ parent: 1, sortOrder: 1 });
categorySchema.index({ path: 1 });
categorySchema.index({ level: 1 });

categorySchema.pre("save", async function (next) {
  if (!this.slug && this.name) {
    const slugify = require("slugify");
    this.slug = slugify(this.name, { lower: true, strict: true });

    // Ensure unique slug
    let existing = await this.constructor.findOne({ slug: this.slug, _id: { $ne: this._id } });
    let counter = 1;
    while (existing) {
      this.slug = `${slugify(this.name, { lower: true, strict: true })}-${counter}`;
      existing = await this.constructor.findOne({ slug: this.slug, _id: { $ne: this._id } });
      counter++;
    }
  }

  // Set path from ancestors
  if (this.ancestors && this.ancestors.length > 0) {
    this.path = [...this.ancestors.map(a => a.slug), this.slug].join("/");
  } else {
    this.path = this.slug;
  }

  // Set level from ancestors
  this.level = this.ancestors ? this.ancestors.length : 0;

  next();
});

module.exports = mongoose.model("Category", categorySchema);
