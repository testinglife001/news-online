import { z } from "zod";

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const reportFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters.")
    .max(150, "Title must be under 150 characters."),

  slug: z
    .string()
    .trim()
    .max(120, "Slug must be under 120 characters.")
    .regex(slugRe, "Slug can only contain lowercase letters, numbers, and hyphens.")
    .optional()
    .or(z.literal("")),

  subtitle: z.string().max(300).optional().or(z.literal("")),

  summary: z
    .string()
    .trim()
    .min(10, "Summary must be at least 10 characters.")
    .max(500, "Summary must be under 500 characters."),

  category: z.string().min(1, "Select a category."),

  subCategory: z.string().optional().or(z.literal("")),

  location: z.string().max(200).optional().or(z.literal("")),

  status: z.string().min(1, "Status is required."),

  publishDate: z.union([z.date(), z.null(), z.undefined()]).optional(),

  seoTitle: z.string().max(70, "SEO title must be under 70 characters.").optional().or(z.literal("")),
  seoDesc: z.string().max(165, "Meta description must be under 165 characters.").optional().or(z.literal("")),
  seoFocusKeyword: z.string().max(100).optional().or(z.literal("")),
  seoCanonicalUrl: z.string().max(250).optional().or(z.literal("")),
  seoAuthorName: z.string().max(120).optional().or(z.literal("")),
  seoPublisherName: z.string().max(120).optional().or(z.literal("")),
  seoPublisherLogo: z.string().max(500).optional().or(z.literal("")),

  seoKeywords: z.string().max(500).optional().or(z.literal("")),
  seoTargetKeywords: z.string().max(500).optional().or(z.literal("")),
  seoRobots: z.string().max(50).optional().or(z.literal("")),
  seoSchemaType: z.string().max(80).optional().or(z.literal("")),
  seoArticleSection: z.string().max(80).optional().or(z.literal("")),
  seoAuthorProfileId: z.string().optional().or(z.literal("")),
  seoPublisherProfileId: z.string().optional().or(z.literal("")),

  seoOgTitle: z.string().max(95).optional().or(z.literal("")),
  seoOgDescription: z.string().max(200).optional().or(z.literal("")),
  seoOgImageAlt: z.string().max(140).optional().or(z.literal("")),
  seoTwitterTitle: z.string().max(70).optional().or(z.literal("")),
  seoTwitterDescription: z.string().max(200).optional().or(z.literal("")),
  seoTwitterImageAlt: z.string().max(140).optional().or(z.literal("")),
  seoImageTitle: z.string().max(180).optional().or(z.literal("")),
  seoImageCaption: z.string().max(240).optional().or(z.literal("")),
  seoImageDescription: z.string().max(240).optional().or(z.literal("")),
  seoImageAlt: z.string().max(160).optional().or(z.literal("")),
  seoSocialAltText: z.string().max(160).optional().or(z.literal("")),
  seoCopyrightOwner: z.string().max(120).optional().or(z.literal("")),
  seoCopyrightUrl: z.string().max(220).optional().or(z.literal("")),
  seoLicenseName: z.string().max(120).optional().or(z.literal("")),
  seoLicenseUrl: z.string().max(220).optional().or(z.literal("")),
  seoRightsUsageTerms: z.string().max(220).optional().or(z.literal("")),
  seoLocationLabel: z.string().max(180).optional().or(z.literal("")),
  seoLanguage: z.string().max(20).optional().or(z.literal("")),
  seoCountry: z.string().max(20).optional().or(z.literal("")),
  seoRegion: z.string().max(80).optional().or(z.literal("")),
  seoCity: z.string().max(80).optional().or(z.literal("")),
  seoLatitude: z.union([z.string(), z.number()]).optional().or(z.literal("")),
  seoLongitude: z.union([z.string(), z.number()]).optional().or(z.literal("")),
  seoIncludeInSitemap: z.boolean().optional(),
  seoAllowIndexing: z.boolean().optional(),
});

export function validateField(schema, field, value) {
  const fieldSchema = schema.shape[field];
  if (!fieldSchema) return null;
  const result = fieldSchema.safeParse(value);
  if (result.success) return null;
  return result.error.errors[0]?.message || "Invalid value.";
}

export function validateForm(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return {};
  const errors = {};
  for (const issue of result.error.errors) {
    const key = issue.path[0];
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
