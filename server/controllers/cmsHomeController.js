const crypto = require("crypto");
const HomePageConfig = require("../models/HomePageConfig");
const { logCMSAction } = require("./cmsAuditController");
const {
  getPublicCache,
  setPublicCache,
  clearPublicCache,
} = require("../utils/cmsPublicCache");

const validateHomeSection = (section = {}, path = "sections") => {
  const errors = [];
  if (!String(section.title || "").trim()) errors.push(`${path}.title is required`);
  if (!String(section.key || "").trim()) errors.push(`${path}.key is required`);
  if (!String(section.sectionType || "").trim()) errors.push(`${path}.sectionType is required`);
  if (!String(section.layout || "").trim()) errors.push(`${path}.layout is required`);

  if (section.sectionType === "categoryFeed" && !section.category) {
    errors.push(`${path}.category is required for category feed sections`);
  }
  if (section.sectionType === "subCategoryFeed") {
    if (!section.category) errors.push(`${path}.category is required for subcategory feed sections`);
    if (!section.subCategory) errors.push(`${path}.subCategory is required for subcategory feed sections`);
  }
  if (section.sectionType === "tagFeed" && !section.tag) {
    errors.push(`${path}.tag is required for tag feed sections`);
  }
  if (["manualReports", "manualNews", "mixedManual"].includes(section.sectionType) && !(section.items || []).length) {
    errors.push(`${path}.items requires at least one selected report or news item`);
  }
  if (section.sectionType === "newsletter") {
    if (!String(section.newsletter?.heading || "").trim()) errors.push(`${path}.newsletter.heading is required`);
    if (!String(section.newsletter?.description || "").trim()) errors.push(`${path}.newsletter.description is required`);
  }
  if (section.sectionType === "adBanner" && !String(section.ad?.imageUrl || section.title || "").trim()) {
    errors.push(`${path}.ad.imageUrl or title is required for ad banners`);
  }

  return errors;
};

const validateHomeConfig = (config = {}) => {
  const activeSections = (config.sections || []).filter((section) => section.isActive !== false);
  const errors = [];
  if (!activeSections.length) errors.push("At least one active homepage section is required");
  activeSections.forEach((section, index) => {
    errors.push(...validateHomeSection(section, `sections[${index}]`));
  });
  return errors;
};

const rejectVersionConflict = (req, res, config) => {
  const expectedVersion = Number(req.body.expectedVersion ?? req.body.version ?? 0);
  if (!expectedVersion) return false;
  if (expectedVersion !== Number(config.version || 1)) {
    res.status(409).json({
      message: "This homepage draft changed elsewhere. Reload before saving.",
      code: "VERSION_CONFLICT",
      currentVersion: config.version || 1,
      expectedVersion,
    });
    return true;
  }
  return false;
};

const populateHome = (query) =>
  query
    .populate("createdBy", "name email role")
    .populate("updatedBy", "name email role")
    .populate("publishedBy", "name email role")
    .populate("sections.category", "name slug")
    .populate("sections.subCategory", "name slug category")
    .populate("sections.tag", "name slug")
    .populate("sections.items.refId");

const sortSections = (sections = []) =>
  [...sections]
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map((section) => ({
      ...section,
      items: [...(section.items || [])].sort(
        (a, b) => Number(a.order || 0) - Number(b.order || 0)
      ),
    }));

const normalizeHomeConfig = (config) => {
  if (!config) return null;
  const plain = config.toObject ? config.toObject() : config;
  return {
    ...plain,
    sections: sortSections(plain.sections || []),
  };
};

exports.getPublicHomeConfig = async (req, res) => {
  try {
    const cached = getPublicCache("home", "public");
    if (cached) return res.json(cached);

    const config = await populateHome(
      HomePageConfig.findOne({
        status: "published",
        isActive: true,
      })
    ).lean();

    if (!config) {
      const fallback = {
        name: "Fallback Homepage",
        status: "published",
        isActive: true,
        theme: "magazine",
        sections: [],
        globalSettings: {},
      };
      setPublicCache("home", "public", fallback);
      return res.json(fallback);
    }

    const normalized = normalizeHomeConfig(config);
    setPublicCache("home", "public", normalized);
    res.json(normalized);
  } catch (err) {
    console.error("getPublicHomeConfig failed", err);
    res.status(500).json({ message: "Failed to load public homepage config" });
  }
};

exports.getAdminHomeConfigs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const configs = await populateHome(HomePageConfig.find(filter).sort({ updatedAt: -1 }));
    res.json(configs.map(normalizeHomeConfig));
  } catch (err) {
    console.error("getAdminHomeConfigs failed", err);
    res.status(500).json({ message: "Failed to load homepage configs" });
  }
};

exports.getHomeConfig = async (req, res) => {
  try {
    const config = await populateHome(HomePageConfig.findById(req.params.id));
    if (!config) return res.status(404).json({ message: "Homepage config not found" });
    res.json(normalizeHomeConfig(config));
  } catch (err) {
    console.error("getHomeConfig failed", err);
    res.status(500).json({ message: "Failed to load homepage config" });
  }
};

exports.createHomeDraft = async (req, res) => {
  try {
    const config = await HomePageConfig.create({
      name: req.body.name || "Homepage Draft",
      status: "draft",
      isActive: false,
      theme: req.body.theme || "magazine",
      seo: req.body.seo || {},
      globalSettings: req.body.globalSettings || {},
      sections: req.body.sections || [],
      previewToken: crypto.randomUUID(),
      createdBy: req.userInfo?._id || null,
      updatedBy: req.userInfo?._id || null,
    });

    await logCMSAction({
      configType: "home",
      configId: config._id,
      action: "draft_created",
      actor: req.userInfo?._id,
      after: config.toObject(),
    });

    res.status(201).json(normalizeHomeConfig(config));
  } catch (err) {
    console.error("createHomeDraft failed", err);
    res.status(500).json({ message: "Failed to create homepage draft" });
  }
};

exports.updateHomeDraft = async (req, res) => {
  try {
    const config = await HomePageConfig.findById(req.params.id);
    if (!config) return res.status(404).json({ message: "Homepage config not found" });
    if (rejectVersionConflict(req, res, config)) return;
    const before = config.toObject();

    if (config.status === "published" && config.isActive) {
      const draft = await HomePageConfig.create({
        name: req.body.name ?? `${config.name} Draft`,
        status: "draft",
        isActive: false,
        theme: req.body.theme ?? config.theme,
        seo: req.body.seo ?? config.seo,
        globalSettings: req.body.globalSettings ?? config.globalSettings,
        sections: req.body.sections ?? config.sections,
        previewToken: crypto.randomUUID(),
        version: Number(config.version || 1) + 1,
        createdBy: req.userInfo?._id || null,
        updatedBy: req.userInfo?._id || null,
      });
      await logCMSAction({
        configType: "home",
        configId: draft._id,
        action: "restored",
        actor: req.userInfo?._id,
        before,
        after: draft.toObject(),
      });
      const populatedDraft = await populateHome(HomePageConfig.findById(draft._id));
      return res.json(normalizeHomeConfig(populatedDraft));
    }

    config.name = req.body.name ?? config.name;
    config.theme = req.body.theme ?? config.theme;
    config.seo = req.body.seo ?? config.seo;
    config.globalSettings = req.body.globalSettings ?? config.globalSettings;
    config.sections = req.body.sections ?? config.sections;
    config.status = req.body.status === "archived" ? "archived" : "draft";
    config.isActive = false;
    config.updatedBy = req.userInfo?._id || config.updatedBy;
    config.previewToken = config.previewToken || crypto.randomUUID();
    config.version = Number(config.version || 1) + 1;

    await config.save();
    clearPublicCache("home");
    await logCMSAction({
      configType: "home",
      configId: config._id,
      action: "draft_updated",
      actor: req.userInfo?._id,
      before,
      after: config.toObject(),
    });
    const populated = await populateHome(HomePageConfig.findById(config._id));
    res.json(normalizeHomeConfig(populated));
  } catch (err) {
    console.error("updateHomeDraft failed", err);
    res.status(500).json({ message: "Failed to update homepage draft" });
  }
};

exports.getHomePreview = async (req, res) => {
  try {
    const config = await populateHome(HomePageConfig.findById(req.params.id));
    if (!config) return res.status(404).json({ message: "Homepage config not found" });
    res.json({
      ...normalizeHomeConfig(config),
      preview: true,
    });
  } catch (err) {
    console.error("getHomePreview failed", err);
    res.status(500).json({ message: "Failed to load homepage preview" });
  }
};

exports.publishHomeConfig = async (req, res) => {
  try {
    const config = await HomePageConfig.findById(req.params.id);
    if (!config) return res.status(404).json({ message: "Homepage config not found" });
    if (rejectVersionConflict(req, res, config)) return;
    const before = config.toObject();

    const validationErrors = validateHomeConfig(config);
    if (validationErrors.length) {
      return res.status(400).json({
        message: "Homepage config is not valid for publishing",
        errors: validationErrors,
      });
    }

    const oldPublished = await HomePageConfig.find({
      _id: { $ne: config._id },
      status: "published",
      isActive: true,
    });

    await HomePageConfig.updateMany(
      { _id: { $in: oldPublished.map((item) => item._id) } },
      { $set: { isActive: false, status: "archived" } }
    );

    await Promise.all(
      oldPublished.map((item) =>
        logCMSAction({
          configType: "home",
          configId: item._id,
          action: "archived",
          actor: req.userInfo?._id,
          before: item.toObject(),
          after: { ...item.toObject(), status: "archived", isActive: false },
        })
      )
    );

    config.status = "published";
    config.isActive = true;
    config.publishedAt = new Date();
    config.publishedBy = req.userInfo?._id || null;
    config.updatedBy = req.userInfo?._id || config.updatedBy;
    config.previewToken = config.previewToken || crypto.randomUUID();
    config.version = Number(config.version || 1) + 1;

    await config.save();
    await logCMSAction({
      configType: "home",
      configId: config._id,
      action: "published",
      actor: req.userInfo?._id,
      before,
      after: config.toObject(),
    });
    clearPublicCache("home");
    const populated = await populateHome(HomePageConfig.findById(config._id));
    res.json(normalizeHomeConfig(populated));
  } catch (err) {
    console.error("publishHomeConfig failed", err);
    res.status(500).json({ message: "Failed to publish homepage config" });
  }
};

exports.restoreHomeConfig = async (req, res) => {
  try {
    const source = await HomePageConfig.findById(req.params.id);
    if (!source) return res.status(404).json({ message: "Homepage config not found" });

    const draft = await HomePageConfig.create({
      name: `${source.name} Restored Draft`,
      status: "draft",
      isActive: false,
      theme: source.theme,
      seo: source.seo,
      globalSettings: source.globalSettings,
      sections: source.sections,
      previewToken: crypto.randomUUID(),
      version: Number(source.version || 1) + 1,
      createdBy: req.userInfo?._id || null,
      updatedBy: req.userInfo?._id || null,
    });

    await logCMSAction({
      configType: "home",
      configId: draft._id,
      action: "restored",
      actor: req.userInfo?._id,
      before: source.toObject(),
      after: draft.toObject(),
    });
    clearPublicCache("home");

    const populated = await populateHome(HomePageConfig.findById(draft._id));
    res.status(201).json(normalizeHomeConfig(populated));
  } catch (err) {
    console.error("restoreHomeConfig failed", err);
    res.status(500).json({ message: "Failed to restore homepage config" });
  }
};
