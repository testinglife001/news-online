const MediaAsset = require("../models/MediaAsset");

exports.listMediaAssets = async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const mimeType = String(req.query.mimeType || "").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));
    const sortField = req.query.sort || "updatedAt";
    const sortDir = req.query.order === "asc" ? 1 : -1;

    const filter = {};
    if (q) {
      filter.$or = [
        { url: new RegExp(q, "i") },
        { filename: new RegExp(q, "i") },
        { alt: new RegExp(q, "i") },
        { caption: new RegExp(q, "i") },
        { tags: new RegExp(q, "i") },
      ];
    }
    if (mimeType) {
      filter.mimeType = new RegExp(mimeType, "i");
    }

    const [assets, total] = await Promise.all([
      MediaAsset.find(filter)
        .sort({ [sortField]: sortDir })
        .skip((page - 1) * limit)
        .limit(limit),
      MediaAsset.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: assets,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.createMediaAsset = async (req, res, next) => {
  try {
    const asset = await MediaAsset.findOneAndUpdate(
      { url: req.body.url },
      {
        $set: {
          publicId: req.body.publicId,
          filename: req.body.filename,
          mimeType: req.body.mimeType,
          size: req.body.size,
          width: req.body.width,
          height: req.body.height,
          alt: req.body.alt,
          caption: req.body.caption,
          credit: req.body.credit,
          sourceUrl: req.body.sourceUrl,
          license: req.body.license,
          focalPoint: req.body.focalPoint || "center",
          cropX: req.body.cropX,
          cropY: req.body.cropY,
          zoom: req.body.zoom,
          rotate: req.body.rotate,
          displayWidth: req.body.displayWidth,
          aspectRatio: req.body.aspectRatio,
          tags: Array.isArray(req.body.tags) ? req.body.tags : [],
          createdBy: req.userInfo?._id,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(asset);
  } catch (error) {
    next(error);
  }
};

exports.updateMediaAsset = async (req, res, next) => {
  try {
    const asset = await MediaAsset.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!asset) return res.status(404).json({ message: "Media asset not found" });
    res.json(asset);
  } catch (error) {
    next(error);
  }
};

exports.removeMediaAsset = async (req, res, next) => {
  try {
    const asset = await MediaAsset.findByIdAndDelete(req.params.id);
    if (!asset) return res.status(404).json({ message: "Media asset not found" });
    res.json({ success: true, message: "Media asset deleted" });
  } catch (error) {
    next(error);
  }
};

exports.getMediaAsset = async (req, res, next) => {
  try {
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Media asset not found" });
    res.json(asset);
  } catch (error) {
    next(error);
  }
};

exports.bulkUpdateSeo = async (req, res, next) => {
  try {
    const { ids, fields } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: "Asset IDs array is required" });
    }
    if (!fields || typeof fields !== "object") {
      return res.status(400).json({ success: false, message: "SEO fields object is required" });
    }
    const allowed = ["alt", "caption", "credit", "sourceUrl", "license", "tags"];
    const update = {};
    for (const key of allowed) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: "No valid SEO fields to update" });
    }
    const result = await MediaAsset.updateMany({ _id: { $in: ids } }, { $set: update });
    res.json({
      success: true,
      matched: result.matchedCount,
      modified: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

exports.mediaStats = async (req, res, next) => {
  try {
    const [total, images, videos, other] = await Promise.all([
      MediaAsset.countDocuments(),
      MediaAsset.countDocuments({ mimeType: /^image\// }),
      MediaAsset.countDocuments({ mimeType: /^video\// }),
      MediaAsset.countDocuments({ mimeType: { $not: /^(image|video)\// } }),
    ]);
    res.json({ success: true, data: { total, images, videos, other } });
  } catch (error) {
    next(error);
  }
};
