const axios = require("axios");
const { XMLParser } = require("fast-xml-parser");
const Source = require("../models/Source");
const IngestedStory = require("../models/IngestedStory");
const { buildMvpNewsPackage } = require("./aiNewsMvp.service");

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
});

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cleanText(value = "") {
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeTitle(value = "") {
  return cleanText(value)
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff ]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sourceDomain(url = "") {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function textSimilarity(left = "", right = "") {
  const a = new Set(normalizeTitle(left).split(" ").filter((word) => word.length > 2));
  const b = new Set(normalizeTitle(right).split(" ").filter((word) => word.length > 2));
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((word) => b.has(word)).length;
  const union = new Set([...a, ...b]).size;
  return intersection / union;
}

function firstText(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") return value["#text"] || value.href || value.url || "";
  return "";
}

function pickImage(item = {}) {
  const mediaContent = asArray(item["media:content"] || item.content).find((entry) => entry?.url);
  const mediaThumbnail = asArray(item["media:thumbnail"] || item.thumbnail).find((entry) => entry?.url);
  const enclosure = asArray(item.enclosure).find((entry) => entry?.url && String(entry.type || "").startsWith("image/"));
  return mediaContent?.url || mediaThumbnail?.url || enclosure?.url || "";
}

function normalizeRssItem(item = {}, source = {}) {
  const link = firstText(item.link) || item.guid?.["#text"] || item.guid || "";
  return {
    title: cleanText(firstText(item.title)),
    summary: cleanText(firstText(item.description || item["content:encoded"] || item.summary)),
    sourceUrl: cleanText(link),
    externalId: cleanText(firstText(item.guid) || link),
    imageUrl: pickImage(item),
    author: cleanText(firstText(item.author || item["dc:creator"])),
    publishedAt: item.pubDate || item.isoDate || item.published || item.updated,
    category: source.category || cleanText(firstText(asArray(item.category)[0])),
    language: source.language || "en",
    country: source.country,
    tags: [...new Set([...(source.defaultTags || []), ...asArray(item.category).map(firstText)].map((tag) => cleanText(tag).toLowerCase()).filter(Boolean))],
    raw: item,
  };
}

function normalizeAtomEntry(entry = {}, source = {}) {
  const link = asArray(entry.link).find((item) => item.href || item.url) || entry.link;
  return {
    title: cleanText(firstText(entry.title)),
    summary: cleanText(firstText(entry.summary || entry.content)),
    sourceUrl: cleanText(firstText(link)),
    externalId: cleanText(firstText(entry.id) || firstText(link)),
    imageUrl: pickImage(entry),
    author: cleanText(firstText(entry.author?.name || entry.author)),
    publishedAt: entry.published || entry.updated,
    category: source.category,
    language: source.language || "en",
    country: source.country,
    tags: source.defaultTags || [],
    raw: entry,
  };
}

function normalizeJsonItem(item = {}, source = {}) {
  const url = item.url || item.link || item.canonicalUrl || item.canonical_url || "";
  return {
    title: cleanText(item.title || item.headline),
    summary: cleanText(item.description || item.summary || item.excerpt),
    sourceUrl: cleanText(url),
    externalId: cleanText(item.id || item.guid || url),
    imageUrl: cleanText(item.imageUrl || item.image || item.urlToImage),
    author: cleanText(item.author),
    publishedAt: item.publishedAt || item.published_at || item.pubDate,
    category: source.category || item.category,
    language: source.language || item.language || "en",
    country: source.country || item.country,
    tags: [...new Set([...(source.defaultTags || []), ...asArray(item.tags)].map((tag) => cleanText(tag).toLowerCase()).filter(Boolean))],
    raw: item,
  };
}

async function fetchFeed(source) {
  const response = await axios.get(source.feedUrl, {
    timeout: Number(process.env.INGESTION_FETCH_TIMEOUT_MS) || 15000,
    headers: { "User-Agent": process.env.INGESTION_USER_AGENT || "NewsOnlineIngestion/1.0" },
  });

  if (source.type === "json" || source.type === "newsapi") {
    const data = response.data;
    const items = data.articles || data.items || data.results || [];
    return asArray(items).map((item) => normalizeJsonItem(item, source));
  }

  const parsed = parser.parse(response.data);
  if (parsed.feed?.entry) {
    return asArray(parsed.feed.entry).map((entry) => normalizeAtomEntry(entry, source));
  }

  const items = parsed.rss?.channel?.item || parsed.channel?.item || [];
  return asArray(items).map((item) => normalizeRssItem(item, source));
}

async function findDuplicate(candidate) {
  const urlMatch = candidate.sourceUrl ? await IngestedStory.findOne({ sourceUrl: candidate.sourceUrl }) : null;
  if (urlMatch) return { story: urlMatch, reason: "source_url" };

  const title = normalizeTitle(candidate.title);
  if (!title) return null;

  const sameDomain = await IngestedStory.find({
    sourceDomain: sourceDomain(candidate.sourceUrl),
    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
  }).limit(50);
  const titleMatch = sameDomain.find((story) => textSimilarity(story.title, candidate.title) >= 0.86);
  return titleMatch ? { story: titleMatch, reason: "similar_title_same_domain" } : null;
}

async function upsertIngestedStory(item, source, options = {}) {
  if (!item.title || !item.sourceUrl) {
    return { skipped: true, reason: "missing_title_or_url", item };
  }

  const duplicate = await findDuplicate(item);
  const payload = {
    source: source._id,
    sourceName: source.name,
    sourceUrl: item.sourceUrl,
    sourceDomain: sourceDomain(item.sourceUrl),
    externalId: item.externalId,
    title: item.title,
    normalizedTitle: normalizeTitle(item.title),
    summary: item.summary,
    imageUrl: item.imageUrl,
    author: item.author,
    publishedAt: item.publishedAt ? new Date(item.publishedAt) : undefined,
    category: item.category || source.category,
    language: item.language || source.language || "en",
    country: item.country || source.country,
    tags: item.tags || source.defaultTags || [],
    ingestionStatus: duplicate ? "duplicate" : (options.defaultStatus || "imported"),
    duplicateOf: duplicate?.story?._id,
    duplicateReason: duplicate?.reason,
    raw: item.raw || item,
    createdBy: options.userId,
  };

  const story = await IngestedStory.findOneAndUpdate(
    { sourceUrl: payload.sourceUrl },
    { $setOnInsert: payload },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const created = story.createdAt && story.updatedAt && story.createdAt.getTime() === story.updatedAt.getTime();
  return { story, created, duplicate: Boolean(duplicate) || story.ingestionStatus === "duplicate" };
}

const ingestSource = async (sourceId, options = {}) => {
  const source = await Source.findById(sourceId);
  if (!source) throw new Error("Source not found");
  if (source.status !== "active" && !options.force) throw new Error("Source is inactive");

  try {
    const items = await fetchFeed(source);
    const limit = Math.min(Number(options.limit) || Number(process.env.INGESTION_MAX_ITEMS_PER_SOURCE) || 30, 100);
    const results = [];

    for (const item of items.slice(0, limit)) {
      results.push(await upsertIngestedStory(item, source, { userId: options.userId }));
    }

    const imported = results.filter((item) => item.created && !item.duplicate).length;
    const duplicates = results.filter((item) => item.duplicate).length;
    source.lastFetchedAt = new Date();
    source.lastError = "";
    source.fetchStats = {
      fetched: items.length,
      imported,
      duplicates,
      failed: results.filter((item) => item.skipped).length,
    };
    await source.save();

    return { source, fetched: items.length, imported, duplicates, skipped: source.fetchStats.failed, results };
  } catch (error) {
    source.lastError = error.message;
    source.fetchStats = { ...(source.fetchStats || {}), failed: (source.fetchStats?.failed || 0) + 1 };
    await source.save();
    throw error;
  }
};

async function ingestActiveSources(options = {}) {
  const sources = await Source.find({ status: "active" }).sort({ updatedAt: -1 }).limit(Number(options.limitSources) || 25);
  const runs = [];
  for (const source of sources) {
    runs.push(await ingestSource(source._id, options));
  }
  return runs;
}

async function updateStoryStatus(storyId, status, { notes, userId } = {}) {
  const allowed = ["imported", "duplicate", "needs_fact_check", "verified", "rejected"];
  if (!allowed.includes(status)) throw new Error("Invalid ingestion status");
  const update = {
    ingestionStatus: status,
    "factCheck.notes": notes,
  };
  if (status === "verified") {
    update["factCheck.status"] = "passed";
    update["factCheck.checkedBy"] = userId;
    update["factCheck.checkedAt"] = new Date();
  }
  if (status === "rejected") {
    update["factCheck.status"] = "failed";
    update["factCheck.checkedBy"] = userId;
    update["factCheck.checkedAt"] = new Date();
  }
  const story = await IngestedStory.findByIdAndUpdate(storyId, update, { new: true, runValidators: true }).populate("source");
  if (!story) throw new Error("Ingested story not found");
  return story;
}

async function generatePackageForStory(storyId, options = {}) {
  const story = await IngestedStory.findById(storyId).populate("source");
  if (!story) throw new Error("Ingested story not found");
  if (!["verified", "needs_fact_check", "imported"].includes(story.ingestionStatus)) {
    throw new Error("Story status does not allow package generation");
  }
  const manifest = buildMvpNewsPackage({
    headline: story.title,
    source: story.sourceUrl,
    presenter: options.presenter || "Nira AI",
    lang: options.lang || [story.language, "en"].filter(Boolean).join(","),
    workflow: options.workflow,
    providers: options.providers,
  });
  story.generatedPackage = { manifest, generatedAt: new Date(), generatedBy: options.userId };
  if (story.ingestionStatus === "imported") story.ingestionStatus = "needs_fact_check";
  await story.save();
  return story;
}

module.exports = {
  fetchFeed,
  findDuplicate,
  generatePackageForStory,
  ingestActiveSources,
  ingestSource,
  normalizeTitle,
  textSimilarity,
  updateStoryStatus,
};
