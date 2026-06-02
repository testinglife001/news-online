require("dotenv").config({ path: `${__dirname}/../.env` });

const crypto = require("crypto");
const mongoose = require("mongoose");
const NavigationConfig = require("../models/NavigationConfig");
const HomePageConfig = require("../models/HomePageConfig");

const mongoUri = process.env.MONGO_URI;

const defaultNavItems = [
  { label: "Home", type: "page", pageKey: "home", url: "/", order: 0, visible: true },
  { label: "World", type: "custom", url: "/world", order: 1, visible: true },
  { label: "Business", type: "custom", url: "/business", order: 2, visible: true },
  { label: "Technology", type: "custom", url: "/technology", order: 3, visible: true },
  { label: "Culture", type: "custom", url: "/culture", order: 4, visible: true },
];

const defaultHomeSections = [
  {
    title: "Hero Story",
    key: "hero",
    sectionType: "hero",
    layout: "hero-large",
    order: 0,
    limit: 1,
    isActive: true,
  },
  {
    title: "Breaking News",
    key: "breaking",
    sectionType: "breaking",
    layout: "compact-strip",
    order: 1,
    limit: 5,
    isActive: true,
  },
  {
    title: "Top Stories",
    key: "top-stories",
    sectionType: "topStories",
    layout: "grid-3",
    order: 2,
    limit: 6,
    isActive: true,
  },
];

const ensureNavigationConfig = async () => {
  const existing = await NavigationConfig.findOne({ location: "header", status: "published", isActive: true });
  if (existing) return { config: existing, action: "existing-live" };

  const defaultConfig = await NavigationConfig.findOne({
    location: "header",
    name: "Default Header Navigation",
    status: { $ne: "archived" },
  });

  if (defaultConfig) {
    defaultConfig.status = "published";
    defaultConfig.isActive = true;
    defaultConfig.items = defaultConfig.items?.length ? defaultConfig.items : defaultNavItems;
    defaultConfig.settings = {
      showLogo: true,
      showSearch: true,
      showAuthLinks: true,
      sticky: true,
      maxDepth: 2,
      ...(defaultConfig.settings || {}),
    };
    defaultConfig.previewToken = defaultConfig.previewToken || crypto.randomUUID();
    defaultConfig.publishedAt = defaultConfig.publishedAt || new Date();
    await defaultConfig.save();
    return { config: defaultConfig, action: "updated-default" };
  }

  const created = await NavigationConfig.create({
    name: "Default Header Navigation",
    location: "header",
    status: "published",
    isActive: true,
    items: defaultNavItems,
    settings: {
      showLogo: true,
      showSearch: true,
      showAuthLinks: true,
      sticky: true,
      maxDepth: 2,
    },
    previewToken: crypto.randomUUID(),
    publishedAt: new Date(),
  });
  return { config: created, action: "created" };
};

const ensureHomePageConfig = async () => {
  const existing = await HomePageConfig.findOne({ status: "published", isActive: true });
  if (existing) return { config: existing, action: "existing-live" };

  const defaultConfig = await HomePageConfig.findOne({
    name: "Default Homepage",
    status: { $ne: "archived" },
  });

  if (defaultConfig) {
    defaultConfig.status = "published";
    defaultConfig.isActive = true;
    defaultConfig.theme = defaultConfig.theme || "magazine";
    defaultConfig.sections = defaultConfig.sections?.length ? defaultConfig.sections : defaultHomeSections;
    defaultConfig.globalSettings = {
      showBreakingTicker: true,
      showStickyCategoryBar: true,
      showNewsletterPopup: false,
      maxHomepageItems: 48,
      ...(defaultConfig.globalSettings || {}),
    };
    defaultConfig.previewToken = defaultConfig.previewToken || crypto.randomUUID();
    defaultConfig.publishedAt = defaultConfig.publishedAt || new Date();
    await defaultConfig.save();
    return { config: defaultConfig, action: "updated-default" };
  }

  const created = await HomePageConfig.create({
    name: "Default Homepage",
    status: "published",
    isActive: true,
    theme: "magazine",
    sections: defaultHomeSections,
    globalSettings: {
      showBreakingTicker: true,
      showStickyCategoryBar: true,
      showNewsletterPopup: false,
      maxHomepageItems: 48,
    },
    previewToken: crypto.randomUUID(),
    publishedAt: new Date(),
  });
  return { config: created, action: "created" };
};

const run = async () => {
  if (!mongoUri) {
    throw new Error("MONGO_URI is missing in server/.env");
  }

  await mongoose.connect(mongoUri);
  const [navigation, home] = await Promise.all([
    ensureNavigationConfig(),
    ensureHomePageConfig(),
  ]);

  console.log("CMS config seed complete", {
    navigation: {
      id: navigation.config._id.toString(),
      action: navigation.action,
    },
    home: {
      id: home.config._id.toString(),
      action: home.action,
    },
  });

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("CMS config seed failed", error);
  await mongoose.disconnect();
  process.exit(1);
});
