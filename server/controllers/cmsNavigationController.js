const crypto = require("crypto");
const NavigationConfig = require("../models/NavigationConfig");
const { logCMSAction } = require("./cmsAuditController");
const {
  getPublicCache,
  setPublicCache,
  clearPublicCache,
} = require("../utils/cmsPublicCache");

const validateNavItem = (item = {}, path = "items") => {
  const errors = [];
  if (!String(item.label || "").trim()) errors.push(`${path}.label is required`);

  if (item.type === "custom" && !String(item.url || "").trim()) {
    errors.push(`${path}.url is required for custom links`);
  }
  if (item.type === "page" && !String(item.pageKey || "").trim()) {
    errors.push(`${path}.pageKey is required for page links`);
  }
  if (item.type === "category" && !item.category) {
    errors.push(`${path}.category is required for category links`);
  }
  if (item.type === "subcategory") {
    if (!item.category) errors.push(`${path}.category is required for subcategory links`);
    if (!item.subCategory) errors.push(`${path}.subCategory is required for subcategory links`);
  }
  if (item.type === "tag" && !item.tag) {
    errors.push(`${path}.tag is required for tag links`);
  }

  (item.children || []).forEach((child, index) => {
    errors.push(...validateNavItem(child, `${path}.children[${index}]`));
  });

  return errors;
};

const validateNavigationConfig = (config = {}) => {
  const visibleItems = (config.items || []).filter((item) => item.visible !== false);
  const errors = [];
  if (!visibleItems.length) errors.push("At least one visible navigation item is required");
  visibleItems.forEach((item, index) => {
    errors.push(...validateNavItem(item, `items[${index}]`));
  });
  return errors;
};

const rejectVersionConflict = (req, res, config) => {
  const expectedVersion = Number(req.body.expectedVersion ?? req.body.version ?? 0);
  if (!expectedVersion) return false;
  if (expectedVersion !== Number(config.version || 1)) {
    res.status(409).json({
      message: "This navigation draft changed elsewhere. Reload before saving.",
      code: "VERSION_CONFLICT",
      currentVersion: config.version || 1,
      expectedVersion,
    });
    return true;
  }
  return false;
};

const populateNavigation = (query) =>
  query
    .populate("createdBy", "name email role")
    .populate("updatedBy", "name email role")
    .populate("publishedBy", "name email role")
    .populate("items.category", "name slug")
    .populate("items.subCategory", "name slug category")
    .populate("items.tag", "name slug")
    .populate("items.children.category", "name slug")
    .populate("items.children.subCategory", "name slug category")
    .populate("items.children.tag", "name slug");

const sortItems = (items = []) =>
  [...items]
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map((item) => ({
      ...item,
      children: sortItems(item.children || []),
    }));

const normalizeNavConfig = (config) => {
  if (!config) return null;
  const plain = config.toObject ? config.toObject() : config;
  return {
    ...plain,
    items: sortItems(plain.items || []),
  };
};

exports.getPublicNavigation = async (req, res) => {
  try {
    const location = req.query.location || "header";
    const cached = getPublicCache("navigation", location);
    if (cached) return res.json(cached);

    const config = await populateNavigation(
      NavigationConfig.findOne({
        location,
        status: "published",
        isActive: true,
      })
    ).lean();

    if (!config) {
      const fallback = {
        name: "Fallback Navigation",
        location,
        status: "published",
        isActive: true,
        items: [],
        settings: {},
      };
      setPublicCache("navigation", location, fallback);
      return res.json(fallback);
    }

    const normalized = normalizeNavConfig(config);
    setPublicCache("navigation", location, normalized);
    res.json(normalized);
  } catch (err) {
    console.error("getPublicNavigation failed", err);
    res.status(500).json({ message: "Failed to load public navigation" });
  }
};

exports.getAdminNavigationConfigs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.location) filter.location = req.query.location;
    if (req.query.status) filter.status = req.query.status;

    const configs = await populateNavigation(
      NavigationConfig.find(filter).sort({ updatedAt: -1 })
    );

    res.json(configs.map(normalizeNavConfig));
  } catch (err) {
    console.error("getAdminNavigationConfigs failed", err);
    res.status(500).json({ message: "Failed to load navigation configs" });
  }
};

exports.getNavigationConfig = async (req, res) => {
  try {
    const config = await populateNavigation(NavigationConfig.findById(req.params.id));
    if (!config) return res.status(404).json({ message: "Navigation config not found" });
    res.json(normalizeNavConfig(config));
  } catch (err) {
    console.error("getNavigationConfig failed", err);
    res.status(500).json({ message: "Failed to load navigation config" });
  }
};

exports.createNavigationDraft = async (req, res) => {
  try {
    const config = await NavigationConfig.create({
      name: req.body.name || "Navigation Draft",
      location: req.body.location || "header",
      status: "draft",
      isActive: false,
      items: req.body.items || [],
      settings: req.body.settings || {},
      previewToken: crypto.randomUUID(),
      createdBy: req.userInfo?._id || null,
      updatedBy: req.userInfo?._id || null,
    });

    await logCMSAction({
      configType: "navigation",
      configId: config._id,
      action: "draft_created",
      actor: req.userInfo?._id,
      after: config.toObject(),
    });

    res.status(201).json(normalizeNavConfig(config));
  } catch (err) {
    console.error("createNavigationDraft failed", err);
    res.status(500).json({ message: "Failed to create navigation draft" });
  }
};

exports.updateNavigationDraft = async (req, res) => {
  try {
    const config = await NavigationConfig.findById(req.params.id);
    if (!config) return res.status(404).json({ message: "Navigation config not found" });
    if (rejectVersionConflict(req, res, config)) return;
    const before = config.toObject();

    if (config.status === "published" && config.isActive) {
      const draft = await NavigationConfig.create({
        name: req.body.name ?? `${config.name} Draft`,
        location: req.body.location ?? config.location,
        status: "draft",
        isActive: false,
        items: req.body.items ?? config.items,
        settings: req.body.settings ?? config.settings,
        previewToken: crypto.randomUUID(),
        version: Number(config.version || 1) + 1,
        createdBy: req.userInfo?._id || null,
        updatedBy: req.userInfo?._id || null,
      });
      await logCMSAction({
        configType: "navigation",
        configId: draft._id,
        action: "restored",
        actor: req.userInfo?._id,
        before,
        after: draft.toObject(),
      });
      const populatedDraft = await populateNavigation(NavigationConfig.findById(draft._id));
      return res.json(normalizeNavConfig(populatedDraft));
    }

    config.name = req.body.name ?? config.name;
    config.location = req.body.location ?? config.location;
    config.items = req.body.items ?? config.items;
    config.settings = req.body.settings ?? config.settings;
    config.status = req.body.status === "archived" ? "archived" : "draft";
    config.isActive = false;
    config.updatedBy = req.userInfo?._id || config.updatedBy;
    config.previewToken = config.previewToken || crypto.randomUUID();
    config.version = Number(config.version || 1) + 1;

    await config.save();
    clearPublicCache("navigation");
    await logCMSAction({
      configType: "navigation",
      configId: config._id,
      action: "draft_updated",
      actor: req.userInfo?._id,
      before,
      after: config.toObject(),
    });
    const populated = await populateNavigation(NavigationConfig.findById(config._id));
    res.json(normalizeNavConfig(populated));
  } catch (err) {
    console.error("updateNavigationDraft failed", err);
    res.status(500).json({ message: "Failed to update navigation draft" });
  }
};

exports.getNavigationPreview = async (req, res) => {
  try {
    const config = await populateNavigation(NavigationConfig.findById(req.params.id));
    if (!config) return res.status(404).json({ message: "Navigation config not found" });
    res.json({
      ...normalizeNavConfig(config),
      preview: true,
    });
  } catch (err) {
    console.error("getNavigationPreview failed", err);
    res.status(500).json({ message: "Failed to load navigation preview" });
  }
};

exports.publishNavigationConfig = async (req, res) => {
  try {
    const config = await NavigationConfig.findById(req.params.id);
    if (!config) return res.status(404).json({ message: "Navigation config not found" });
    if (rejectVersionConflict(req, res, config)) return;
    const before = config.toObject();

    const validationErrors = validateNavigationConfig(config);
    if (validationErrors.length) {
      return res.status(400).json({
        message: "Navigation config is not valid for publishing",
        errors: validationErrors,
      });
    }

    const oldPublished = await NavigationConfig.find({
      _id: { $ne: config._id },
      location: config.location,
      status: "published",
      isActive: true,
    });

    await NavigationConfig.updateMany(
      { _id: { $in: oldPublished.map((item) => item._id) } },
      { $set: { isActive: false, status: "archived" } }
    );

    await Promise.all(
      oldPublished.map((item) =>
        logCMSAction({
          configType: "navigation",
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
      configType: "navigation",
      configId: config._id,
      action: "published",
      actor: req.userInfo?._id,
      before,
      after: config.toObject(),
    });
    clearPublicCache("navigation");
    const populated = await populateNavigation(NavigationConfig.findById(config._id));
    res.json(normalizeNavConfig(populated));
  } catch (err) {
    console.error("publishNavigationConfig failed", err);
    res.status(500).json({ message: "Failed to publish navigation config" });
  }
};

exports.restoreNavigationConfig = async (req, res) => {
  try {
    const source = await NavigationConfig.findById(req.params.id);
    if (!source) return res.status(404).json({ message: "Navigation config not found" });

    const draft = await NavigationConfig.create({
      name: `${source.name} Restored Draft`,
      location: source.location,
      status: "draft",
      isActive: false,
      items: source.items,
      settings: source.settings,
      previewToken: crypto.randomUUID(),
      version: Number(source.version || 1) + 1,
      createdBy: req.userInfo?._id || null,
      updatedBy: req.userInfo?._id || null,
    });

    await logCMSAction({
      configType: "navigation",
      configId: draft._id,
      action: "restored",
      actor: req.userInfo?._id,
      before: source.toObject(),
      after: draft.toObject(),
    });
    clearPublicCache("navigation");

    const populated = await populateNavigation(NavigationConfig.findById(draft._id));
    res.status(201).json(normalizeNavConfig(populated));
  } catch (err) {
    console.error("restoreNavigationConfig failed", err);
    res.status(500).json({ message: "Failed to restore navigation config" });
  }
};
