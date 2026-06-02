import { blocksToHtml } from "./blocksToHtml";

export const emptyImage = () => ({
  id: crypto.randomUUID(),
  url: "",
  caption: "",
  credit: "",
  alt: "",
  sourceUrl: "",
  license: "",
    focalPoint: "center",
    role: "inline",
    alignment: "center",
    cropX: 50,
    cropY: 50,
    zoom: 100,
    rotate: 0,
    displayWidth: 760,
    aspectRatio: "auto",
  });

export const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value];
};

export const normalizeImage = (image = {}) => {
  if (!image) return emptyImage();
  if (typeof image === "string") {
    return { ...emptyImage(), url: image };
  }

  return {
    id: image.id || image._id || crypto.randomUUID(),
    url: image.url || image.src || "",
    caption: image.caption || image.title || "",
    credit: image.credit || "",
    alt: image.alt || "",
    sourceUrl: image.sourceUrl || image.source || "",
    license: image.license || "",
    focalPoint: image.focalPoint || "center",
    role: image.role || "inline",
    alignment: image.alignment || "center",
    cropX: Number(image.cropX) || 50,
    cropY: Number(image.cropY) || 50,
    zoom: Number(image.zoom) || 100,
    rotate: Number(image.rotate) || 0,
    displayWidth: Number(image.displayWidth) || 760,
    aspectRatio: image.aspectRatio || "auto",
  };
};

export const normalizeBlockType = (type) => {
  if (!type || type === "text") return "paragraph";
  return type;
};

export const normalizeBlock = (block = {}, index = 0) => {
  const type = normalizeBlockType(
    block.type || block.blockType || block.kind || block.data?.type
  );
  const content =
    block.content ??
    block.text ??
    block.value ??
    block.data?.text ??
    block.data?.content ??
    block.url ??
    block.data?.url ??
    "";

  return {
    id: block.id || block._id || `block-${index}`,
    type,
    content: String(content || ""),
    inlineImages: asArray(
      block.inlineImages || block.inlineImage || block.imagesInline || block.data?.inlineImages
    ).map(normalizeImage),
    multiImages: asArray(
      block.multiImages || block.gallery || block.images || block.data?.multiImages
    ).map(normalizeImage),
  };
};

export const normalizeBlocks = (blocks = []) =>
  asArray(blocks).map((block, index) => normalizeBlock(block, index));

export const isLegacyBlock = (block = {}) => {
  if (!block || typeof block !== "object") return false;
  return (
    !block.id ||
    !block.type ||
    block.type === "text" ||
    Boolean(block.blockType || block.kind || block.data?.type) ||
    block.text != null ||
    block.value != null ||
    block.data?.text != null ||
    block.data?.content != null ||
    block.url != null ||
    block.data?.url != null ||
    block.inlineImage != null ||
    block.imagesInline != null ||
    block.gallery != null ||
    block.images != null
  );
};

export const extractLegacyBlocks = (source = {}) => {
  if (Array.isArray(source?.blocks)) return source.blocks;
  if (source?.blocks && Array.isArray(source.blocks.value)) return source.blocks.value;
  if (Array.isArray(source?.bodyBlocks)) return source.bodyBlocks;
  return [];
};

const resolveLegacyBlockId = (key, blocks) => {
  if (blocks[Number(key)]?.id) return blocks[Number(key)].id;
  return String(key || "global");
};

export const normalizeThreadEntry = (entry, kind = "comment") => {
  if (kind === "suggestion") {
    if (typeof entry === "string") return { suggestedText: entry, status: "pending" };
    return {
      ...entry,
      suggestedText: entry?.suggestedText || entry?.text || "",
      assignee: entry?.assignee || "",
      status: entry?.status || "pending",
    };
  }

  if (typeof entry === "string") return { text: entry, author: "Anonymous" };
  return {
    ...entry,
    text: entry?.text || "",
    assignee: entry?.assignee || "",
    author: entry?.author || "Anonymous",
    resolved: !!entry?.resolved,
  };
};

export const toBlockMapWithStats = (value, blocks = [], kind = "comment") => {
  let total = 0;
  let converted = 0;

  if (Array.isArray(value)) {
    const map = value.reduce((acc, entry) => {
      total += 1;
      const blockId =
        entry?.blockId ||
        blocks[Number(entry?.blockIndex)]?.id ||
        blocks[Number(entry?.index)]?.id ||
        "global";
      const usedLegacyIndex = !entry?.blockId && (entry?.blockIndex != null || entry?.index != null);
      const usedLegacyEntryShape = typeof entry === "string";
      if (usedLegacyIndex || usedLegacyEntryShape) converted += 1;
      if (!acc[blockId]) acc[blockId] = [];
      acc[blockId].push(normalizeThreadEntry(entry, kind));
      return acc;
    }, {});
    return { map, total, converted };
  }

  if (value && typeof value === "object") {
    const map = Object.entries(value).reduce((acc, [key, entries]) => {
      const blockId = resolveLegacyBlockId(key, blocks);
      const normalizedEntries = asArray(entries).map((entry) => normalizeThreadEntry(entry, kind));
      total += normalizedEntries.length;
      converted += normalizedEntries.length;
      acc[blockId] = normalizedEntries;
      return acc;
    }, {});
    return { map, total, converted };
  }

  return { map: {}, total: 0, converted: 0 };
};

export const toBlockMap = (value, blocks = [], kind = "comment") =>
  toBlockMapWithStats(value, blocks, kind).map;

export const flattenBlockMap = (map = {}) =>
  Object.entries(map).flatMap(([blockId, entries]) =>
    (entries || []).map((entry) => ({ ...entry, blockId }))
  );

export const normalizeTags = (tags) =>
  asArray(tags)
    .map((tag) => {
      if (typeof tag === "string") return tag;
      return tag?._id || tag?.id || "";
    })
    .filter(Boolean);

export const sanitizeSlug = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

export const migrateReportEditorData = (data = {}) => {
  const sourceBlocks = asArray(extractLegacyBlocks(data));
  const migratedBlocks = normalizeBlocks(sourceBlocks);
  const blocksConverted = sourceBlocks.filter((block) => isLegacyBlock(block)).length;

  const commentStats = toBlockMapWithStats(data.comments, migratedBlocks, "comment");
  const suggestionStats = toBlockMapWithStats(data.suggestions, migratedBlocks, "suggestion");

  const richTextFallback =
    data.richText ||
    (migratedBlocks.length === 0 && typeof data.body === "string" ? data.body : "");
  const usedBodyFallback = !data.richText && migratedBlocks.length === 0 && typeof data.body === "string";

  return {
    form: {
      title: data.title || "",
      slug: data.slug || "",
      subtitle: data.subtitle || "",
      summary: data.summary || "",
      category: data.category?._id || data.category || "",
      subCategory: data.subCategory?._id || data.subCategory || "",
      location: data.location || "",
      status: data.status || "draft",
      seoTitle: data.seo?.metaTitle || "",
      seoDesc: data.seo?.metaDescription || "",
      seoFocusKeyword: data.seo?.focusKeyword || "",
      seoKeywords: data.seo?.keywords?.join(",") || "",
      seoTargetKeywords: data.seo?.targetKeywords?.join(",") || "",
      seoCanonicalUrl: data.seo?.canonicalUrl || "",
      seoRobots: data.seo?.robots || "index,follow",
      seoAuthorName: data.seo?.authorName || "",
      seoAuthorProfileId:
        data.seo?.authorProfileId ||
        (data.author && typeof data.author === "object" ? String(data.author._id || "") : String(data.author || "")),
      seoPublisherName: data.seo?.publisherName || "News Online",
      seoPublisherProfileId: data.seo?.publisherProfileId || "",
      seoPublisherLogo: data.seo?.publisherLogo || "",
      seoSchemaType: data.seo?.schemaType || "NewsArticle",
      seoArticleSection: data.seo?.articleSection || "",
      seoOgTitle: data.seo?.ogTitle || "",
      seoOgDescription: data.seo?.ogDescription || "",
      seoOgImageAlt: data.seo?.ogImageAlt || "",
      seoTwitterTitle: data.seo?.twitterTitle || "",
      seoTwitterDescription: data.seo?.twitterDescription || "",
      seoTwitterImageAlt: data.seo?.twitterImageAlt || "",
      seoImageTitle: data.seo?.imageTitle || "",
      seoImageCaption: data.seo?.imageCaption || "",
      seoImageDescription: data.seo?.imageDescription || "",
      seoImageAlt: data.seo?.imageAlt || "",
      seoSocialAltText: data.seo?.socialAltText || "",
      seoCopyrightOwner: data.seo?.copyrightOwner || "",
      seoCopyrightUrl: data.seo?.copyrightUrl || "",
      seoLicenseName: data.seo?.licenseName || "",
      seoLicenseUrl: data.seo?.licenseUrl || "",
      seoRightsUsageTerms: data.seo?.rightsUsageTerms || "",
      seoLocationLabel: data.seo?.locationLabel || "",
      seoLanguage: data.seo?.language || "",
      seoCountry: data.seo?.country || "",
      seoRegion: data.seo?.region || "",
      seoCity: data.seo?.city || "",
      seoLatitude: data.seo?.latitude ?? "",
      seoLongitude: data.seo?.longitude ?? "",
      seoIncludeInSitemap: data.seo?.includeInSitemap ?? true,
      seoAllowIndexing: data.seo?.allowIndexing ?? true,
      publishDate: data.publishDate ? new Date(data.publishDate) : null,
    },
    heroImage: data.heroImage ? normalizeImage(data.heroImage) : null,
    inlineImages: asArray(data.inlineImages).map(normalizeImage),
    multiImages: asArray(data.multiImages).map(normalizeImage),
    blocks: migratedBlocks,
    richText: richTextFallback,
    liveUpdates: asArray(data.liveUpdates).map((item) => ({
      time: item?.time || "",
      content: item?.content || "",
    })),
    tags: normalizeTags(data.tags),
    commentsByBlock: commentStats.map,
    suggestionsByBlock: suggestionStats.map,
    migrationReport: {
      reportId: data._id || "draft",
      blocks: {
        total: migratedBlocks.length,
        converted: blocksConverted,
      },
      comments: {
        total: commentStats.total,
        converted: commentStats.converted,
      },
      suggestions: {
        total: suggestionStats.total,
        converted: suggestionStats.converted,
      },
      richTextFromBodyFallback: usedBodyFallback,
      totalConverted: blocksConverted + commentStats.converted + suggestionStats.converted,
    },
  };
};

export const buildReportEditorPayload = ({
  form,
  heroImage,
  inlineImages,
  multiImages,
  blocks,
  richText,
  liveUpdates,
  tags,
  commentsByBlock,
  suggestionsByBlock,
}) => {
  const cleanKeywords = String(form.seoKeywords || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const targetKeywords = String(form.seoTargetKeywords || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const normalizedBlocks = normalizeBlocks(blocks);
  const comments = flattenBlockMap(commentsByBlock);
  const suggestions = flattenBlockMap(suggestionsByBlock);
  const blocksHtml = blocksToHtml(normalizedBlocks);
  const body = `${blocksHtml}${richText || ""}`;

  return {
    title: form.title,
    slug: sanitizeSlug(form.slug || form.title),
    subtitle: form.subtitle,
    summary: form.summary,
    body,
    richText,
    blocks: normalizedBlocks,
    heroImage,
    inlineImages,
    multiImages,
    location: form.location,
    status: form.status,
    category: form.category || null,
    subCategory: form.subCategory || null,
    tags,
    liveUpdates,
    comments,
    suggestions,
    publishDate: form.publishDate,
    seo: {
      metaTitle: form.seoTitle,
      metaDescription: form.seoDesc,
      focusKeyword: form.seoFocusKeyword,
      keywords: cleanKeywords,
      targetKeywords,
      canonicalUrl: form.seoCanonicalUrl,
      robots: form.seoRobots || "index,follow",
      authorName: form.seoAuthorName,
      authorProfileId: form.seoAuthorProfileId,
      publisherName: form.seoPublisherName,
      publisherProfileId: form.seoPublisherProfileId,
      publisherLogo: form.seoPublisherLogo,
      schemaType: form.seoSchemaType || "NewsArticle",
      articleSection: form.seoArticleSection,
      ogTitle: form.seoOgTitle,
      ogDescription: form.seoOgDescription,
      ogImageAlt: form.seoOgImageAlt,
      twitterTitle: form.seoTwitterTitle,
      twitterDescription: form.seoTwitterDescription,
      twitterImageAlt: form.seoTwitterImageAlt,
      imageTitle: form.seoImageTitle,
      imageCaption: form.seoImageCaption,
      imageDescription: form.seoImageDescription,
      imageAlt: form.seoImageAlt,
      socialAltText: form.seoSocialAltText,
      copyrightOwner: form.seoCopyrightOwner,
      copyrightUrl: form.seoCopyrightUrl,
      licenseName: form.seoLicenseName,
      licenseUrl: form.seoLicenseUrl,
      rightsUsageTerms: form.seoRightsUsageTerms,
      locationLabel: form.seoLocationLabel,
      language: form.seoLanguage,
      country: form.seoCountry,
      region: form.seoRegion,
      city: form.seoCity,
      latitude: form.seoLatitude,
      longitude: form.seoLongitude,
      includeInSitemap: form.seoIncludeInSitemap,
      allowIndexing: form.seoAllowIndexing,
    },
  };
};

export const validateReportEditorPayload = (payload, { currentRole = "guest", contentType = "report" } = {}) => {
  const errors = {};
  if (!payload.title?.trim()) errors.title = "Title is required.";
  if (!payload.summary?.trim()) errors.summary = "Summary is required.";
  if (!payload.category) errors.category = "Category is required.";

  const hasBlocks = payload.blocks?.some(
    (block) =>
      String(block.content || "").replace(/<[^>]*>/g, "").trim() ||
      block.inlineImages?.length ||
      block.multiImages?.length
  );
  const hasRichText = String(payload.richText || "").replace(/<[^>]*>/g, "").trim();
  if (!hasBlocks && !hasRichText) errors.content = "Add story content in blocks or the rich text editor.";

  if (payload.status === "published" && currentRole !== "admin") {
    errors.status = `Only admin can publish ${contentType === "news" ? "news" : "reports"}.`;
  }

  return errors;
};

export const hydrateReportEditorDraftPayload = (payload = {}) => ({
  form: {
    title: payload.title || "",
    slug: payload.slug || "",
    subtitle: payload.subtitle || "",
    summary: payload.summary || "",
    category: payload.category || "",
    subCategory: payload.subCategory || "",
    location: payload.location || "",
    status: payload.status || "draft",
    seoTitle: payload.seo?.metaTitle || "",
    seoDesc: payload.seo?.metaDescription || "",
    seoFocusKeyword: payload.seo?.focusKeyword || "",
    seoKeywords: Array.isArray(payload.seo?.keywords) ? payload.seo.keywords.join(",") : "",
    seoTargetKeywords: Array.isArray(payload.seo?.targetKeywords) ? payload.seo.targetKeywords.join(",") : "",
    seoCanonicalUrl: payload.seo?.canonicalUrl || "",
    seoRobots: payload.seo?.robots || "index,follow",
    seoAuthorName: payload.seo?.authorName || "",
    seoAuthorProfileId: payload.seo?.authorProfileId || "",
    seoPublisherName: payload.seo?.publisherName || "News Online",
    seoPublisherProfileId: payload.seo?.publisherProfileId || "",
    seoPublisherLogo: payload.seo?.publisherLogo || "",
    seoSchemaType: payload.seo?.schemaType || "NewsArticle",
    seoArticleSection: payload.seo?.articleSection || "",
    seoOgTitle: payload.seo?.ogTitle || "",
    seoOgDescription: payload.seo?.ogDescription || "",
    seoOgImageAlt: payload.seo?.ogImageAlt || "",
    seoTwitterTitle: payload.seo?.twitterTitle || "",
    seoTwitterDescription: payload.seo?.twitterDescription || "",
    seoTwitterImageAlt: payload.seo?.twitterImageAlt || "",
    seoImageTitle: payload.seo?.imageTitle || "",
    seoImageCaption: payload.seo?.imageCaption || "",
    seoImageDescription: payload.seo?.imageDescription || "",
    seoImageAlt: payload.seo?.imageAlt || "",
    seoSocialAltText: payload.seo?.socialAltText || "",
    seoCopyrightOwner: payload.seo?.copyrightOwner || "",
    seoCopyrightUrl: payload.seo?.copyrightUrl || "",
    seoLicenseName: payload.seo?.licenseName || "",
    seoLicenseUrl: payload.seo?.licenseUrl || "",
    seoRightsUsageTerms: payload.seo?.rightsUsageTerms || "",
    seoLocationLabel: payload.seo?.locationLabel || "",
    seoLanguage: payload.seo?.language || "",
    seoCountry: payload.seo?.country || "",
    seoRegion: payload.seo?.region || "",
    seoCity: payload.seo?.city || "",
    seoLatitude: payload.seo?.latitude ?? "",
    seoLongitude: payload.seo?.longitude ?? "",
    seoIncludeInSitemap: payload.seo?.includeInSitemap ?? true,
    seoAllowIndexing: payload.seo?.allowIndexing ?? true,
    publishDate: payload.publishDate ? new Date(payload.publishDate) : null,
  },
  heroImage: payload.heroImage || null,
  inlineImages: asArray(payload.inlineImages).map(normalizeImage),
  multiImages: asArray(payload.multiImages).map(normalizeImage),
  blocks: normalizeBlocks(payload.blocks || []),
  richText: payload.richText || "",
  liveUpdates: asArray(payload.liveUpdates),
  tags: normalizeTags(payload.tags),
  commentsByBlock: toBlockMap(payload.comments || [], payload.blocks || [], "comment"),
  suggestionsByBlock: toBlockMap(payload.suggestions || [], payload.blocks || [], "suggestion"),
});
