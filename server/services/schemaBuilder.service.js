const schema = require("./schemaOrg.service");

class SchemaBuilderService {
  buildArticleSchema(article, siteSettings) {
    console.log("[SCHEMA_BUILDER][buildArticleSchema]", article?.slug || article?.title || "");
    return schema.buildArticleSchema(article, siteSettings);
  }

  buildImageObjectSchema(image) {
    console.log("[SCHEMA_BUILDER][buildImageObjectSchema]", image?.seo_filename || image?.title || "");
    return schema.buildImageObjectSchema(image);
  }

  buildBreadcrumbSchema(items) {
    console.log("[SCHEMA_BUILDER][buildBreadcrumbSchema]", items?.length || 0);
    return schema.buildBreadcrumbSchema(items);
  }

  buildFAQSchema(faqItems) {
    console.log("[SCHEMA_BUILDER][buildFAQSchema]", faqItems?.length || 0);
    return schema.buildFAQSchema(faqItems);
  }

  buildOrganizationSchema(settings) {
    console.log("[SCHEMA_BUILDER][buildOrganizationSchema]", settings?.siteName || settings?.site_name || "");
    return schema.buildOrganizationSchema({
      name: settings?.siteName || settings?.site_name || settings?.organizationName,
      url: settings?.siteUrl || settings?.site_url || settings?.organizationUrl,
      logo: settings?.siteLogo || settings?.site_logo || settings?.organizationLogo,
    });
  }
}

module.exports = SchemaBuilderService;
module.exports.SchemaBuilderService = SchemaBuilderService;
module.exports.schemaBuilderService = new SchemaBuilderService();
