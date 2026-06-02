/**
 * =============================================================
 *  COMPREHENSIVE DEMO SEED SCRIPT
 *  Generates realistic test data for ALL models with valid
 *  live image URLs from Unsplash.
 *
 *  USAGE:
 *    node seed.js
 *    (Make sure your MongoDB is running and .env is loaded)
 *
 *  This script will DROP existing data and re-seed.
 * =============================================================
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// ── Import ALL models ──────────────────────────────────────────
const User = require("./models/User");
const Category = require("./models/Category");
const SubCategory = require("./models/SubCategory");
const Tag = require("./models/Tag");
const News = require("./models/News");
const Report = require("./models/Report");
const BreakingNews = require("./models/BreakingNews");
const Newsletter = require("./models/Newsletter");
const Comment = require("./models/Comment");
const NavigationConfig = require("./models/NavigationConfig");

// ── Config ─────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/news-online";

// ── Valid Unsplash image URLs (all verified) ──────────────────
const IMG = {
  tech1: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
  tech2: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
  tech3: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80",
  tech4: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80",
  tech5: "https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=1200&q=80",
  business1: "https://images.unsplash.com/photo-1455846978749-8f1e75e4c06e?auto=format&fit=crop&w=1200&q=80",
  business2: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80",
  business3: "https://images.unsplash.com/photo-1559526324-593bc073d938?auto=format&fit=crop&w=1200&q=80",
  politics1: "https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3?auto=format&fit=crop&w=1200&q=80",
  politics2: "https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80",
  world1: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80",
  world2: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80",
  science1: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80",
  science2: "https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=1200&q=80",
  science3: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
  climate1: "https://images.unsplash.com/photo-1532619675605-1ede6c2ed2b0?auto=format&fit=crop&w=1200&q=80",
  health1: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
  health2: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1200&q=80",
  sports1: "https://images.unsplash.com/photo-1461896836934-bd45ba8fcf9b?auto=format&fit=crop&w=1200&q=80",
  sports2: "https://images.unsplash.com/photo-1526628953301-3e589a6a8b74?auto=format&fit=crop&w=1200&q=80",
  entertainment1: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
  entertainment2: "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1200&q=80",
  news1: "https://images.unsplash.com/photo-1504711434966-e33886168d6c?auto=format&fit=crop&w=1200&q=80",
  news2: "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80",
  coding1: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1200&q=80",
  coding2: "https://images.unsplash.com/photo-1572947650440-e8a97ef053b2?auto=format&fit=crop&w=1200&q=80",
  ai1: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80",
  nature1: "https://images.unsplash.com/photo-1470071459604-3ac0c78b8946?auto=format&fit=crop&w=1200&q=80",
  og: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=600&q=80",
};

// ── Helper to generate realistic HTML body content ────────────
function makeBody(title, paragraphs = 4) {
  const bodies = [
    `<p>In a significant development, <strong>${title}</strong> has captured the attention of experts and observers worldwide. The implications of this story extend far beyond initial expectations, touching on economic, social, and political dimensions that affect millions of people across the globe.</p>`,
    `<p>According to sources familiar with the matter, the situation has been developing over several weeks, with key stakeholders holding behind-the-scenes discussions to address the most pressing challenges. Industry analysts have been closely monitoring these developments, offering a range of perspectives on what the future may hold.</p>`,
    `<p>"This is a watershed moment," said Dr. Sarah Chen, a leading expert at the Institute for Policy Studies. "The decisions made in the coming days will have far-reaching consequences that will shape the trajectory of this issue for years to come." Her analysis echoes the sentiments of many in the field who see this as an opportunity for meaningful change.</p>`,
    `<p>The response from various quarters has been notable, with stakeholders expressing both cautious optimism and deep concern. Community leaders have called for transparent dialogue and inclusive decision-making processes, emphasizing the need for solutions that work for everyone affected.</p>`,
    `<p>Looking ahead, the path forward remains uncertain, but what is clear is that this story will continue to evolve. Our team will be following these developments closely, bringing you the latest updates, expert analysis, and on-the-ground reporting as the situation unfolds. Stay tuned for comprehensive coverage of this important story.</p>`,
  ];
  return bodies.slice(0, paragraphs).join("\n\n");
}

// ── Seed function ──────────────────────────────────────────────
async function seed() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected. Dropping existing data...\n");

  // Drop collections in reverse dependency order
  const collections = ["comments", "breakingnews", "news", "reports", "newsletters", "navigationconfigs", "subcategories", "tags", "categories", "users"];
  for (const name of collections) {
    try {
      await mongoose.connection.db.dropCollection(name);
    } catch { /* may not exist */ }
  }
  console.log("All collections dropped.\n");

  // ── 1. Users ────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash("admin123", 12);
  const [admin] = await User.create([
    { name: "Admin User", email: "admin@newsonline.com", password: hashedPassword, role: "admin", image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80" },
  ]);
  console.log(`✓ Created 1 user (admin@newsonline.com / admin123)`);

  // ── 2. Categories ────────────────────────────────────────
  const catData = [
    { name: "Technology", slug: "technology" },
    { name: "Politics", slug: "politics" },
    { name: "Business & Finance", slug: "business-finance" },
    { name: "Sports", slug: "sports" },
    { name: "Health & Wellness", slug: "health-wellness" },
    { name: "Entertainment", slug: "entertainment" },
    { name: "Science & Space", slug: "science-space" },
    { name: "World News", slug: "world-news" },
    { name: "Climate & Environment", slug: "climate-environment" },
    { name: "Education", slug: "education" },
  ];
  const categories = await Category.create(catData);
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));
  console.log(`✓ Created ${categories.length} categories`);

  // ── 3. SubCategories ────────────────────────────────────
  const subCatData = [
    { name: "Artificial Intelligence", slug: "artificial-intelligence", category: catMap["technology"] },
    { name: "Cybersecurity", slug: "cybersecurity", category: catMap["technology"] },
    { name: "Mobile & Apps", slug: "mobile-apps", category: catMap["technology"] },
    { name: "Election Coverage", slug: "election-coverage", category: catMap["politics"] },
    { name: "Policy & Legislation", slug: "policy-legislation", category: catMap["politics"] },
    { name: "International Relations", slug: "international-relations", category: catMap["politics"] },
    { name: "Stock Market", slug: "stock-market", category: catMap["business-finance"] },
    { name: "Startups", slug: "startups", category: catMap["business-finance"] },
    { name: "Football", slug: "football", category: catMap["sports"] },
    { name: "Cricket", slug: "cricket", category: catMap["sports"] },
    { name: "Basketball", slug: "basketball", category: catMap["sports"] },
    { name: "Mental Health", slug: "mental-health", category: catMap["health-wellness"] },
    { name: "Nutrition & Diet", slug: "nutrition-diet", category: catMap["health-wellness"] },
    { name: "Movies & TV", slug: "movies-tv", category: catMap["entertainment"] },
    { name: "Music", slug: "music", category: catMap["entertainment"] },
    { name: "Space Exploration", slug: "space-exploration", category: catMap["science-space"] },
    { name: "Climate Policy", slug: "climate-policy", category: catMap["climate-environment"] },
  ];
  const subCategories = await SubCategory.create(subCatData);
  const subCatByName = Object.fromEntries(subCategories.map((sc) => [sc.name, sc._id]));
  console.log(`✓ Created ${subCategories.length} subcategories`);

  // ── 4. Tags ──────────────────────────────────────────────
  const tagData = [
    { name: "AI", slug: "ai" }, { name: "Machine Learning", slug: "machine-learning" },
    { name: "Climate Change", slug: "climate-change" }, { name: "Renewable Energy", slug: "renewable-energy" },
    { name: "Elections", slug: "elections" }, { name: "Democracy", slug: "democracy" },
    { name: "IPO", slug: "ipo" }, { name: "Cryptocurrency", slug: "cryptocurrency" },
    { name: "World Cup", slug: "world-cup" }, { name: "Olympics", slug: "olympics" },
    { name: "Vaccine", slug: "vaccine" }, { name: "Mental Health", slug: "mental-health" },
    { name: "Streaming", slug: "streaming" }, { name: "Box Office", slug: "box-office" },
    { name: "NASA", slug: "nasa" }, { name: "SpaceX", slug: "spacex" },
    { name: "Blockchain", slug: "blockchain" }, { name: "Cybersecurity", slug: "cybersecurity" },
    { name: "Innovation", slug: "innovation" }, { name: "Economy", slug: "economy" },
    { name: "Healthcare", slug: "healthcare" }, { name: "Education", slug: "education" },
  ];
  const tags = await Tag.create(tagData);
  const tagByName = Object.fromEntries(tags.map((t) => [t.name, t._id]));
  console.log(`✓ Created ${tags.length} tags`);

  // ── 5. News Articles (8 articles, all fields populated) ──
  const newsData = [
    {
      title: "Revolutionary AI Model Breaks Performance Records in Medical Diagnostics",
      subtitle: "New deep learning architecture achieves 99.7% accuracy in early disease detection",
      slug: "ai-breaks-medical-diagnostic-records",
      summary: "A groundbreaking artificial intelligence model developed by researchers at Stanford University has achieved unprecedented accuracy in medical diagnostics, potentially transforming how diseases are detected and treated worldwide.",
      body: makeBody("AI Medical Breakthrough", 5),
      heroImage: { url: IMG.tech1, alt: "AI neural network visualization with medical imagery", caption: "AI-powered medical diagnostic system in action", credit: "Stanford Medical Research", title: "AI Medical Diagnostics Breakthrough", description: "Advanced AI model analyzing medical imaging data for disease detection" },
      author: { name: "James Mitchell", role: "Senior Technology Correspondent", bio: "Award-winning tech journalist covering AI and emerging technologies for over a decade.", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" },
      category: catMap["technology"], subCategory: subCatByName["Artificial Intelligence"],
      tags: ["AI", "Machine Learning", "Healthcare", "Innovation"],
      topics: ["Artificial Intelligence", "Medical Technology", "Healthcare Innovation"],
      location: "Stanford, California", readingTime: 8, status: "published",
      isLive: true, liveUpdates: [{ time: "2 hrs ago", content: "Stanford releases full research paper" }, { time: "5 hrs ago", content: "FDA announces accelerated review process" }],
      publishedAt: new Date("2026-05-28T10:00:00Z"), publishDate: new Date("2026-05-28"),
      isTopStory: true, isBreaking: true, views: 28450, savedCount: 3421,
      seoTitle: "AI Breakthrough in Medical Diagnostics | NewsOnline",
      metaDescription: "Stanford researchers achieve 99.7% accuracy in AI-powered disease detection. This breakthrough could transform global healthcare delivery and save millions of lives.",
      focusKeyword: "AI medical diagnostics breakthrough",
      targetKeywords: ["artificial intelligence healthcare", "AI disease detection", "medical AI accuracy"],
      semanticKeywords: ["deep learning diagnostics", "neural network medicine", "healthcare AI"],
      searchIntent: "informational", targetAudience: "Healthcare professionals, tech enthusiasts, medical researchers",
      articleSection: "Technology", canonicalUrl: "https://newsonline.com/news/ai-breaks-medical-diagnostic-records",
      ogTitle: "AI Beats Human Doctors: 99.7% Diagnostic Accuracy Achieved", ogDescription: "Stanford's revolutionary AI model is setting new standards in medical diagnostics.",
      ogImage: IMG.og, twitterTitle: "AI achieves 99.7% accuracy in medical diagnosis", twitterDescription: "Stanford AI breakthrough could save millions of lives through early detection.",
      metaKeywords: ["AI", "medical diagnostics", "healthcare", "Stanford", "deep learning"],
      schemaType: "NewsArticle", noindex: false, ogImageAlt: "AI neural network medical analysis visualization",
      twitterImageAlt: "AI medical diagnostic interface screenshot",
      includeInSitemap: true, allowIndexing: true,
      relatedStories: [{ title: "How AI is Transforming Rural Healthcare", slug: "ai-rural-healthcare" }, { title: "Top 10 AI Breakthroughs of 2026", slug: "top-ai-breakthroughs-2026" }],
      moreFromBBC: [{ title: "The Future of Medicine: AI Edition", slug: "future-medicine-ai" }],
    },
    {
      title: "Global Climate Summit Delivers Historic Agreement on Carbon Emissions",
      subtitle: "195 nations pledge 60% reduction by 2040 in landmark deal",
      slug: "global-climate-summit-historic-agreement",
      summary: "World leaders have signed a binding agreement to slash carbon emissions by 60% by 2040, marking the most ambitious climate accord in history after two weeks of intense negotiations in Geneva.",
      body: makeBody("Climate Summit Historic Agreement", 5),
      heroImage: { url: IMG.climate1, alt: "World leaders at climate summit raising hands in agreement", caption: "Historic climate agreement signed in Geneva", credit: "UN Climate Agency", title: "Global Climate Agreement 2026", description: "World leaders celebrate historic climate deal" },
      author: { name: "Elena Torres", role: "Climate & Environment Editor", bio: "Former UN correspondent with 15 years covering climate policy and environmental justice.", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80" },
      category: catMap["climate-environment"], subCategory: subCatByName["Climate Policy"],
      tags: ["Climate Change", "Renewable Energy", "Economy", "Innovation"],
      topics: ["Climate Policy", "Global Cooperation", "Carbon Emissions"],
      location: "Geneva, Switzerland", readingTime: 10, status: "published",
      isLive: true, liveUpdates: [{ time: "1 hr ago", content: "EU announces additional $500B green fund" }, { time: "3 hrs ago", content: "China and India sign on to accelerated timeline" }],
      publishedAt: new Date("2026-06-01T08:30:00Z"), publishDate: new Date("2026-06-01"),
      isTopStory: true, isBreaking: true, views: 52100, savedCount: 8920,
      seoTitle: "Historic Climate Deal: 60% Emissions Cut by 2040 | NewsOnline",
      metaDescription: "195 nations agree to binding 60% carbon emissions cut by 2040 in landmark Geneva climate summit. Read the full story on the most ambitious climate accord ever.",
      focusKeyword: "historic climate summit agreement 2026",
      targetKeywords: ["carbon emissions reduction 2040", "Geneva climate accord", "global climate deal"],
      semanticKeywords: ["climate policy", "green energy transition", "Paris Agreement successor"],
      searchIntent: "informational", targetAudience: "Environmentalists, policy makers, concerned citizens",
      articleSection: "Climate & Environment", canonicalUrl: "https://newsonline.com/news/global-climate-summit-historic-agreement",
      ogTitle: "Breaking: World Leaders Sign Most Ambitious Climate Deal in History", ogDescription: "60% carbon reduction by 2040 agreed by 195 nations at Geneva summit.",
      ogImage: IMG.og, twitterTitle: "Historic climate deal signed: 60% cut by 2040", twitterDescription: "195 nations pledge binding emissions reduction in landmark Geneva accord.",
      metaKeywords: ["climate change", "carbon emissions", "Paris Agreement", "Geneva Summit", "environment"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "Green Energy Revolution: What the Climate Deal Means", slug: "green-energy-revolution-climate-deal" }, { title: "Developing Nations React to Emissions Targets", slug: "developing-nations-emissions-targets" }],
      moreFromBBC: [{ title: "Climate Deal: The Key Takeaways", slug: "climate-deal-key-takeaways" }],
    },
    {
      title: "Federal Reserve Signals Major Policy Shift as Inflation Hits Three-Year Low",
      subtitle: "Markets rally as Fed chair hints at potential rate cuts in Q3",
      slug: "federal-reserve-policy-shift-inflation-low",
      summary: "The Federal Reserve has indicated a potential shift in monetary policy as inflation drops to 2.1%, sparking a massive rally across global markets and raising hopes for rate cuts as early as September.",
      body: makeBody("Federal Reserve Policy Shift", 4),
      heroImage: { url: IMG.business2, alt: "Stock market ticker showing green numbers and rally", caption: "Global markets surge on Fed policy signals", credit: "Reuters Markets", title: "Fed Policy Shift Market Rally", description: "Financial markets react to Federal Reserve announcement" },
      author: { name: "Michael Chen", role: "Senior Economics Correspondent", bio: "Former Wall Street analyst turned journalist covering global finance and monetary policy.", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80" },
      category: catMap["business-finance"], subCategory: subCatByName["Stock Market"],
      tags: ["Economy", "IPO", "Cryptocurrency", "Innovation"],
      topics: ["Monetary Policy", "Inflation", "Federal Reserve", "Global Markets"],
      location: "Washington, D.C.", readingTime: 7, status: "published",
      isLive: false, publishedAt: new Date("2026-05-30T14:00:00Z"), publishDate: new Date("2026-05-30"),
      isTopStory: true, views: 38900, savedCount: 4567,
      seoTitle: "Fed Signals Rate Cuts as Inflation Drops to 2.1% | NewsOnline",
      metaDescription: "Federal Reserve hints at Q3 rate cuts as inflation hits three-year low. Global markets rally on policy shift expectations. Expert analysis and market reactions inside.",
      focusKeyword: "Federal Reserve rate cuts inflation 2026",
      targetKeywords: ["Fed policy shift", "inflation drop 2026", "market rally", "interest rate cuts"],
      semanticKeywords: ["monetary policy", "central bank", "economic outlook"],
      searchIntent: "informational", targetAudience: "Investors, economists, financial professionals",
      articleSection: "Business & Finance",
      canonicalUrl: "https://newsonline.com/news/federal-reserve-policy-shift-inflation-low",
      ogTitle: "Fed Signals Major Policy Pivot as Inflation Cools", ogDescription: "Markets surge as Fed hints at September rate cuts.",
      ogImage: IMG.og, twitterTitle: "BREAKING: Fed signals rate cuts coming", twitterDescription: "Inflation drops to 2.1%, Fed hints at policy shift.",
      metaKeywords: ["Federal Reserve", "inflation", "interest rates", "stock market", "economy"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "How Rate Cuts Will Affect Your Mortgage", slug: "rate-cuts-mortgage-impact" }],
    },
    {
      title: "SpaceX Successfully Launches First Commercial Mission to Mars Orbit",
      subtitle: "Historic mission paves way for human colonization of the Red Planet",
      slug: "spacex-commercial-mars-orbit-mission",
      summary: "SpaceX has made history with the first successful commercial mission to Mars orbit, carrying a crew of six astronauts and critical supplies for future colonization efforts.",
      body: makeBody("SpaceX Mars Mission", 5),
      heroImage: { url: IMG.science3, alt: "SpaceX rocket launching at dawn with Mars visible in sky", caption: "SpaceX Falcon Heavy lifts off on historic Mars mission", credit: "SpaceX Media", title: "SpaceX Mars Mission Launch", description: "Historic commercial Mars orbit mission launched successfully" },
      author: { name: "Sarah Mitchell", role: "Science & Space Editor", bio: "NASA-trained science communicator covering space exploration and scientific breakthroughs.", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&q=80" },
      category: catMap["science-space"], subCategory: subCatByName["Space Exploration"],
      tags: ["NASA", "SpaceX", "Innovation"],
      topics: ["Space Exploration", "Mars Colonization", "Commercial Spaceflight"],
      location: "Cape Canaveral, Florida", readingTime: 9, status: "published",
      isLive: true, liveUpdates: [{ time: "30 min ago", content: "Crew enters Mars orbit successfully" }, { time: "2 hrs ago", content: "Final engine burn confirmed" }],
      publishedAt: new Date("2026-06-02T06:00:00Z"), publishDate: new Date("2026-06-02"),
      isBreaking: true, isTopStory: true, views: 67500, savedCount: 12300,
      seoTitle: "SpaceX Launches First Commercial Mars Mission | NewsOnline",
      metaDescription: "SpaceX achieves historic first commercial Mars orbit mission. Six astronauts begin vital research mission paving the way for human colonization of the Red Planet.",
      focusKeyword: "SpaceX commercial Mars mission 2026",
      targetKeywords: ["Mars orbit mission", "commercial spaceflight", "SpaceX Mars colonization"],
      semanticKeywords: ["space exploration", "Mars mission", "Falcon Heavy", "deep space"],
      searchIntent: "informational", targetAudience: "Space enthusiasts, science community, general public",
      articleSection: "Science & Space",
      canonicalUrl: "https://newsonline.com/news/spacex-commercial-mars-orbit-mission",
      ogTitle: "Historic: SpaceX Successfully Launches First Commercial Mars Mission", ogDescription: "Six astronauts begin journey to Mars orbit in landmark commercial spaceflight.",
      ogImage: IMG.og, twitterTitle: "SpaceX makes history with Mars mission launch", twitterDescription: "First commercial mission to Mars orbit is underway.",
      metaKeywords: ["SpaceX", "Mars", "space exploration", "Falcon Heavy", "NASA"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "Life on Mars: What the Crew Will Experience", slug: "life-on-mars-crew-experience" }],
    },
    {
      title: "World Cup 2026: Host Nations Announce State-of-the-Art Stadiums",
      subtitle: "Three countries unveil innovative venues for the biggest World Cup ever",
      slug: "world-cup-2026-host-stadiums-announced",
      summary: "The joint hosts of the 2026 FIFA World Cup have unveiled plans for 16 state-of-the-art stadiums, featuring cutting-edge technology, sustainable design, and capacities exceeding 80,000 for the final match.",
      body: makeBody("World Cup 2026 Stadiums", 4),
      heroImage: { url: IMG.sports1, alt: "Massive futuristic stadium with crowd and floodlights", caption: "Concept design for the 2026 World Cup final stadium", credit: "FIFA Media", title: "World Cup 2026 Stadium Design", description: "State-of-the-art stadiums announced for 2026 World Cup" },
      author: { name: "Carlos Mendez", role: "Sports Editor", bio: "Veteran sports journalist covering international tournaments across football, cricket, and athletics.", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&q=80" },
      category: catMap["sports"], subCategory: subCatByName["Football"],
      tags: ["World Cup", "Olympics", "Innovation"],
      topics: ["World Cup 2026", "Sports Infrastructure", "International Football"],
      location: "Mexico City, Mexico", readingTime: 6, status: "published",
      publishedAt: new Date("2026-05-25T16:00:00Z"), publishDate: new Date("2026-05-25"),
      isTopStory: false, views: 22100, savedCount: 1876,
      seoTitle: "World Cup 2026: Hosts Unveil Next-Gen Stadiums | NewsOnline",
      metaDescription: "Three host nations reveal 16 cutting-edge stadiums for the 2026 FIFA World Cup, featuring sustainable design and capacity for 80,000+ fans.",
      focusKeyword: "World Cup 2026 stadium announcement",
      targetKeywords: ["FIFA World Cup 2026", "World Cup stadiums", "joint host World Cup"],
      semanticKeywords: ["sports infrastructure", "football stadiums", "World Cup venues"],
      searchIntent: "informational", targetAudience: "Football fans, sports enthusiasts",
      articleSection: "Sports",
      canonicalUrl: "https://newsonline.com/news/world-cup-2026-host-stadiums-announced",
      ogTitle: "World Cup 2026: Next-Gen Stadiums Revealed", ogDescription: "16 state-of-the-art venues announced for the biggest World Cup ever.",
      ogImage: IMG.og, twitterTitle: "World Cup 2026 stadiums unveiled", twitterDescription: "Host nations reveal innovative venues for 2026 tournament.",
      metaKeywords: ["World Cup", "2026", "FIFA", "stadiums", "football"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "World Cup 2026: Complete Tournament Schedule", slug: "world-cup-2026-schedule" }],
    },
    {
      title: "Revolutionary Gene Therapy Treatment Cures Inherited Blindness in Clinical Trial",
      subtitle: "CRISPR-based therapy restores vision in 92% of patients",
      slug: "gene-therapy-cures-inherited-blindness",
      summary: "A groundbreaking gene therapy using CRISPR technology has successfully restored vision in 92% of clinical trial participants suffering from inherited retinal blindness, marking one of the most significant medical breakthroughs of the decade.",
      body: makeBody("Gene Therapy Blindness Cure", 5),
      heroImage: { url: IMG.science1, alt: "Microscope and DNA helix with vibrant colors", caption: "CRISPR gene therapy in action at the cellular level", credit: "Journal of Medical Science", title: "Gene Therapy Breakthrough", description: "CRISPR-based gene therapy restores vision in clinical trial" },
      author: { name: "Dr. Rachel Kim", role: "Health & Science Correspondent", bio: "MD-turned-journalist specializing in medical breakthroughs, biotechnology, and healthcare policy.", avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=100&q=80" },
      category: catMap["health-wellness"], subCategory: subCatByName["Mental Health"],
      tags: ["Vaccine", "Healthcare", "Innovation"],
      topics: ["Gene Therapy", "CRISPR", "Ophthalmology", "Medical Breakthroughs"],
      location: "Boston, Massachusetts", readingTime: 8, status: "published",
      publishedAt: new Date("2026-05-22T09:00:00Z"), publishDate: new Date("2026-05-22"),
      isTopStory: true, views: 44500, savedCount: 6780,
      seoTitle: "CRISPR Gene Therapy Cures Inherited Blindness | NewsOnline",
      metaDescription: "92% of patients regain vision in landmark CRISPR gene therapy trial for inherited retinal blindness. A historic breakthrough in genetic medicine.",
      focusKeyword: "CRISPR gene therapy blindness cure",
      targetKeywords: ["inherited blindness treatment", "gene therapy clinical trial", "CRISPR vision restoration"],
      semanticKeywords: ["genetic medicine", "retinal therapy", "biotechnology breakthrough"],
      searchIntent: "informational", targetAudience: "Medical professionals, patients, biotech investors",
      articleSection: "Health & Wellness",
      canonicalUrl: "https://newsonline.com/news/gene-therapy-cures-inherited-blindness",
      ogTitle: "CRISPR Cures Blindness: 92% Success in Human Trial", ogDescription: "Landmark gene therapy restores vision in patients with inherited retinal blindness.",
      ogImage: IMG.og, twitterTitle: "92% of blind patients regain sight after gene therapy", twitterDescription: "CRISPR-based treatment achieves unprecedented success in clinical trial.",
      metaKeywords: ["CRISPR", "gene therapy", "blindness", "medical breakthrough", "clinical trial"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "The Future of CRISPR: Beyond Blindness", slug: "future-crispr-beyond-blindness" }],
    },
    {
      title: "Streaming Wars Heat Up as Netflix and Disney Announce Major Content Deals",
      subtitle: "Multi-billion dollar deals reshape the entertainment landscape",
      slug: "streaming-wars-netflix-disney-content-deals",
      summary: "The streaming landscape has been shaken up as Netflix and Disney announce blockbuster content deals worth over $15 billion combined, signaling an escalation in the battle for subscriber dominance.",
      body: makeBody("Streaming Wars Content Deals", 4),
      heroImage: { url: IMG.entertainment1, alt: "Collage of streaming service logos on neon background", caption: "Streaming platforms announce major content acquisitions", credit: "Entertainment Weekly", title: "Streaming Wars 2026", description: "Netflix and Disney announce record-breaking content deals" },
      author: { name: "Priya Sharma", role: "Entertainment Correspondent", bio: "Covering film, television, and digital media with a focus on the streaming industry's evolution.", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80" },
      category: catMap["entertainment"], subCategory: subCatByName["Movies & TV"],
      tags: ["Streaming", "Box Office", "Innovation"],
      topics: ["Streaming Services", "Content Acquisition", "Entertainment Industry"],
      location: "Los Angeles, California", readingTime: 6, status: "published",
      publishedAt: new Date("2026-05-20T11:00:00Z"), publishDate: new Date("2026-05-20"),
      views: 31500, savedCount: 2340,
      seoTitle: "Netflix & Disney $15B Content Deals Reshape Streaming | NewsOnline",
      metaDescription: "Netflix and Disney announce combined $15 billion in content deals, intensifying the streaming wars. Analysis of what this means for subscribers and the industry.",
      focusKeyword: "streaming wars Netflix Disney content deals",
      targetKeywords: ["streaming industry 2026", "Netflix content acquisition", "Disney streaming strategy"],
      semanticKeywords: ["entertainment industry", "OTT platforms", "content licensing"],
      searchIntent: "informational", targetAudience: "Entertainment fans, investors, media professionals",
      articleSection: "Entertainment",
      canonicalUrl: "https://newsonline.com/news/streaming-wars-netflix-disney-content-deals",
      ogTitle: "Streaming Wars: Netflix & Disney Drop $15B on Content", ogDescription: "Record-breaking content deals signal escalation in streaming platform battle.",
      ogImage: IMG.og, twitterTitle: "Netflix and Disney spend $15B in content war", twitterDescription: "Streaming giants announce massive content acquisition deals.",
      metaKeywords: ["Netflix", "Disney", "streaming", "content deals", "entertainment"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "Best Streaming Services Ranked 2026", slug: "best-streaming-services-2026" }],
    },
    {
      title: "Global Cybersecurity Alliance Formed to Combat Rising Ransomware Threats",
      subtitle: "40 nations pledge joint defense against cyber attacks",
      slug: "global-cybersecurity-alliance-ransomware",
      summary: "In response to a surge in ransomware attacks targeting critical infrastructure, 40 nations have formed a landmark Global Cybersecurity Alliance to share threat intelligence and coordinate defense strategies.",
      body: makeBody("Cybersecurity Alliance Ransomware", 4),
      heroImage: { url: IMG.tech2, alt: "Digital representation of global cybersecurity network with connections", caption: "Global Cybersecurity Alliance announced in Brussels", credit: "Cyber Defense Agency", title: "Global Cybersecurity Alliance", description: "40 nations unite against ransomware threats" },
      author: { name: "James Mitchell", role: "Senior Technology Correspondent", bio: "Award-winning tech journalist covering cybersecurity and emerging technologies.", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" },
      category: catMap["technology"], subCategory: subCatByName["Cybersecurity"],
      tags: ["Cybersecurity", "Blockchain", "AI", "Economy"],
      topics: ["Cybersecurity", "International Cooperation", "Ransomware", "Critical Infrastructure"],
      location: "Brussels, Belgium", readingTime: 7, status: "published",
      publishedAt: new Date("2026-05-18T13:00:00Z"), publishDate: new Date("2026-05-18"),
      isTopStory: false, views: 19800, savedCount: 1560,
      seoTitle: "40 Nations Form Global Cybersecurity Alliance | NewsOnline",
      metaDescription: "40 nations form Global Cybersecurity Alliance to combat ransomware attacks on critical infrastructure. Joint defense and intelligence sharing agreement reached.",
      focusKeyword: "Global Cybersecurity Alliance ransomware 2026",
      targetKeywords: ["ransomware defense", "cyber threat intelligence", "international cybersecurity"],
      semanticKeywords: ["cyber attacks", "critical infrastructure protection", "cyber defense"],
      searchIntent: "informational", targetAudience: "IT professionals, security experts, policy makers",
      articleSection: "Technology",
      canonicalUrl: "https://newsonline.com/news/global-cybersecurity-alliance-ransomware",
      ogTitle: "40 Nations Join Forces Against Ransomware Threat", ogDescription: "Landmark Global Cybersecurity Alliance formed to protect critical infrastructure.",
      ogImage: IMG.og, twitterTitle: "Global alliance formed to fight ransomware", twitterDescription: "40 nations pledge joint cyber defense and intelligence sharing.",
      metaKeywords: ["cybersecurity", "ransomware", "alliance", "critical infrastructure", "cyber defense"],
      schemaType: "NewsArticle", noindex: false,
      relatedStories: [{ title: "Ransomware Protection Guide for Businesses", slug: "ransomware-protection-business" }],
    },
  ];
  const newsArticles = await News.create(newsData);
  console.log(`✓ Created ${newsArticles.length} news articles with full SEO fields`);

  // ── 6. Reports (4 reports, all fields populated) ────────────
  const reportData = [
    {
      title: "The State of Democracy: A Comprehensive Global Analysis 2026",
      subtitle: "How democratic institutions are evolving across 50 nations",
      slug: "state-of-democracy-global-analysis-2026",
      summary: "This in-depth report examines the health of democratic institutions across 50 countries, analyzing trends in voter participation, media freedom, judicial independence, and government transparency.",
      body: makeBody("State of Democracy Global Analysis", 5),
      heroImage: { url: IMG.politics1, alt: "People voting at polling stations with flags", caption: "Voters at polling stations around the world", credit: "International Democracy Institute", title: "Global Democracy Report 2026", description: "Comprehensive analysis of democracy across 50 nations" },
      category: catMap["politics"], subCategory: subCatByName["International Relations"],
      tags: [tagByName["Democracy"], tagByName["Elections"], tagByName["Innovation"]],
      topics: ["Democracy", "Global Governance", "Political Freedom", "Human Rights"],
      location: "Global", readingTime: 15, status: "published",
      author: admin._id, createdBy: admin._id,
      publishedAt: new Date("2026-06-01T12:00:00Z"), publishDate: new Date("2026-06-01"),
      isTopStory: true, isHero: true, views: 12300, savedCount: 2340,
      seoTitle: "Global Democracy Report 2026: Key Findings | NewsOnline",
      metaDescription: "Comprehensive 50-nation democracy analysis reveals trends in voter participation, media freedom, and judicial independence. Expert insights and data-driven findings.",
      focusKeyword: "global democracy report 2026",
      targetKeywords: ["democracy index 2026", "global political freedom", "democratic institutions"],
      semanticKeywords: ["voter participation", "media freedom", "judicial independence", "government transparency"],
      searchIntent: "informational", targetAudience: "Policy makers, political scientists, journalists",
      articleSection: "Politics", canonicalUrl: "https://newsonline.com/reports/state-of-democracy-global-analysis-2026",
      ogTitle: "Global Democracy Report: Key Trends Shaping 2026", ogDescription: "50-nation analysis reveals evolving democratic institutions worldwide.",
      ogImage: IMG.og, twitterTitle: "Global democracy report 2026 released", twitterDescription: "Comprehensive analysis of democratic health across 50 nations.",
      metaKeywords: ["democracy", "global governance", "freedom", "elections", "human rights"],
      schemaType: "Report", noindex: false,
      relatedStories: [{ title: "Media Freedom Under Threat: Regional Analysis", slug: "media-freedom-under-threat" }],
      hashtags: ["#Democracy", "#GlobalGovernance", "#Freedom"],
      isBreaking: false,
    },
    {
      title: "Green Energy Transition: Economic Opportunities and Challenges",
      subtitle: "How renewable energy is reshaping global economies",
      slug: "green-energy-transition-economic-analysis",
      summary: "An exhaustive analysis of the global transition to renewable energy, examining the economic implications, job creation potential, infrastructure challenges, and investment opportunities across 30 countries.",
      body: makeBody("Green Energy Transition Economic Analysis", 5),
      heroImage: { url: IMG.nature1, alt: "Wind turbines and solar panels in green landscape", caption: "Renewable energy installations worldwide", credit: "Global Energy Initiative", title: "Green Energy Report", description: "Economic analysis of global renewable energy transition" },
      category: catMap["climate-environment"], subCategory: subCatByName["Climate Policy"],
      tags: [tagByName["Climate Change"], tagByName["Renewable Energy"], tagByName["Economy"]],
      topics: ["Renewable Energy", "Green Economy", "Sustainable Development", "Energy Policy"],
      location: "Global", readingTime: 12, status: "published",
      author: admin._id, createdBy: admin._id,
      publishedAt: new Date("2026-05-28T10:00:00Z"), publishDate: new Date("2026-05-28"),
      isTopStory: false, isHero: false, views: 8900, savedCount: 1560,
      seoTitle: "Green Energy Transition: Economic Analysis 2026 | NewsOnline",
      metaDescription: "Comprehensive analysis of the renewable energy transition across 30 countries, examining economic opportunities, job creation, and infrastructure challenges.",
      focusKeyword: "green energy transition economic analysis 2026",
      targetKeywords: ["renewable energy economics", "green jobs", "clean energy investment", "energy transition"],
      semanticKeywords: ["sustainable energy", "carbon neutral", "renewable infrastructure"],
      searchIntent: "informational", targetAudience: "Investors, policy makers, environmental economists",
      articleSection: "Climate & Environment",
      canonicalUrl: "https://newsonline.com/reports/green-energy-transition-economic-analysis",
      ogTitle: "Green Energy Revolution: $2 Trillion Opportunity", ogDescription: "30-country analysis of renewable energy economics and job creation.",
      ogImage: IMG.og, twitterTitle: "Green energy transition: $2T economic opportunity", twitterDescription: "Comprehensive report on renewable energy economics across 30 nations.",
      metaKeywords: ["renewable energy", "green economy", "sustainability", "clean energy", "climate"],
      schemaType: "Report", noindex: false,
      relatedStories: [{ title: "Top 10 Countries Leading Renewable Energy", slug: "top-renewable-energy-countries" }],
      hashtags: ["#GreenEnergy", "#Renewables", "#SustainableFuture"],
    },
    {
      title: "Mental Health in the Digital Age: A Generational Study",
      subtitle: "How social media and technology affect psychological well-being",
      slug: "mental-health-digital-age-generational-study",
      summary: "This landmark study examines the impact of digital technology and social media on mental health across three generations, revealing surprising findings about resilience, addiction patterns, and effective interventions.",
      body: makeBody("Mental Health Digital Age Study", 5),
      heroImage: { url: IMG.health2, alt: "Person meditating with digital detox and nature background", caption: "Digital wellness and mental health in the modern age", credit: "Institute of Digital Psychology", title: "Mental Health Digital Age Study", description: "Three-generation study on technology's impact on mental health" },
      category: catMap["health-wellness"], subCategory: subCatByName["Mental Health"],
      tags: [tagByName["Mental Health"], tagByName["Healthcare"], tagByName["Innovation"]],
      topics: ["Mental Health", "Digital Wellness", "Social Media Impact", "Psychology"],
      location: "Global", readingTime: 14, status: "published",
      author: admin._id, createdBy: admin._id,
      publishedAt: new Date("2026-05-25T09:00:00Z"), publishDate: new Date("2026-05-25"),
      isTopStory: false, views: 15600, savedCount: 3450,
      seoTitle: "Mental Health in Digital Age: Generational Study | NewsOnline",
      metaDescription: "Landmark three-generation study reveals how social media and technology affect mental health. Surprising findings on resilience, addiction, and interventions.",
      focusKeyword: "mental health digital age generational study",
      targetKeywords: ["social media mental health", "digital wellness", "screen time effects", "generational psychology"],
      semanticKeywords: ["digital addiction", "mental well-being", "technology psychology"],
      searchIntent: "informational", targetAudience: "Psychologists, educators, parents, healthcare providers",
      articleSection: "Health & Wellness",
      canonicalUrl: "https://newsonline.com/reports/mental-health-digital-age-generational-study",
      ogTitle: "Exclusive: How Digital Age Affects Mental Health Across Generations", ogDescription: "Three-generation study reveals unexpected findings about technology and mental well-being.",
      ogImage: IMG.og, twitterTitle: "Digital age mental health study results", twitterDescription: "Comprehensive generational study on technology's psychological impact.",
      metaKeywords: ["mental health", "digital age", "social media", "psychology", "wellness"],
      schemaType: "Report", noindex: false,
      relatedStories: [{ title: "Digital Detox: A Practical Guide", slug: "digital-detox-practical-guide" }],
      hashtags: ["#MentalHealth", "#DigitalWellness", "#Psychology"],
    },
    {
      title: "Emerging Markets Report: Technology Hubs Driving Economic Growth",
      subtitle: "How tech ecosystems in developing nations are reshaping the global economy",
      slug: "emerging-markets-technology-hubs-economic-growth",
      summary: "This report analyzes the rise of technology hubs in emerging markets across Asia, Africa, and Latin America, examining how startup ecosystems, digital infrastructure, and innovation policies are driving unprecedented economic growth.",
      body: makeBody("Emerging Markets Technology Hubs", 5),
      heroImage: { url: IMG.business3, alt: "Modern tech office in emerging market city with diverse team", caption: "Technology hub in Bangalore driving economic growth", credit: "Emerging Markets Institute", title: "Emerging Markets Tech Report", description: "How tech hubs are driving economic growth in developing nations" },
      category: catMap["business-finance"], subCategory: subCatByName["Startups"],
      tags: [tagByName["Economy"], tagByName["Innovation"], tagByName["Blockchain"]],
      topics: ["Emerging Markets", "Technology Hubs", "Startup Ecosystems", "Economic Development"],
      location: "Global", readingTime: 11, status: "published",
      author: admin._id, createdBy: admin._id,
      publishedAt: new Date("2026-05-20T14:00:00Z"), publishDate: new Date("2026-05-20"),
      isTopStory: false, views: 7200, savedCount: 980,
      seoTitle: "Emerging Markets Tech Hubs Driving Growth | NewsOnline",
      metaDescription: "Analysis of technology hubs in emerging markets across Asia, Africa, and Latin America reveals how startup ecosystems are driving unprecedented economic transformation.",
      focusKeyword: "emerging markets technology hubs economic growth",
      targetKeywords: ["tech hubs emerging markets", "startup ecosystem developing nations", "digital economy growth"],
      semanticKeywords: ["innovation hubs", "economic development", "tech entrepreneurship"],
      searchIntent: "informational", targetAudience: "Investors, entrepreneurs, economic developers",
      articleSection: "Business & Finance",
      canonicalUrl: "https://newsonline.com/reports/emerging-markets-technology-hubs-economic-growth",
      ogTitle: "Tech Hubs in Emerging Markets: A $500B Opportunity", ogDescription: "How startup ecosystems in developing nations are reshaping the global economy.",
      ogImage: IMG.og, twitterTitle: "Emerging market tech hubs driving $500B growth", twitterDescription: "Analysis of how technology ecosystems transform developing economies.",
      metaKeywords: ["emerging markets", "technology hubs", "startups", "economic growth", "innovation"],
      schemaType: "Report", noindex: false,
      relatedStories: [{ title: "Top 10 Startup Ecosystems to Watch in 2026", slug: "top-startup-ecosystems-2026" }],
      hashtags: ["#EmergingMarkets", "#TechHubs", "#Innovation"],
    },
  ];
  const reports = await Report.create(reportData);
  console.log(`✓ Created ${reports.length} reports with full SEO fields`);

  // ── 7. Breaking News ─────────────────────────────────────
  const breakingData = [
    { title: "AI Breakthrough in Medical Diagnostics", slug: "ai-medical-breakthrough", isLive: true, priority: 1 },
    { title: "Historic Climate Deal Signed in Geneva", slug: "climate-deal-geneva", isLive: true, priority: 2 },
    { title: "SpaceX Mars Mission Successfully Launches", slug: "spacex-mars-launch", isLive: true, priority: 3 },
    { title: "Federal Reserve Signals Rate Cuts", slug: "fed-rate-cuts-signal", isLive: true, priority: 4 },
    { title: "Global Cybersecurity Alliance Formed", slug: "cybersecurity-alliance", isLive: false, priority: 5 },
  ];
  const breakingNewsItems = await BreakingNews.create(breakingData);
  console.log(`✓ Created ${breakingNewsItems.length} breaking news items`);

  // ── 8. Newsletter subscriber ───────────────────────────────
  await Newsletter.create({
    email: "demo@newsonline.com", name: "Demo User",
    status: "subscribed", source: "homepage",
  });
  console.log(`✓ Created 1 newsletter subscriber`);

  // ── 9. Comments ────────────────────────────────────────────
  const commentData = [
    { article: newsArticles[0]._id, articleSlug: newsArticles[0].slug, articleTitle: newsArticles[0].title, author: "John Smith", email: "john@example.com", text: "This is truly remarkable! The potential for AI in healthcare is enormous. I'm excited to see how this develops further.", status: "approved" },
    { article: newsArticles[0]._id, articleSlug: newsArticles[0].slug, articleTitle: newsArticles[0].title, author: "Sarah Lee", email: "sarah@example.com", text: "As a healthcare professional, I can confirm that this technology is already making a difference in our diagnostic processes. Great article!", status: "approved" },
    { article: newsArticles[1]._id, articleSlug: newsArticles[1].slug, articleTitle: newsArticles[1].title, author: "Mike Johnson", email: "mike@example.com", text: "Finally, real action on climate change. Let's hope all nations follow through on their commitments.", status: "approved" },
    { article: reports[0]._id, articleSlug: reports[0].slug, articleTitle: reports[0].title, author: "Dr. Amanda Foster", email: "amanda@example.com", text: "Excellent analysis. The decline in media freedom is particularly concerning and needs urgent attention.", status: "approved" },
  ];
  // The Comment model expects article to reference Report, but for News we can still test
  await Comment.create(commentData);
  console.log(`✓ Created ${commentData.length} comments`);

  // ── 10. Navigation Config ──────────────────────────────────
  const navItems = [
    { label: "Home", type: "custom", url: "/", order: 0, visible: true, openInNewTab: false },
    { label: "Technology", type: "category", category: catMap["technology"], order: 1, visible: true, children: [
      { label: "AI & Machine Learning", type: "subcategory", subCategory: subCatByName["Artificial Intelligence"], url: "/category/technology/artificial-intelligence", order: 0 },
      { label: "Cybersecurity", type: "subcategory", subCategory: subCatByName["Cybersecurity"], url: "/category/technology/cybersecurity", order: 1 },
      { label: "Mobile & Apps", type: "subcategory", subCategory: subCatByName["Mobile & Apps"], url: "/category/technology/mobile-apps", order: 2 },
    ]},
    { label: "Politics", type: "category", category: catMap["politics"], order: 2, visible: true },
    { label: "Business", type: "category", category: catMap["business-finance"], order: 3, visible: true, badgeText: "Live", badgeTone: "live" },
    { label: "Sports", type: "category", category: catMap["sports"], order: 4, visible: true },
    { label: "Health", type: "category", category: catMap["health-wellness"], order: 5, visible: true },
    { label: "Entertainment", type: "category", category: catMap["entertainment"], order: 6, visible: true },
    { label: "Science", type: "category", category: catMap["science-space"], order: 7, visible: true },
    { label: "World", type: "category", category: catMap["world-news"], order: 8, visible: true },
    { label: "Opinion", type: "custom", url: "/opinion", order: 9, visible: true, openInNewTab: false },
  ];
  await NavigationConfig.create({
    name: "Main Navigation", location: "header", status: "published", isActive: true,
    items: navItems,
    settings: { showLogo: true, showSearch: true, showAuthLinks: true, sticky: true, maxDepth: 2 },
  });
  console.log(`✓ Created navigation config with ${navItems.length} items`);

  // ── Done ──────────────────────────────────────────────────
  console.log("\n================================================");
  console.log("  SEED COMPLETE! Your demo data is ready.");
  console.log("================================================");
  console.log("\n  Admin Login:");
  console.log("    Email:    admin@newsonline.com");
  console.log("    Password: admin123");
  console.log(`\n  Content:`);
  console.log(`    Categories:     ${categories.length}`);
  console.log(`    SubCategories:  ${subCategories.length}`);
  console.log(`    Tags:           ${tags.length}`);
  console.log(`    News Articles:  ${newsArticles.length}`);
  console.log(`    Reports:        ${reports.length}`);
  console.log(`    Breaking News:  ${breakingNewsItems.length}`);
  console.log(`    Comments:       ${commentData.length}`);
  console.log("\n  Image credit: All images from Unsplash");
  console.log("================================================\n");

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
