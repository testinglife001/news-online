# SEO Field Normalization Migration Plan

## Audit Summary

Existing content models contain three naming families:

- Legacy nested SEO fields: `seo.metaTitle`, `seo.metaDescription`, `seo.focusKeyword`, `seo.canonicalUrl`.
- Transitional snake_case fields: `seo_title`, `meta_description`, `focus_keyword`, `canonical_url`, `schema_type`.
- Canonical camelCase fields required going forward: `seoTitle`, `metaDescription`, `focusKeyword`, `canonicalUrl`, `schemaType`.

The migration is intentionally additive. No old field is removed in this phase.

## Field Mapping

| Group | Old field | New canonical field | Notes |
| --- | --- | --- | --- |
| SEO | `seo.metaTitle` | `seoTitle` | `meta_title` and `seo_title` remain deprecated aliases. |
| SEO | `seo_title` | `seoTitle` | Kept for backward compatibility. |
| SEO | `meta_title` | `seoTitle` | Duplicate title field; canonical title is `seoTitle`. |
| SEO | `seo.metaDescription` | `metaDescription` | `summary` and `excerpt` remain content fields. |
| SEO | `meta_description` | `metaDescription` | Deprecated alias. |
| SEO | `seo.keywords`, `meta_keywords` | `metaKeywords` | Arrays are merged and deduplicated. |
| SEO | `seo.focusKeyword`, `focus_keyword` | `focusKeyword` | Canonical search keyword. |
| SEO | `semantic_keywords` | `semanticKeywords` | AI/entity retrieval keywords. |
| SEO | `entity_keywords` | `entityKeywords` | Knowledge graph entities. |
| SEO | `search_intent` | `searchIntent` | Intent classifier. |
| SEO | `seo.canonicalUrl`, `canonical_url` | `canonicalUrl` | Must be absolute HTTP/HTTPS. |
| Social | `og_title` | `ogTitle` | Open Graph title. |
| Social | `og_description` | `ogDescription` | Open Graph description. |
| Social | `seo.ogImage`, `og_image` | `ogImage` | Social/image preview. |
| Social | `twitter_title` | `twitterTitle` | Twitter/X title. |
| Social | `twitter_description` | `twitterDescription` | Twitter/X description. |
| Indexing | `robots_index` | `allowIndexing` | `robots_noindex` is derived. |
| Indexing | `sitemap_include` | `includeInSitemap` | Sitemap inclusion flag. |
| Indexing | status-derived | `isIndexed` | True after publish/indexing workflow. |
| Schema | `schema_type` | `schemaType` | JSON-LD type. |
| Schema | `schema_json` | `schemaJson` | Generated or curated JSON-LD. |
| Linking | `internal_links` | `internalLinks` | Internal linking graph. |
| Linking | `external_links` | `externalLinks` | External citations. |
| Linking | `related_news`, `related_reports`, `related_articles` | `relatedContent` | Unified related content list. |

## Migration Steps

1. Deploy additive schema fields and alias sync hooks.
2. Run dry run:
   `node server/scripts/migrate-seo-fields.js --dry-run`
3. Review counts and sampled documents.
4. Run write migration:
   `node server/scripts/migrate-seo-fields.js`
5. Keep legacy fields for one release cycle.
6. Update clients to submit camelCase fields only.
7. After analytics confirms no legacy writes, remove deprecated fields in a separate breaking migration.

## Backward Compatibility

Pre-validation hooks sync old and new names in both directions. Existing API clients can continue sending nested `seo.*` fields or snake_case fields while new clients use camelCase.

## Runtime Alias Getters

Models expose non-persistent virtual grouping getters for API/serializer adoption:

- `normalizedSeo`
- `coreContent`
- `seoGroup`
- `social`
- `discovery`
- `indexing`
- `schemaGroup`
- `linking`
- `media`

These group the current document into normalized sections without removing existing persisted fields.
