require("dotenv").config({ path: `${__dirname}/../.env` });
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const slugify = require("slugify");

// Import Models
const User = require("../models/User");
const Category = require("../models/Category");
const SubCategory = require("../models/SubCategory");
const Tag = require("../models/Tag");
const Report = require("../models/Report");
const News = require("../models/News");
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

const run = async () => {
  if (!mongoUri) {
    console.error("❌ MONGO_URI is missing in server/.env");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("🚀 Connected to MongoDB...");

  // 1. Seed Users
  console.log("👥 Seeding Users...");
  const users = [
    {
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop",
    },
    {
      name: "Author Jane",
      email: "author@example.com",
      password: "password123",
      role: "author",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
    },
  ];

  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) {
      await User.create(u);
      console.log(`   ✅ Created ${u.role}: ${u.email}`);
    } else {
      console.log(`   ℹ️ User ${u.email} already exists`);
    }
  }

  const adminUser = await User.findOne({ email: "admin@example.com" });
  const authorUser = await User.findOne({ email: "author@example.com" });

  // 2. Seed Taxonomy
  console.log("🏷️ Seeding Taxonomy (Categories, SubCategories, Tags)...");
  const taxonomy = [
    ["Technology", ["Artificial Intelligence", "Cybersecurity", "Software Engineering"]],
    ["World", ["Global Politics", "Environment", "Diplomacy"]],
    ["Science", ["Space", "Biology", "Physics"]],
  ];

  const categories = {};
  const subCategories = {};
  for (const [catName, subs] of taxonomy) {
    const cat = await Category.findOneAndUpdate(
      { name: catName },
      { name: catName, slug: toSlug(catName) },
      { upsert: true, new: true }
    );
    categories[catName] = cat;

    for (const subName of subs) {
      const sub = await SubCategory.findOneAndUpdate(
        { name: subName, category: cat._id },
        { name: subName, slug: toSlug(subName), category: cat._id },
        { upsert: true, new: true }
      );
      subCategories[`${catName}:${subName}`] = sub;
    }
  }

  const tagNames = ["Breaking", "Deep Dive", "Live", "Exclusive", "Must Read"];
  const tags = {};
  for (const tagName of tagNames) {
    const tag = await Tag.findOneAndUpdate(
      { name: tagName },
      { name: tagName, slug: toSlug(tagName) },
      { upsert: true, new: true }
    );
    tags[tagName] = tag;
  }

  // 3. Seed Content (News & Reports)
  console.log("📝 Seeding News and Reports with different statuses...");

  const contentSeeds = [
    {
      type: "Report",
      title: "The Future of Quantum Computing in 2026",
      status: "published",
      category: "Technology",
      subCategory: "Software Engineering",
      tags: ["Deep Dive", "Must Read"],
      imageId: "photo-1635070041078-e363dbe005cb",
      isHero: true,
      author: adminUser._id,
    },
    {
      type: "News",
      title: "Live: Mars Rover Discoveries",
      status: "published",
      category: "Science",
      subCategory: "Space",
      tags: ["Breaking", "Live"],
      imageId: "photo-1614728894747-a83421e2b9c9",
      isLive: true,
    },
    {
      type: "Report",
      title: "Global Climate Accord: A Detailed Analysis",
      status: "approved",
      category: "World",
      subCategory: "Environment",
      tags: ["Exclusive"],
      imageId: "photo-1470071459604-3b5ec3a7fe05",
      author: authorUser._id,
    },
    {
      type: "News",
      title: "New Security Protocol for AI Labs",
      status: "editing",
      category: "Technology",
      subCategory: "Cybersecurity",
      tags: ["Exclusive"],
      imageId: "photo-1550751827-4bd374c3f58b",
      author: authorUser._id,
    },
    {
      type: "Report",
      title: "The Hidden World of Micro-Organisms",
      status: "draft",
      category: "Science",
      subCategory: "Biology",
      tags: ["Must Read"],
      imageId: "photo-1576086213369-97a306d36557",
      author: authorUser._id,
    },
    {
      type: "News",
      title: "Discarded Story about Obsolete Tech",
      status: "drop",
      category: "Technology",
      subCategory: "Software Engineering",
      tags: ["Deep Dive"],
      imageId: "photo-1518770660439-4636190af475",
      author: adminUser._id,
    },
  ];

  const bodyContent = (title) => `
    <p>This is a detailed demo for <strong>${title}</strong>.</p>
    <p>It includes rich HTML content to test the CMS and public interface rendering capabilities of the News Online portal.</p>
    <p>Key highlights include real-time status tracking, RBAC-based editing, and high-quality imagery.</p>
  `;

  for (const seed of contentSeeds) {
    const slug = toSlug(seed.title);
    const heroImage = image(seed.imageId, seed.title);
    const tagIds = seed.tags.map(t => tags[t]._id);

    if (seed.type === "Report") {
      await Report.findOneAndUpdate(
        { slug },
        {
          title: seed.title,
          slug,
          summary: `Summary for ${seed.title}`,
          body: bodyContent(seed.title),
          richText: bodyContent(seed.title),
          blocks: [{ id: crypto.randomUUID(), type: "paragraph", content: bodyContent(seed.title), inlineImages: [], multiImages: [] }],
          status: seed.status,
          category: categories[seed.category]._id,
          subCategory: subCategories[`${seed.category}:${seed.subCategory}`]._id,
          tags: tagIds,
          heroImage,
          author: seed.author,
          isHero: !!seed.isHero,
          publishedAt: seed.status === "published" ? new Date() : null,
          publishDate: seed.status === "published" ? new Date() : null,
          readingTime: 5,
        },
        { upsert: true }
      );
    } else {
      await News.findOneAndUpdate(
        { slug },
        {
          title: seed.title,
          slug,
          subtitle: `Subtitle for ${seed.title}`,
          summary: `Summary for ${seed.title}`,
          body: bodyContent(seed.title),
          status: seed.status,
          category: categories[seed.category]._id,
          subCategory: subCategories[`${seed.category}:${seed.subCategory}`]._id,
          tags: seed.tags, // News model uses string tags based on previous reading
          heroImage,
          author: { name: seed.author === adminUser._id ? "Admin" : "Jane", role: seed.author === adminUser._id ? "admin" : "author" },
          isLive: !!seed.isLive,
          liveUpdates: seed.isLive ? [{ time: "Now", content: "Latest discovery from Mars!" }] : [],
          publishedAt: seed.status === "published" ? new Date() : null,
        },
        { upsert: true }
      );
    }
    console.log(`   ✅ Seeded ${seed.type}: ${seed.title} [Status: ${seed.status}]`);
  }

  // 4. Initialize Navigation and Homepage Config
  console.log("⚙️ Configuring Navigation and Homepage...");
  
  await NavigationConfig.findOneAndUpdate(
    { location: "header", isActive: true },
    {
      name: "Main Header",
      location: "header",
      status: "published",
      isActive: true,
      items: Object.keys(categories).map((name, i) => ({
        label: name,
        type: "category",
        category: categories[name]._id,
        order: i,
        visible: true,
      })),
      settings: { showLogo: true, showSearch: true, showAuthLinks: true },
    },
    { upsert: true }
  );

  await HomePageConfig.findOneAndUpdate(
    { name: "Default Homepage" },
    {
      name: "Default Homepage",
      status: "published",
      isActive: true,
      sections: [
        { title: "Top Stories", sectionType: "topStories", layout: "hero-large", order: 0, limit: 1, isActive: true },
        { title: "Technology", sectionType: "categoryFeed", layout: "grid-3", category: categories.Technology._id, order: 1, limit: 3, isActive: true },
      ],
    },
    { upsert: true }
  );

  console.log("\n✨ Full stack demo seeding complete!");
  console.log("Credentials:");
  console.log("   Admin: admin@example.com / password123");
  console.log("   Author: author@example.com / password123");
  console.log("\nRun the project with: npm run dev");

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
