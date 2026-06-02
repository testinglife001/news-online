require("dotenv").config({ path: `${__dirname}/../.env` });

const crypto = require("crypto");
const mongoose = require("mongoose");
const slugify = require("slugify");

const Category = require("../models/Category");
const SubCategory = require("../models/SubCategory");
const Tag = require("../models/Tag");
const Report = require("../models/Report");
const News = require("../models/News");
const BreakingNews = require("../models/BreakingNews");
const NavigationConfig = require("../models/NavigationConfig");
const HomePageConfig = require("../models/HomePageConfig");

const mongoUri = process.env.MONGO_URI;

const toSlug = (value) => slugify(value || "untitled", { lower: true, strict: true });

const image = (id, caption) => ({
  id: crypto.randomUUID(),
  url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`,
  caption,
  credit: "Unsplash",
  alt: caption,
});

const taxonomy = [
  ["World", ["Diplomacy", "Conflict", "Climate"]],
  ["Politics", ["Elections", "Policy", "Government"]],
  ["Business", ["Markets", "Economy", "Startups"]],
  ["Technology", ["AI", "Cybersecurity", "Consumer Tech"]],
  ["Culture", ["Arts", "Film", "Lifestyle"]],
  ["Sport", ["Football", "Cricket", "Olympics"]],
];

const tagNames = ["Breaking", "Analysis", "Opinion", "Climate", "Economy", "AI", "Elections", "Live", "Explainer"];

const reportSeeds = [
  {
    title: "Global Leaders Agree New Climate Finance Framework",
    subtitle: "Negotiators say the package will accelerate adaptation spending in vulnerable regions.",
    summary: "A new finance framework aims to unlock faster funding for climate adaptation and clean infrastructure.",
    category: "World",
    subCategory: "Climate",
    tags: ["Breaking", "Climate", "Analysis"],
    location: "Global",
    imageId: "photo-1500530855697-b586d89ba3ee",
    isBreaking: true,
    isHero: true,
    isTopStory: true,
    views: 28410,
  },
  {
    title: "Election Officials Expand Digital Transparency Tools",
    subtitle: "Public dashboards will track turnout, disputes, and certification progress.",
    summary: "Election offices are investing in real-time transparency tools ahead of a high-stakes voting cycle.",
    category: "Politics",
    subCategory: "Elections",
    tags: ["Elections", "Analysis"],
    location: "Washington",
    imageId: "photo-1495020689067-958852a7765e",
    isTopStory: true,
    views: 21190,
  },
  {
    title: "Markets Rally As Inflation Data Cools",
    subtitle: "Analysts warn that borrowing costs may still remain elevated through the next quarter.",
    summary: "Equities climbed after new figures suggested inflation pressure is easing across major sectors.",
    category: "Business",
    subCategory: "Markets",
    tags: ["Economy", "Breaking"],
    location: "New York",
    imageId: "photo-1520607162513-77705c0f0d4a",
    isBreaking: true,
    isTopStory: true,
    views: 19840,
  },
  {
    title: "AI Safety Labs Publish Shared Testing Standard",
    subtitle: "The framework focuses on model evaluation, audit records, and incident disclosure.",
    summary: "Major labs and universities have released a common testing standard for high-impact AI systems.",
    category: "Technology",
    subCategory: "AI",
    tags: ["AI", "Explainer"],
    location: "San Francisco",
    imageId: "photo-1518779578993-ec3579fee39f",
    isTopStory: true,
    views: 24770,
  },
  {
    title: "Independent Cinemas Find New Audiences With Local Festivals",
    subtitle: "Community-led programming is bringing younger audiences back to small theaters.",
    summary: "A wave of local film festivals is helping independent cinemas rebuild audiences and sponsorship.",
    category: "Culture",
    subCategory: "Film",
    tags: ["Opinion"],
    location: "London",
    imageId: "photo-1485846234645-a62644f84728",
    views: 9240,
  },
  {
    title: "Cricket Boards Trial Short-Format Development League",
    subtitle: "The competition is designed to give emerging players more international exposure.",
    summary: "A new short-format cricket league will test broadcast-friendly schedules and player development models.",
    category: "Sport",
    subCategory: "Cricket",
    tags: ["Analysis"],
    location: "Dhaka",
    imageId: "photo-1531415074968-036ba1b575da",
    views: 15120,
  },
];

const newsSeeds = [
  {
    title: "Live: Coastal Storm Warning Extended Overnight",
    summary: "Emergency officials have extended storm warnings and opened additional shelters.",
    category: "World",
    subCategory: "Climate",
    tags: ["Breaking", "Live"],
    imageId: "photo-1500534314209-a25ddb2bd429",
    isLive: true,
  },
  {
    title: "Central Bank Holds Rate As Growth Forecast Improves",
    summary: "Policy makers signaled caution despite stronger growth and lower energy prices.",
    category: "Business",
    subCategory: "Economy",
    tags: ["Economy"],
    imageId: "photo-1554224155-6726b3ff858f",
  },
  {
    title: "Security Researchers Warn Of New Phishing Toolkit",
    summary: "The toolkit can mimic common workplace login flows and bypass some legacy filters.",
    category: "Technology",
    subCategory: "Cybersecurity",
    tags: ["AI", "Explainer"],
    imageId: "photo-1550751827-4bd374c3f58b",
  },
  {
    title: "Football Federation Confirms Expanded Youth Tournament",
    summary: "The competition will add more regional qualifying rounds next season.",
    category: "Sport",
    subCategory: "Football",
    tags: ["Breaking"],
    imageId: "photo-1431324155629-1a6deb1dec8d",
  },
];

const bodyFor = (item) => `
  <p>${item.summary}</p>
  <p>Editors are tracking the wider impact, with local teams collecting reaction, data, and expert analysis.</p>
  <p>This demo story is seeded for CMS, homepage, dashboard, and editor testing.</p>
`;

const blocksFor = (item) => [
  {
    id: crypto.randomUUID(),
    type: "paragraph",
    content: `<p>${item.summary}</p>`,
    inlineImages: [],
    multiImages: [],
  },
  {
    id: crypto.randomUUID(),
    type: "quote",
    content: "<blockquote>Verified context and clear sourcing remain central to this newsroom workflow.</blockquote>",
    inlineImages: [],
    multiImages: [],
  },
];

const upsertTaxonomy = async () => {
  const categories = {};
  const subCategories = {};

  for (const [name, subs] of taxonomy) {
    const slug = toSlug(name);
    let category = await Category.findOne({ $or: [{ slug }, { name }] });
    if (category) {
      category.name = name;
      category.slug = slug;
      category = await category.save();
    } else {
      category = await Category.create({ name, slug });
    }
    categories[name] = category;

    for (const subName of subs) {
      const subSlug = toSlug(subName);
      let subCategory = await SubCategory.findOne({
        category: category._id,
        $or: [{ slug: subSlug }, { name: subName }],
      });
      if (subCategory) {
        subCategory.name = subName;
        subCategory.slug = subSlug;
        subCategory.category = category._id;
        subCategory = await subCategory.save();
      } else {
        subCategory = await SubCategory.create({ name: subName, slug: subSlug, category: category._id });
      }
      subCategories[`${name}:${subName}`] = subCategory;
    }
  }

  const tags = {};
  for (const name of tagNames) {
    const slug = toSlug(name);
    let tag = await Tag.findOne({ $or: [{ slug }, { name }] });
    if (tag) {
      tag.name = name;
      tag.slug = slug;
      tag = await tag.save();
    } else {
      tag = await Tag.create({ name, slug });
    }
    tags[name] = tag;
  }

  return { categories, subCategories, tags };
};

const upsertReports = async ({ categories, subCategories, tags }) => {
  const reports = [];
  for (const seed of reportSeeds) {
    const slug = toSlug(seed.title);
    const heroImage = image(seed.imageId, seed.title);
    const tagIds = seed.tags.map((name) => tags[name]?._id).filter(Boolean);
    const payload = {
      ...seed,
      slug,
      body: bodyFor(seed),
      richText: bodyFor(seed),
      blocks: blocksFor(seed),
      heroImage,
      category: categories[seed.category]._id,
      subCategory: subCategories[`${seed.category}:${seed.subCategory}`]?._id,
      tags: tagIds,
      status: "published",
      publishedAt: new Date(),
      publishDate: new Date(),
      readingTime: 3,
      seo: {
        metaTitle: seed.title,
        metaDescription: seed.summary,
        keywords: seed.tags,
        ogImage: heroImage.url,
      },
    };
    delete payload.imageId;

    const report = await Report.findOneAndUpdate(
      { slug },
      payload,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    reports.push(report);
  }
  return reports;
};

const upsertNews = async ({ categories, subCategories }) => {
  const newsItems = [];
  for (const seed of newsSeeds) {
    const slug = toSlug(seed.title);
    const heroImage = image(seed.imageId, seed.title);
    const payload = {
      title: seed.title,
      slug,
      subtitle: seed.summary,
      summary: seed.summary,
      body: bodyFor(seed),
      heroImage,
      inlineImages: [],
      location: "News Desk",
      readingTime: 2,
      isLive: !!seed.isLive,
      liveUpdates: seed.isLive ? [{ time: "Now", content: seed.summary }] : [],
      status: "published",
      publishedAt: new Date(),
      category: categories[seed.category]._id,
      subCategory: subCategories[`${seed.category}:${seed.subCategory}`]?._id,
      tags: seed.tags,
      author: { name: "Demo News Desk", role: "editorial" },
      views: 7000 + Math.floor(Math.random() * 6000),
      seo: {
        metaTitle: seed.title,
        metaDescription: seed.summary,
        keywords: seed.tags,
        ogImage: heroImage.url,
      },
    };

    const news = await News.findOneAndUpdate(
      { slug },
      payload,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    newsItems.push(news);
  }
  return newsItems;
};

const upsertBreaking = async () => {
  const items = [
    "Live: Coastal storm warning extended overnight",
    "Markets rally after cooler inflation data",
    "AI safety labs publish shared testing standard",
    "Election officials expand digital transparency tools",
  ];

  for (const [index, title] of items.entries()) {
    await BreakingNews.findOneAndUpdate(
      { slug: toSlug(title) },
      {
        title,
        slug: toSlug(title),
        isLive: index === 0,
        priority: items.length - index,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const publishDemoNavigation = async ({ categories, subCategories, tags }) => {
  await NavigationConfig.updateMany(
    { location: "header", status: "published", isActive: true, name: { $ne: "Demo Header Navigation" } },
    { $set: { isActive: false, status: "archived" } }
  );

  const items = taxonomy.slice(0, 6).map(([name, subs], index) => ({
    label: name,
    type: "category",
    category: categories[name]._id,
    order: index,
    visible: true,
    children: subs.slice(0, 3).map((subName, childIndex) => ({
      label: subName,
      type: "subcategory",
      category: categories[name]._id,
      subCategory: subCategories[`${name}:${subName}`]?._id,
      order: childIndex,
      visible: true,
    })),
  }));

  items.push({
    label: "AI",
    type: "tag",
    tag: tags.AI._id,
    order: 6,
    visible: true,
    badgeText: "Hot",
    badgeTone: "hot",
  });

  return NavigationConfig.findOneAndUpdate(
    { name: "Demo Header Navigation", location: "header" },
    {
      name: "Demo Header Navigation",
      location: "header",
      status: "published",
      isActive: true,
      items,
      settings: { showLogo: true, showSearch: true, showAuthLinks: true, sticky: true, maxDepth: 2 },
      previewToken: crypto.randomUUID(),
      publishedAt: new Date(),
      version: 1,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const publishDemoHome = async ({ categories, subCategories, tags, reports, newsItems }) => {
  await HomePageConfig.updateMany(
    { status: "published", isActive: true, name: { $ne: "Demo Homepage" } },
    { $set: { isActive: false, status: "archived" } }
  );

  const sections = [
    { title: "Lead Story", key: "lead-story", sectionType: "hero", layout: "hero-large", order: 0, limit: 4, isActive: true },
    { title: "Breaking Now", key: "breaking-now", sectionType: "breaking", layout: "compact-strip", order: 1, limit: 6, isActive: true },
    { title: "Top Stories", key: "top-stories", sectionType: "topStories", layout: "grid-3", order: 2, limit: 6, isActive: true },
    {
      title: "World Climate Desk",
      key: "world-climate",
      sectionType: "categoryFeed",
      layout: "grid-2",
      order: 3,
      limit: 4,
      isActive: true,
      category: categories.World._id,
    },
    {
      title: "AI Watch",
      key: "ai-watch",
      sectionType: "tagFeed",
      layout: "carousel",
      order: 4,
      limit: 6,
      isActive: true,
      tag: tags.AI._id,
    },
    {
      title: "Editor Picks",
      key: "editor-picks",
      sectionType: "mixedManual",
      layout: "grid-3",
      order: 5,
      limit: 6,
      isActive: true,
      items: [
        ...reports.slice(0, 3).map((report, index) => ({ refType: "Report", refId: report._id, order: index, isPinned: index === 0 })),
        ...newsItems.slice(0, 2).map((news, index) => ({ refType: "News", refId: news._id, order: index + 3, isPinned: false })),
      ],
    },
    {
      title: "Daily Brief Newsletter",
      key: "daily-brief",
      sectionType: "newsletter",
      layout: "banner",
      order: 6,
      limit: 1,
      isActive: true,
      newsletter: {
        heading: "Get the Daily Brief",
        description: "A concise morning briefing of the stories shaping policy, business, technology, culture, and sport.",
        buttonLabel: "Subscribe",
        actionUrl: "/newsletter",
      },
    },
    {
      title: "Sponsored: Global Media Forum",
      key: "media-forum-ad",
      sectionType: "adBanner",
      layout: "banner",
      order: 7,
      limit: 1,
      isActive: true,
      ad: {
        imageUrl: image("photo-1515169067865-5387ec356754", "Global Media Forum").url,
        linkUrl: "/sponsored/global-media-forum",
        alt: "Global Media Forum",
        sponsorName: "Demo Sponsor",
      },
    },
  ];

  return HomePageConfig.findOneAndUpdate(
    { name: "Demo Homepage" },
    {
      name: "Demo Homepage",
      status: "published",
      isActive: true,
      theme: "magazine",
      sections,
      globalSettings: {
        showBreakingTicker: true,
        showStickyCategoryBar: true,
        showNewsletterPopup: false,
        maxHomepageItems: 48,
      },
      seo: {
        title: "Demo News Portal",
        description: "Editorial demo homepage powered by CMS configuration.",
        keywords: ["news", "cms", "demo"],
      },
      previewToken: crypto.randomUUID(),
      publishedAt: new Date(),
      version: 1,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const run = async () => {
  if (!mongoUri) throw new Error("MONGO_URI is missing in server/.env");
  await mongoose.connect(mongoUri);

  const refs = await upsertTaxonomy();
  const reports = await upsertReports(refs);
  const newsItems = await upsertNews(refs);
  await upsertBreaking();
  const nav = await publishDemoNavigation(refs);
  const home = await publishDemoHome({ ...refs, reports, newsItems });

  console.log("Editorial demo seed complete", {
    categories: Object.keys(refs.categories).length,
    subCategories: Object.keys(refs.subCategories).length,
    tags: Object.keys(refs.tags).length,
    reports: reports.length,
    news: newsItems.length,
    navigation: nav._id.toString(),
    home: home._id.toString(),
  });

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Editorial demo seed failed", error);
  await mongoose.disconnect();
  process.exit(1);
});
