const User = require("../models/User");
const { ensureDefaultPublisherProfile } = require("./publisherProfileController");

exports.getEditorProfiles = async (req, res) => {
  try {
    const authors = await User.find({ role: { $in: ["admin", "author"] } })
      .select("name email role image category createdAt updatedAt")
      .sort({ name: 1 })
      .lean();

    const authorProfiles = authors.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      image: user.image || "",
      category: user.category || "",
      source: "user-record",
    }));

    const publisher = await ensureDefaultPublisherProfile();
    const publisherProfile = {
      id: String(publisher._id),
      name: publisher.name,
      organization: publisher.organization,
      copyrightOwner: publisher.copyrightOwner,
      copyrightUrl: publisher.copyrightUrl,
      licenseName: publisher.licenseName,
      licenseUrl: publisher.licenseUrl,
      websiteUrl: publisher.websiteUrl,
      logoUrl: publisher.logoUrl,
      source: publisher.source || "site-default",
    };
    const currentUser = req.userInfo
      ? {
          id: String(req.userInfo._id),
          name: req.userInfo.name,
          email: req.userInfo.email,
          role: req.userInfo.role,
          image: req.userInfo.image || "",
          category: req.userInfo.category || "",
        }
      : null;

    res.json({
      authors: authorProfiles,
      publishers: [publisherProfile],
      defaults: {
        authorProfileId: currentUser?.id || authorProfiles[0]?.id || "",
        publisherProfileId: publisherProfile.id,
      },
      currentUser,
    });
  } catch (error) {
    console.error("getEditorProfiles failed", error);
    res.status(500).json({
      message: "Failed to load editor profiles",
    });
  }
};
