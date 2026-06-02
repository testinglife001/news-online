const Bookmark = require("../models/Bookmark");

exports.list = async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.userInfo._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: bookmarks });
  } catch (error) {
    console.error("Bookmark list error:", error);
    res.status(500).json({ message: "Failed to fetch bookmarks" });
  }
};

exports.toggle = async (req, res) => {
  try {
    const { slug, title, kind, image } = req.body;
    if (!slug) return res.status(400).json({ message: "Slug is required" });

    const existing = await Bookmark.findOneAndDelete({
      user: req.userInfo._id,
      slug,
    });

    if (existing) {
      return res.json({ success: true, bookmarked: false, message: "Bookmark removed" });
    }

    await Bookmark.create({
      user: req.userInfo._id,
      slug,
      title: title || "",
      kind: kind || "report",
      image: image || "",
    });

    res.status(201).json({ success: true, bookmarked: true, message: "Bookmarked" });
  } catch (error) {
    console.error("Bookmark toggle error:", error);
    res.status(500).json({ message: "Failed to toggle bookmark" });
  }
};

exports.check = async (req, res) => {
  try {
    const { slug } = req.params;
    const bookmark = await Bookmark.findOne({ user: req.userInfo._id, slug });
    res.json({ success: true, bookmarked: !!bookmark });
  } catch (error) {
    console.error("Bookmark check error:", error);
    res.status(500).json({ message: "Failed to check bookmark" });
  }
};
