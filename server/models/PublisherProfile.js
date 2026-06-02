const mongoose = require("mongoose");

const { Schema } = mongoose;

const PublisherProfileSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, unique: true, index: true },
    organization: { type: String, trim: true, default: "" },
    websiteUrl: { type: String, trim: true, default: "" },
    logoUrl: { type: String, trim: true, default: "" },
    copyrightOwner: { type: String, trim: true, default: "" },
    copyrightUrl: { type: String, trim: true, default: "" },
    licenseName: { type: String, trim: true, default: "" },
    licenseUrl: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, default: "" },
    source: { type: String, trim: true, default: "manual" },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

PublisherProfileSchema.pre("validate", function ensureSlug(next) {
  if (!this.slug && this.name) {
    this.slug = String(this.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  next();
});

module.exports = mongoose.model("PublisherProfile", PublisherProfileSchema);
