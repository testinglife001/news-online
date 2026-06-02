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
const User = require("../models/User");
const Comment = require("../models/Comment");
const MediaAsset = require("../models/MediaAsset");
const Redirect = require("../models/Redirect");
const SiteSetting = require("../models/SiteSetting");
const Newsletter = require("../models/Newsletter");
const PublisherProfile = require("../models/PublisherProfile");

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

const bodyFor = (item) => `
  <p>${item.summary}</p>
  <p>Editors are tracking the wider impact, with local teams collecting reaction, data, and expert analysis.</p>
  <p>This demo story is seeded for CMS, homepage, dashboard, and editor testing.</p>
`;

const blocksFor = (summary) => [
  {
    id: crypto.randomUUID(),
    type: "paragraph",
    content: `<p>${summary}</p>`,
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

const usersData = [
  { name: "Admin User", email: "admin@newsdemo.com", password: "Demo@12345", role: "admin", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80" },
  { name: "Sarah Chen", email: "sarah@newsdemo.com", password: "Demo@12345", role: "author", image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80", category: "Technology" },
  { name: "James Okonkwo", email: "james@newsdemo.com", password: "Demo@12345", role: "author", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80", category: "World" },
  { name: "Maria Silva", email: "maria@newsdemo.com", password: "Demo@12345", role: "author", image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80", category: "Culture" },
  { name: "Demo Reader", email: "reader@example.com", password: "Demo@12345", role: "user", image: "" },
];

const reportSeeds = [
  {
    title: "Global Leaders Agree New Climate Finance Framework",
    subtitle: "Negotiators say the package will accelerate adaptation spending in vulnerable regions.",
    summary: "A new finance framework aims to unlock faster funding for climate adaptation and clean infrastructure.",
    category: "World", subCategory: "Climate",
    tags: ["Breaking", "Climate", "Analysis"],
    authorEmail: "james@newsdemo.com",
    location: "Geneva, Switzerland", imageId: "photo-1500530855697-b586d89ba3ee",
    isBreaking: true, isHero: true, isTopStory: true, views: 28410, savedCount: 1240,
  },
  {
    title: "Election Officials Expand Digital Transparency Tools",
    subtitle: "Public dashboards will track turnout, disputes, and certification progress.",
    summary: "Election offices are investing in real-time transparency tools ahead of a high-stakes voting cycle.",
    category: "Politics", subCategory: "Elections",
    tags: ["Elections", "Analysis"],
    authorEmail: "james@newsdemo.com",
    location: "Washington, DC", imageId: "photo-1495020689067-958852a7765e",
    isTopStory: true, views: 21190, savedCount: 890,
  },
  {
    title: "Markets Rally As Inflation Data Cools",
    subtitle: "Analysts warn that borrowing costs may still remain elevated through the next quarter.",
    summary: "Equities climbed after new figures suggested inflation pressure is easing across major sectors.",
    category: "Business", subCategory: "Markets",
    tags: ["Economy", "Breaking"],
    authorEmail: "sarah@newsdemo.com",
    location: "New York, NY", imageId: "photo-1520607162513-77705c0f0d4a",
    isBreaking: true, isTopStory: true, views: 19840, savedCount: 760,
  },
  {
    title: "AI Safety Labs Publish Shared Testing Standard",
    subtitle: "The framework focuses on model evaluation, audit records, and incident disclosure.",
    summary: "Major labs and universities have released a common testing standard for high-impact AI systems.",
    category: "Technology", subCategory: "AI",
    tags: ["AI", "Explainer"],
    authorEmail: "sarah@newsdemo.com",
    location: "San Francisco, CA", imageId: "photo-1518779578993-ec3579fee39f",
    isTopStory: true, views: 24770, savedCount: 1850,
  },
  {
    title: "Independent Cinemas Find New Audiences With Local Festivals",
    subtitle: "Community-led programming is bringing younger audiences back to small theaters.",
    summary: "A wave of local film festivals is helping independent cinemas rebuild audiences and sponsorship.",
    category: "Culture", subCategory: "Film",
    tags: ["Opinion"],
    authorEmail: "maria@newsdemo.com",
    location: "London, UK", imageId: "photo-1485846234645-a62644f84728",
    views: 9240, savedCount: 520,
  },
  {
    title: "Cricket Boards Trial Short-Format Development League",
    subtitle: "The competition is designed to give emerging players more international exposure.",
    summary: "A new short-format cricket league will test broadcast-friendly schedules and player development models.",
    category: "Sport", subCategory: "Cricket",
    tags: ["Analysis"],
    authorEmail: "maria@newsdemo.com",
    location: "Dhaka, Bangladesh", imageId: "photo-1531415074968-036ba1b575da",
    views: 15120, savedCount: 680,
  },
];

const newsSeeds = [
  {
    title: "Live: Coastal Storm Warning Extended Overnight",
    summary: "Emergency officials have extended storm warnings and opened additional shelters.",
    category: "World", subCategory: "Climate",
    tags: ["Breaking", "Live"],
    imageId: "photo-1500534314209-a25ddb2bd429",
    isLive: true, location: "Miami, FL",
    authorName: "James Okonkwo", authorRole: "Senior Correspondent",
  },
  {
    title: "Central Bank Holds Rate As Growth Forecast Improves",
    summary: "Policy makers signaled caution despite stronger growth and lower energy prices.",
    category: "Business", subCategory: "Economy",
    tags: ["Economy"],
    imageId: "photo-1554224155-6726b3ff858f",
    location: "Frankfurt, Germany",
    authorName: "Sarah Chen", authorRole: "Economics Editor",
  },
  {
    title: "Security Researchers Warn Of New Phishing Toolkit",
    summary: "The toolkit can mimic common workplace login flows and bypass some legacy filters.",
    category: "Technology", subCategory: "Cybersecurity",
    tags: ["AI", "Explainer"],
    imageId: "photo-1550751827-4bd374c3f58b",
    location: "San Francisco, CA",
    authorName: "Sarah Chen", authorRole: "Technology Reporter",
  },
  {
    title: "Football Federation Confirms Expanded Youth Tournament",
    summary: "The competition will add more regional qualifying rounds next season.",
    category: "Sport", subCategory: "Football",
    tags: ["Breaking"],
    imageId: "photo-1431324155629-1a6deb1dec8d",
    location: "Rio de Janeiro, Brazil",
    authorName: "Maria Silva", authorRole: "Sports Correspondent",
  },
];

const commentsData = [
  { articleSlug: "global-leaders-agree-new-climate-finance-framework", author: "EcoWatch Reader", email: "eco@example.com", text: "This is exactly the kind of multilateral action we need. But the real test will be in the disbursement and accountability mechanisms. Hope to see a follow-up piece tracking the actual fund distribution.", status: "approved" },
  { articleSlug: "global-leaders-agree-new-climate-finance-framework", author: "PolicyNerd42", email: "policy@example.com", text: "The $100B target has been promised before. What's different this time? The independent auditing requirement seems promising but enforcement remains unclear.", status: "approved" },
  { articleSlug: "ai-safety-labs-publish-shared-testing-standard", author: "TechEthicsProf", email: "ethics@example.com", text: "As an AI ethics researcher, this is encouraging but voluntary standards without regulatory teeth have limited impact. Would love to see a comparison with the EU AI Act requirements.", status: "approved" },
  { articleSlug: "markets-rally-as-inflation-data-cools", author: "InvestorMike", email: "investor@example.com", text: "Good news but I'm not celebrating yet. Core services inflation is still sticky. The Fed will need to see at least 3 more months of this trend before cutting rates.", status: "pending" },
  { articleSlug: "independent-cinemas-find-new-audiences-with-local-festivals", author: "FilmBuff99", email: "film@example.com", text: "Our local indie cinema in Portland started a monthly short film night and it's been packed every time. Great to see this trend covered!", status: "approved" },
  { articleSlug: "cricket-boards-trial-short-format-development-league", author: "CricketFanatic", email: "cricket@example.com", text: "T10 is great for broadcast but I worry about the impact on first-class cricket development. Young players need red-ball experience too.", status: "pending" },
];

const mediaAssetsData = [
  { url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80", filename: "climate-summit-negotiations.jpg", mimeType: "image/jpeg", size: 284000, width: 1400, height: 933, alt: "Climate summit negotiation hall with delegates at roundtable", caption: "Global climate summit negotiators in session at Geneva Conference Center", credit: "Markus Spiske / Unsplash", tags: ["climate", "summit", "diplomacy"] },
  { url: "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1400&q=80", filename: "voters-electronic-polling.jpg", mimeType: "image/jpeg", size: 312000, width: 1400, height: 933, alt: "Voters using electronic voting machines at polling station", caption: "Voters casting ballots at electronic polling station during elections", credit: "Element5 Digital / Unsplash", tags: ["elections", "voting", "democracy"] },
  { url: "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1400&q=80", filename: "stock-market-trading-floor.jpg", mimeType: "image/jpeg", size: 256000, width: 1400, height: 933, alt: "Trading floor with green market data screens", caption: "Stock exchange trading floor with real-time market data displays", credit: "M. B. M. / Unsplash", tags: ["markets", "finance", "trading"] },
  { url: "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=1400&q=80", filename: "ai-neural-network-visualization.jpg", mimeType: "image/jpeg", size: 198000, width: 1400, height: 933, alt: "Abstract visualization of AI neural network connections", caption: "Neural network visualization representing artificial intelligence processing layers", credit: "Alex Knight / Unsplash", tags: ["AI", "technology", "neural-network"] },
  { url: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1400&q=80", filename: "independent-cinema-night.jpg", mimeType: "image/jpeg", size: 345000, width: 1400, height: 933, alt: "Night view of vintage cinema marquee lighting up the street", caption: "Historic independent cinema marquee glowing at dusk", credit: "Jahnelle Saunders / Unsplash", tags: ["cinema", "culture", "arts"] },
  { url: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1400&q=80", filename: "cricket-stadium-day-match.jpg", mimeType: "image/jpeg", size: 278000, width: 1400, height: 933, alt: "Cricket pitch with players in white uniforms on a sunny day", caption: "Cricket match in progress at a stadium during golden hour", credit: "Usman Yousaf / Unsplash", tags: ["cricket", "sports", "stadium"] },
];

const redirectsData = [
  { from: "/old-climate-report", to: "/reports/global-leaders-agree-new-climate-finance-framework", statusCode: 301, description: "Old climate article redirect to new climate finance piece", isActive: true },
  { from: "/tech/ai-safety-2025", to: "/reports/ai-safety-labs-publish-shared-testing-standard", statusCode: 301, description: "Archived AI safety page redirect to latest standard", isActive: true },
  { from: "/about-us", to: "/about", statusCode: 302, description: "Temporary redirect from old about URL", isActive: true },
];

const newsletterData = [
  { email: "alice@example.com", name: "Alice Johnson", status: "subscribed", source: "homepage" },
  { email: "bob@example.com", name: "Bob Martinez", status: "subscribed", source: "article" },
  { email: "carol@example.com", name: "Carol Kim", status: "subscribed", source: "popup" },
];

const siteSettingData = {
  siteName: "News Online",
  siteTagline: "Your trusted source for breaking news, in-depth reports, and analysis",
  siteLogo: "https://images.unsplash.com/photo-1504711434969-e33886168d8c?auto=format&fit=crop&w=200&q=80",
  siteFavicon: "https://images.unsplash.com/photo-1504711434969-e33886168d8c?auto=format&fit=crop&w=32&q=80",
  contactEmail: "contact@newsdemo.com",
  socialTwitter: "https://twitter.com/newsdemo",
  socialFacebook: "https://facebook.com/newsdemo",
  socialLinkedIn: "https://linkedin.com/company/newsdemo",
  socialYouTube: "https://youtube.com/@newsdemo",
  socialInstagram: "https://instagram.com/newsdemo",
  gaId: "G-XXXXXXXXXX",
  defaultMetaDescription: "News Online — Your trusted source for breaking news, in-depth reports, and analysis on world events, politics, business, technology, culture, and sport.",
  defaultOgImage: "https://images.unsplash.com/photo-1504711434969-e33886168d8c?auto=format&fit=crop&w=1200&q=80",
  twitterHandle: "@newsdemo",
  aboutContent: "<p>News Online is an independent digital news platform delivering timely, accurate, and insightful coverage of global events. Our editorial team comprises experienced journalists across five continents, covering politics, business, technology, culture, and sport.</p><p>Founded in 2024, we are committed to journalistic integrity, fact-based reporting, and serving our readers with the context they need to understand an increasingly complex world.</p>",
  footerCopyright: "\u00a9 2026 News Online. All rights reserved.",
  language: "en",
  timezone: "UTC",
};

const publisherProfileData = {
  name: "News Online Editorial Team",
  slug: "news-online-editorial-team",
  organization: "News Online Media",
  websiteUrl: "https://newsdemo.com",
  logoUrl: "https://images.unsplash.com/photo-1504711434969-e33886168d8c?auto=format&fit=crop&w=200&q=80",
  copyrightOwner: "News Online Media Inc.",
  copyrightUrl: "https://newsdemo.com/copyright",
  licenseName: "Creative Commons Attribution-NonCommercial 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
  description: "Independent digital news platform delivering timely, accurate, and insightful coverage of global events.",
  email: "publisher@newsdemo.com",
  source: "manual",
  isActive: true,
};

/* ───── helpers ───── */

const upsertUsers = async () => {
  const byEmail = {};
  for (const u of usersData) {
    let user = await User.findOne({ email: u.email });
    if (user) {
      user.name = u.name;
      user.role = u.role;
      user.image = u.image || "";
      user.category = u.category || "";
      await user.save();
    } else {
      user = await User.create(u);
    }
    byEmail[u.email] = user;
  }
  return byEmail;
};

const upsertTaxonomy = async () => {
  const categories = {};
  const subCategories = {};

  for (const [name, subs] of taxonomy) {
    const slug = toSlug(name);
    let category = await Category.findOne({ $or: [{ slug }, { name }] });
    if (category) {
      category.name = name; category.slug = slug;
      category = await category.save();
    } else {
      category = await Category.create({ name, slug });
    }
    categories[name] = category;

    for (const subName of subs) {
      const subSlug = toSlug(subName);
      let subCategory = await SubCategory.findOne({ category: category._id, $or: [{ slug: subSlug }, { name: subName }] });
      if (subCategory) {
        subCategory.name = subName; subCategory.slug = subSlug; subCategory.category = category._id;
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
      tag.name = name; tag.slug = slug;
      tag = await tag.save();
    } else {
      tag = await Tag.create({ name, slug });
    }
    tags[name] = tag;
  }

  return { categories, subCategories, tags };
};

const upsertReports = async ({ categories, subCategories, tags, users }) => {
  const reports = [];
  for (const seed of reportSeeds) {
    const slug = toSlug(seed.title);
    const heroImage = image(seed.imageId, seed.title);
    const tagIds = seed.tags.map((name) => tags[name]?._id).filter(Boolean);
    const authorUser = Object.values(users).find((u) => u.email === seed.authorEmail);
    const payload = {
      title: seed.title, subtitle: seed.subtitle, slug,
      summary: seed.summary,
      body: bodyFor(seed),
      richText: bodyFor(seed),
      blocks: blocksFor(seed.summary),
      heroImage, inlineImages: [], multiImages: [],
      hashtags: [],
      location: seed.location, readingTime: 3,
      isBreaking: !!seed.isBreaking, isHero: !!seed.isHero, isTopStory: !!seed.isTopStory,
      isLive: false, liveUpdates: [],
      category: categories[seed.category]._id,
      subCategory: subCategories[`${seed.category}:${seed.subCategory}`]?._id,
      tags: tagIds, topics: [],
      relatedStories: [],
      views: seed.views, savedCount: seed.savedCount || 0,
      status: "published",
      publishedAt: new Date(), publishDate: new Date(),
      author: authorUser?._id,
      seo: {
        metaTitle: seed.title, metaDescription: seed.summary,
        focusKeyword: seed.tags[0] || "",
        keywords: seed.tags, ogImage: heroImage.url,
        canonicalUrl: `https://newsdemo.com/reports/${slug}`,
        schemaType: "Report", articleSection: seed.category,
      },
    };

    const report = await Report.findOneAndUpdate(
      { slug }, payload,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    reports.push(report);
  }
  return reports;
};

const upsertNews = async ({ categories, subCategories, users }) => {
  const newsItems = [];
  for (const seed of newsSeeds) {
    const slug = toSlug(seed.title);
    const heroImage = image(seed.imageId, seed.title);
    const authorUser = Object.values(users).find((u) => u.name === seed.authorName);
    const payload = {
      title: seed.title, slug, subtitle: seed.summary, summary: seed.summary,
      body: bodyFor(seed),
      heroImage, inlineImages: [],
      location: seed.location, readingTime: 2,
      isLive: !!seed.isLive,
      liveUpdates: seed.isLive
        ? [
            { time: "2 hours ago", content: "Storm upgraded to Category 2. Wind speeds reaching 110 mph." },
            { time: "1 hour ago", content: "Mandatory evacuation ordered for Zones A and B. 15 shelters now open." },
          ]
        : [],
      status: "published",
      publishedAt: new Date(),
      category: categories[seed.category]._id,
      subCategory: subCategories[`${seed.category}:${seed.subCategory}`]?._id,
      tags: seed.tags,
      author: { name: seed.authorName, role: seed.authorRole, bio: `${seed.authorName} covers ${seed.category.toLowerCase()} stories.`, avatar: authorUser?.image || "" },
      views: 7000 + Math.floor(Math.random() * 6000), savedCount: Math.floor(Math.random() * 500),
      seo: {
        metaTitle: seed.title, metaDescription: seed.summary,
        keywords: seed.tags, ogImage: heroImage.url,
      },
    };

    const news = await News.findOneAndUpdate(
      { slug }, payload,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    newsItems.push(news);
  }
  return newsItems;
};

const upsertBreaking = async () => {
  const breakingSlugs = [
    "live-coastal-storm-warning-extended-overnight",
    "markets-rally-as-inflation-data-cools",
    "ai-safety-labs-publish-shared-testing-standard",
    "election-officials-expand-digital-transparency-tools",
  ];
  for (const [index, slug] of breakingSlugs.entries()) {
    const news = await News.findOne({ slug });
    await BreakingNews.findOneAndUpdate(
      { slug },
      {
        title: news?.title || slug.replace(/-/g, " "),
        slug,
        isLive: index === 0,
        priority: breakingSlugs.length - index,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const upsertComments = async ({ reports }) => {
  const slugMap = {};
  for (const r of reports) slugMap[r.slug] = r;

  for (const c of commentsData) {
    const report = slugMap[c.articleSlug];
    if (!report) continue;
    await Comment.findOneAndUpdate(
      { article: report._id, email: c.email, text: c.text },
      {
        article: report._id, articleSlug: c.articleSlug, articleTitle: report.title,
        author: c.author, email: c.email, text: c.text, status: c.status,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const upsertMediaAssets = async ({ users }) => {
  const adminUser = Object.values(users).find((u) => u.role === "admin");
  for (const asset of mediaAssetsData) {
    await MediaAsset.findOneAndUpdate(
      { url: asset.url },
      { ...asset, createdBy: adminUser?._id, usageCount: 1 },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const upsertRedirects = async () => {
  for (const r of redirectsData) {
    await Redirect.findOneAndUpdate(
      { from: r.from },
      r,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const upsertSettings = async () => {
  const existing = await SiteSetting.findOne();
  if (existing) {
    Object.assign(existing, siteSettingData);
    await existing.save();
  } else {
    await SiteSetting.create(siteSettingData);
  }
};

const upsertNewsletter = async () => {
  for (const sub of newsletterData) {
    await Newsletter.findOneAndUpdate(
      { email: sub.email },
      { ...sub, subscribedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
};

const upsertPublisherProfile = async () => {
  await PublisherProfile.findOneAndUpdate(
    { slug: publisherProfileData.slug },
    publisherProfileData,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const publishDemoNavigation = async ({ categories, subCategories, tags }) => {
  await NavigationConfig.updateMany(
    { location: "header", status: "published", isActive: true, name: { $ne: "Demo Header Navigation" } },
    { $set: { isActive: false, status: "archived" } }
  );

  const items = taxonomy.slice(0, 6).map(([name, subs], index) => ({
    label: name, type: "category",
    category: categories[name]._id, order: index, visible: true,
    children: subs.slice(0, 3).map((subName, childIndex) => ({
      label: subName, type: "subcategory",
      category: categories[name]._id,
      subCategory: subCategories[`${name}:${subName}`]?._id,
      order: childIndex, visible: true,
    })),
  }));

  items.push({
    label: "AI", type: "tag", tag: tags.AI._id,
    order: 6, visible: true, badgeText: "Hot", badgeTone: "hot",
  });

  return NavigationConfig.findOneAndUpdate(
    { name: "Demo Header Navigation", location: "header" },
    {
      name: "Demo Header Navigation", location: "header",
      status: "published", isActive: true, items,
      settings: { showLogo: true, showSearch: true, showAuthLinks: true, sticky: true, maxDepth: 2 },
      previewToken: crypto.randomUUID(), publishedAt: new Date(), version: 1,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const publishDemoHome = async ({ categories, tags, reports, newsItems }) => {
  await HomePageConfig.updateMany(
    { status: "published", isActive: true, name: { $ne: "Demo Homepage" } },
    { $set: { isActive: false, status: "archived" } }
  );

  const sections = [
    { title: "Lead Story", key: "lead-story", sectionType: "hero", layout: "hero-large", order: 0, limit: 4, isActive: true },
    { title: "Breaking Now", key: "breaking-now", sectionType: "breaking", layout: "compact-strip", order: 1, limit: 6, isActive: true },
    { title: "Top Stories", key: "top-stories", sectionType: "topStories", layout: "grid-3", order: 2, limit: 6, isActive: true },
    { title: "World Climate Desk", key: "world-climate", sectionType: "categoryFeed", layout: "grid-2", order: 3, limit: 4, isActive: true, category: categories.World._id },
    { title: "AI Watch", key: "ai-watch", sectionType: "tagFeed", layout: "carousel", order: 4, limit: 6, isActive: true, tag: tags.AI._id },
    {
      title: "Editor Picks", key: "editor-picks", sectionType: "mixedManual", layout: "grid-3", order: 5, limit: 6, isActive: true,
      items: [
        ...reports.slice(0, 3).map((report, index) => ({ refType: "Report", refId: report._id, order: index, isPinned: index === 0 })),
        ...newsItems.slice(0, 2).map((news, index) => ({ refType: "News", refId: news._id, order: index + 3, isPinned: false })),
      ],
    },
    { title: "Daily Brief Newsletter", key: "daily-brief", sectionType: "newsletter", layout: "banner", order: 6, limit: 1, isActive: true,
      newsletter: { heading: "Get the Daily Brief", description: "A concise morning briefing of the stories shaping policy, business, technology, culture, and sport.", buttonLabel: "Subscribe", actionUrl: "/newsletter" } },
    { title: "Sponsored: Global Media Forum", key: "media-forum-ad", sectionType: "adBanner", layout: "banner", order: 7, limit: 1, isActive: true,
      ad: { imageUrl: image("photo-1515169067865-5387ec356754", "Global Media Forum").url, linkUrl: "/sponsored/global-media-forum", alt: "Global Media Forum", sponsorName: "Demo Sponsor" } },
  ];

  return HomePageConfig.findOneAndUpdate(
    { name: "Demo Homepage" },
    {
      name: "Demo Homepage", status: "published", isActive: true, theme: "magazine", sections,
      globalSettings: { showBreakingTicker: true, showStickyCategoryBar: true, showNewsletterPopup: false, maxHomepageItems: 48 },
      seo: { title: "Demo News Portal", description: "Editorial demo homepage powered by CMS configuration.", keywords: ["news", "cms", "demo"] },
      previewToken: crypto.randomUUID(), publishedAt: new Date(), version: 1,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

/* ───── main ───── */

const run = async () => {
  if (!mongoUri) throw new Error("MONGO_URI is missing in server/.env");
  await mongoose.connect(mongoUri);

  console.log("Seeding users...");
  const users = await upsertUsers();

  console.log("Seeding taxonomy (categories, subcategories, tags)...");
  const refs = await upsertTaxonomy();

  console.log("Seeding reports...");
  const reports = await upsertReports({ ...refs, users });

  console.log("Seeding news articles...");
  const newsItems = await upsertNews({ ...refs, users });

  console.log("Seeding breaking news...");
  await upsertBreaking();

  console.log("Seeding comments...");
  await upsertComments({ reports });

  console.log("Seeding media assets...");
  await upsertMediaAssets({ users });

  console.log("Seeding redirects...");
  await upsertRedirects();

  console.log("Seeding site settings...");
  await upsertSettings();

  console.log("Seeding newsletter subscribers...");
  await upsertNewsletter();

  console.log("Seeding publisher profile...");
  await upsertPublisherProfile();

  console.log("Seeding navigation...");
  const nav = await publishDemoNavigation(refs);

  console.log("Seeding homepage configuration...");
  const home = await publishDemoHome({ ...refs, reports, newsItems });

  console.log("\n=== Seed Complete ===");
  console.log({
    users: Object.keys(users).length,
    categories: Object.keys(refs.categories).length,
    subCategories: Object.keys(refs.subCategories).length,
    tags: Object.keys(refs.tags).length,
    reports: reports.length,
    news: newsItems.length,
    comments: commentsData.length,
    mediaAssets: mediaAssetsData.length,
    redirects: redirectsData.length,
    newsletter: newsletterData.length,
    navigation: nav._id.toString(),
    home: home._id.toString(),
  });
  console.log("\nLogin: admin@newsdemo.com / Demo@12345 at http://localhost:5173");

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Seed failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
