const { seoContentFieldNames } = require("../models/seoContentFields");

const legacyToCamel = {
  seo_title: "seoTitle",
  meta_title: "seoTitle",
  meta_description: "metaDescription",
  meta_keywords: "metaKeywords",
  focus_keyword: "focusKeyword",
  semantic_keywords: "semanticKeywords",
  entity_keywords: "entityKeywords",
  search_intent: "searchIntent",
  canonical_url: "canonicalUrl",
  og_title: "ogTitle",
  og_description: "ogDescription",
  og_image: "ogImage",
  og_image_alt: "ogImageAlt",
  twitter_title: "twitterTitle",
  twitter_description: "twitterDescription",
  twitter_image_alt: "twitterImageAlt",
  sitemap_include: "includeInSitemap",
  robots_index: "allowIndexing",
  schema_type: "schemaType",
  schema_json: "schemaJson",
  internal_links: "internalLinks",
  external_links: "externalLinks",
  copyright_owner: "copyrightOwner",
  copyright_url: "copyrightUrl",
  license_name: "licenseName",
  license_url: "licenseUrl",
  rights_usage_terms: "rightsUsageTerms",
  image_title: "imageTitle",
  image_caption: "imageCaption",
  image_credit: "imageCredit",
  image_description: "imageDescription",
  image_alt: "imageAlt",
  social_alt_text: "socialAltText",
  location_label: "locationLabel",
};

const camelToLegacy = Object.entries(legacyToCamel).reduce((acc, [legacy, camel]) => {
  if (!acc[camel]) acc[camel] = legacy;
  return acc;
}, {});

function pickSeoPayload(body = {}) {
  const payload = seoContentFieldNames.reduce((acc, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) acc[field] = body[field];
    return acc;
  }, {});

  Object.entries(legacyToCamel).forEach(([legacy, camel]) => {
    if (payload[legacy] !== undefined && payload[camel] === undefined) payload[camel] = payload[legacy];
    if (payload[camel] !== undefined && payload[legacy] === undefined) payload[legacy] = payload[camel];
  });

  return payload;
}

function mergeLegacySeo(body = {}) {
  const seo = body.seo || {};
  const payload = pickSeoPayload(body);
  if (seo.metaTitle && !payload.meta_title) payload.meta_title = seo.metaTitle;
  if (seo.metaTitle && !payload.seoTitle) payload.seoTitle = seo.metaTitle;
  if (seo.metaDescription && !payload.meta_description) payload.meta_description = seo.metaDescription;
  if (seo.metaDescription && !payload.metaDescription) payload.metaDescription = seo.metaDescription;
  if (seo.focusKeyword && !payload.focus_keyword) payload.focus_keyword = seo.focusKeyword;
  if (seo.focusKeyword && !payload.focusKeyword) payload.focusKeyword = seo.focusKeyword;
  if (seo.keywords && !payload.meta_keywords) payload.meta_keywords = seo.keywords;
  if (seo.keywords && !payload.metaKeywords) payload.metaKeywords = seo.keywords;
  if (seo.targetKeywords && !payload.secondary_keywords) payload.secondary_keywords = seo.targetKeywords;
  if (seo.canonicalUrl && !payload.canonical_url) payload.canonical_url = seo.canonicalUrl;
  if (seo.canonicalUrl && !payload.canonicalUrl) payload.canonicalUrl = seo.canonicalUrl;
  if (seo.schemaType && !payload.schema_type) payload.schema_type = seo.schemaType;
  if (seo.schemaType && !payload.schemaType) payload.schemaType = seo.schemaType;
  if (seo.ogImage && !payload.og_image) payload.og_image = seo.ogImage;
  if (seo.ogImage && !payload.ogImage) payload.ogImage = seo.ogImage;
  if (seo.ogTitle && !payload.og_title) payload.og_title = seo.ogTitle;
  if (seo.ogTitle && !payload.ogTitle) payload.ogTitle = seo.ogTitle;
  if (seo.ogDescription && !payload.og_description) payload.og_description = seo.ogDescription;
  if (seo.ogDescription && !payload.ogDescription) payload.ogDescription = seo.ogDescription;
  if (seo.ogImageAlt && !payload.og_image_alt) payload.og_image_alt = seo.ogImageAlt;
  if (seo.ogImageAlt && !payload.ogImageAlt) payload.ogImageAlt = seo.ogImageAlt;
  if (seo.twitterTitle && !payload.twitter_title) payload.twitter_title = seo.twitterTitle;
  if (seo.twitterTitle && !payload.twitterTitle) payload.twitterTitle = seo.twitterTitle;
  if (seo.twitterDescription && !payload.twitter_description) payload.twitter_description = seo.twitterDescription;
  if (seo.twitterDescription && !payload.twitterDescription) payload.twitterDescription = seo.twitterDescription;
  if (seo.twitterImageAlt && !payload.twitter_image_alt) payload.twitter_image_alt = seo.twitterImageAlt;
  if (seo.twitterImageAlt && !payload.twitterImageAlt) payload.twitterImageAlt = seo.twitterImageAlt;
  if (seo.copyrightOwner && !payload.copyright_owner) payload.copyright_owner = seo.copyrightOwner;
  if (seo.copyrightOwner && !payload.copyrightOwner) payload.copyrightOwner = seo.copyrightOwner;
  if (seo.copyrightUrl && !payload.copyright_url) payload.copyright_url = seo.copyrightUrl;
  if (seo.copyrightUrl && !payload.copyrightUrl) payload.copyrightUrl = seo.copyrightUrl;
  if (seo.licenseName && !payload.license_name) payload.license_name = seo.licenseName;
  if (seo.licenseName && !payload.licenseName) payload.licenseName = seo.licenseName;
  if (seo.licenseUrl && !payload.license_url) payload.license_url = seo.licenseUrl;
  if (seo.licenseUrl && !payload.licenseUrl) payload.licenseUrl = seo.licenseUrl;
  if (seo.rightsUsageTerms && !payload.rights_usage_terms) payload.rights_usage_terms = seo.rightsUsageTerms;
  if (seo.rightsUsageTerms && !payload.rightsUsageTerms) payload.rightsUsageTerms = seo.rightsUsageTerms;
  if (seo.imageTitle && !payload.image_title) payload.image_title = seo.imageTitle;
  if (seo.imageTitle && !payload.imageTitle) payload.imageTitle = seo.imageTitle;
  if (seo.imageCaption && !payload.image_caption) payload.image_caption = seo.imageCaption;
  if (seo.imageCaption && !payload.imageCaption) payload.imageCaption = seo.imageCaption;
  if (seo.imageDescription && !payload.image_description) payload.image_description = seo.imageDescription;
  if (seo.imageDescription && !payload.imageDescription) payload.imageDescription = seo.imageDescription;
  if (seo.imageAlt && !payload.image_alt) payload.image_alt = seo.imageAlt;
  if (seo.imageAlt && !payload.imageAlt) payload.imageAlt = seo.imageAlt;
  if (seo.imageCredit && !payload.image_credit) payload.image_credit = seo.imageCredit;
  if (seo.imageCredit && !payload.imageCredit) payload.imageCredit = seo.imageCredit;
  if (seo.noindex !== undefined && payload.noindex === undefined) payload.noindex = seo.noindex;
  if (seo.socialAltText && !payload.social_alt_text) payload.social_alt_text = seo.socialAltText;
  if (seo.socialAltText && !payload.socialAltText) payload.socialAltText = seo.socialAltText;
  if (seo.locationLabel && !payload.location_label) payload.location_label = seo.locationLabel;
  if (seo.locationLabel && !payload.locationLabel) payload.locationLabel = seo.locationLabel;
  if (seo.language && !payload.language) payload.language = seo.language;
  if (seo.country && !payload.country) payload.country = seo.country;
  if (seo.region && !payload.region) payload.region = seo.region;
  if (seo.city && !payload.city) payload.city = seo.city;
  if (seo.latitude !== undefined && payload.latitude === undefined) payload.latitude = seo.latitude;
  if (seo.longitude !== undefined && payload.longitude === undefined) payload.longitude = seo.longitude;
  if (seo.includeInSitemap !== undefined && payload.includeInSitemap === undefined) payload.includeInSitemap = seo.includeInSitemap;
  if (seo.includeInSitemap !== undefined && payload.include_in_sitemap === undefined) payload.include_in_sitemap = seo.includeInSitemap;
  if (seo.allowIndexing !== undefined && payload.allowIndexing === undefined) payload.allowIndexing = seo.allowIndexing;
  if (seo.allowIndexing !== undefined && payload.allow_indexing === undefined) payload.allow_indexing = seo.allowIndexing;
  return payload;
}

function applySeoPayload(document, body = {}) {
  Object.entries(mergeLegacySeo(body)).forEach(([field, value]) => {
    document[field] = value;
  });
}

module.exports = {
  camelToLegacy,
  legacyToCamel,
  pickSeoPayload,
  mergeLegacySeo,
  applySeoPayload,
};
