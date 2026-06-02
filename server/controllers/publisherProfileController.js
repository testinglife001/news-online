const PublisherProfile = require("../models/PublisherProfile");

const buildDefaultPublisherPayload = () => ({
  name: process.env.DEFAULT_IMAGE_PUBLISHER || process.env.SITE_NAME || "News Online",
  slug: "site-default",
  organization: process.env.DEFAULT_IMAGE_ORGANIZATION || process.env.SITE_NAME || "News Online",
  websiteUrl: process.env.SITE_URL || "",
  logoUrl: process.env.SITE_LOGO_URL || "",
  copyrightOwner:
    process.env.DEFAULT_IMAGE_COPYRIGHT_OWNER ||
    process.env.DEFAULT_IMAGE_ORGANIZATION ||
    process.env.SITE_NAME ||
    "News Online",
  copyrightUrl: process.env.DEFAULT_IMAGE_COPYRIGHT_URL || process.env.SITE_URL || "",
  licenseName: process.env.DEFAULT_IMAGE_LICENSE_NAME || "All Rights Reserved",
  licenseUrl: process.env.DEFAULT_IMAGE_LICENSE_URL || "",
  description: process.env.SITE_DESCRIPTION || "",
  source: "env-default",
  isActive: true,
});

const ensureDefaultPublisherProfile = async () => {
  const payload = buildDefaultPublisherPayload();
  const profile = await PublisherProfile.findOneAndUpdate(
    { slug: payload.slug },
    { $setOnInsert: payload },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return profile;
};

const serializeProfile = (profile) => {
  const plain = profile.toObject ? profile.toObject() : profile;
  return {
    ...plain,
    id: String(plain._id || plain.id || plain.slug),
  };
};

exports.listPublisherProfiles = async (req, res) => {
  try {
    await ensureDefaultPublisherProfile();
    const profiles = await PublisherProfile.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    res.json({ data: profiles.map((profile) => ({ ...profile, id: String(profile._id) })) });
  } catch (error) {
    console.error("listPublisherProfiles failed", error);
    res.status(500).json({ message: "Failed to load publisher profiles" });
  }
};

exports.getPublisherProfile = async (req, res) => {
  try {
    const profile = await PublisherProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: "Publisher profile not found" });
    res.json({ data: serializeProfile(profile) });
  } catch (error) {
    console.error("getPublisherProfile failed", error);
    res.status(500).json({ message: "Failed to load publisher profile" });
  }
};

exports.createPublisherProfile = async (req, res) => {
  try {
    const profile = await PublisherProfile.create(req.body || {});
    res.status(201).json({ data: serializeProfile(profile) });
  } catch (error) {
    console.error("createPublisherProfile failed", error);
    res.status(500).json({ message: "Failed to create publisher profile" });
  }
};

exports.updatePublisherProfile = async (req, res) => {
  try {
    const profile = await PublisherProfile.findByIdAndUpdate(req.params.id, req.body || {}, {
      new: true,
      runValidators: true,
    });
    if (!profile) return res.status(404).json({ message: "Publisher profile not found" });
    res.json({ data: serializeProfile(profile) });
  } catch (error) {
    console.error("updatePublisherProfile failed", error);
    res.status(500).json({ message: "Failed to update publisher profile" });
  }
};

exports.deletePublisherProfile = async (req, res) => {
  try {
    const profile = await PublisherProfile.findByIdAndDelete(req.params.id);
    if (!profile) return res.status(404).json({ message: "Publisher profile not found" });
    res.status(204).send();
  } catch (error) {
    console.error("deletePublisherProfile failed", error);
    res.status(500).json({ message: "Failed to delete publisher profile" });
  }
};

exports.ensureDefaultPublisherProfile = ensureDefaultPublisherProfile;
