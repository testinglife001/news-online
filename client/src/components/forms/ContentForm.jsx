import { useMemo, useState } from "react";
import { AlertCircle, Bot, Check, FileText, HelpCircle, Image, Loader2, Search, Tag } from "lucide-react";
import axiosInstance from "../../config/axiosConfig";
import GuidanceTour from "../Guidance/GuidanceTour";
import { newsCreationGuide } from "../Guidance/guidanceConfig";
import RichTextEditor from "../editor/RichTextEditor";

const demoImage = "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=1400&q=80";

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none";
const labelClass = "block text-sm font-semibold text-slate-700";
const cardClass = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

const toDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const defaults = {
  title: "",
  subtitle: "",
  slug: "",
  summary: "",
  body: "",
  richText: "",
  heroImage: "",
  imageAlt: "",
  imageCaption: "",
  imageCredit: "",
  category: "",
  subCategory: "",
  tags: "",
  status: "draft",
  location: "",
  readingTime: 3,
  publishDate: "",
  isLive: false,
  seoTitle: "",
  metaDescription: "",
  focusKeyword: "",
  targetKeywords: "",
  semanticKeywords: "",
  canonicalUrl: "",
  robotsIndex: true,
  robotsFollow: true,
  includeInSitemap: true,
  indexnowSubmit: true,
  priority: 0.7,
  changeFrequency: "daily",
  language: "en",
  country: "",
  region: "",
  city: "",
  schemaType: "Article",
  faqQuestion: "",
  faqAnswer: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  ogImageAlt: "",
  twitterTitle: "",
  twitterDescription: "",
  twitterImage: "",
  twitterCreator: "",
};

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const normalizeInitialData = (data) => ({
  ...defaults,
  ...data,
  heroImage: data?.heroImage?.url || data?.heroImage || defaults.heroImage,
  imageAlt: data?.heroImage?.alt || data?.imageAlt || "",
  imageCaption: data?.heroImage?.caption || data?.imageCaption || "",
  imageCredit: data?.heroImage?.credit || data?.imageCredit || "",
  category: data?.category?._id || data?.category || "",
  subCategory: data?.subCategory?._id || data?.subCategory || "",
  tags: Array.isArray(data?.tags)
    ? data.tags.map((tag) => tag?.name || tag).join(", ")
    : data?.tags || "",
  publishDate: toDateInput(data?.publishDate || data?.publishedAt),
  seoTitle: data?.seoTitle || data?.seo?.metaTitle || data?.title || "",
  metaDescription: data?.metaDescription || data?.seo?.metaDescription || data?.summary || "",
  focusKeyword: data?.focusKeyword || data?.seo?.focusKeyword || "",
  canonicalUrl: data?.canonicalUrl || data?.seo?.canonicalUrl || "",
  robotsIndex: data?.robots_index ?? data?.seo?.allowIndexing ?? true,
  robotsFollow: data?.robots_follow ?? true,
  includeInSitemap: data?.sitemap_include ?? data?.seo?.includeInSitemap ?? true,
  indexnowSubmit: data?.indexnow_submit ?? true,
  priority: data?.priority ?? 0.7,
  changeFrequency: data?.change_frequency || "daily",
  language: data?.language || data?.seo?.language || "en",
  country: data?.country || data?.seo?.country || "",
  region: data?.region || data?.seo?.region || "",
  city: data?.city || data?.seo?.city || "",
  schemaType: data?.schemaType || data?.seo?.schemaType || "Article",
  faqQuestion: data?.faq_content?.[0]?.question || "",
  faqAnswer: data?.faq_content?.[0]?.answer || "",
  ogTitle: data?.ogTitle || data?.seo?.ogTitle || "",
  ogDescription: data?.ogDescription || data?.seo?.ogDescription || "",
  ogImage: data?.ogImage || data?.seo?.ogImage || data?.heroImage?.url || "",
  ogImageAlt: data?.og_image_alt || data?.seo?.ogImageAlt || data?.heroImage?.alt || "",
  twitterTitle: data?.twitter_title || data?.seo?.twitterTitle || "",
  twitterDescription: data?.twitter_description || data?.seo?.twitterDescription || "",
  twitterImage: data?.twitter_image || data?.seo?.twitterImage || data?.heroImage?.url || "",
  twitterCreator: data?.twitter_creator || data?.seo?.twitterCreator || "",
});

export default function ContentForm({
  initialData = {},
  onSubmit,
  categories = [],
  subCategories = [],
  contentType = "news",
}) {
  const [form, setForm] = useState(() => normalizeInitialData(initialData));
  const [activeTab, setActiveTab] = useState("content");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showGuidance, setShowGuidance] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const label = contentType === "report" ? "Report" : "News";
  const filteredSubCategories = useMemo(() => {
    if (!form.category) return subCategories;
    return subCategories.filter((item) => (item.category?._id || item.category) === form.category);
  }, [form.category, subCategories]);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const handleChange = (event) => {
    const { name, type, checked, value } = event.target;
    setField(name, type === "checkbox" ? checked : value);
  };

  const handleTitle = (event) => {
    const title = event.target.value;
    setForm((current) => ({
      ...current,
      title,
      slug: current.slug || slugify(title),
      seoTitle: current.seoTitle || title,
      ogTitle: current.ogTitle || title,
    }));
  };

  const splitList = (value) =>
    String(value || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  const buildPayload = () => ({
    ...form,
    tags: splitList(form.tags),
    targetKeywords: splitList(form.targetKeywords),
    semanticKeywords: splitList(form.semanticKeywords),
    meta_keywords: splitList(form.targetKeywords || form.tags),
    semantic_keywords: splitList(form.semanticKeywords),
    canonical_url: form.canonicalUrl,
    robots_index: Boolean(form.robotsIndex),
    robots_follow: Boolean(form.robotsFollow),
    sitemap_include: Boolean(form.includeInSitemap),
    indexnow_submit: Boolean(form.indexnowSubmit),
    priority: Number(form.priority) || 0.7,
    change_frequency: form.changeFrequency,
    language: form.language,
    country: form.country,
    region: form.region,
    city: form.city,
    schema_type: form.schemaType,
    faq_content: form.faqQuestion && form.faqAnswer ? [{ question: form.faqQuestion, answer: form.faqAnswer }] : [],
    og_title: form.ogTitle,
    og_description: form.ogDescription,
    og_image: form.ogImage || form.heroImage,
    og_image_alt: form.ogImageAlt || form.imageAlt,
    twitter_title: form.twitterTitle || form.ogTitle || form.seoTitle,
    twitter_description: form.twitterDescription || form.ogDescription || form.metaDescription,
    twitter_image: form.twitterImage || form.ogImage || form.heroImage,
    twitter_creator: form.twitterCreator,
    readingTime: Number(form.readingTime) || 0,
    heroImage: {
      url: form.heroImage,
      image_url: form.heroImage,
      alt: form.imageAlt,
      alt_text: form.imageAlt,
      caption: form.imageCaption,
      credit: form.imageCredit,
      sourceUrl: form.heroImage,
      license: "Demo editorial image",
    },
    seo: {
      metaTitle: form.seoTitle,
      metaDescription: form.metaDescription,
      focusKeyword: form.focusKeyword,
      keywords: splitList(form.targetKeywords || form.tags),
      canonicalUrl: form.canonicalUrl,
      schemaType: form.schemaType,
      ogTitle: form.ogTitle,
      ogDescription: form.ogDescription,
      ogImage: form.ogImage || form.heroImage,
      ogImageAlt: form.ogImageAlt || form.imageAlt,
      twitterTitle: form.twitterTitle || form.ogTitle || form.seoTitle,
      twitterDescription: form.twitterDescription || form.ogDescription || form.metaDescription,
      twitterImage: form.twitterImage || form.ogImage || form.heroImage,
      twitterCreator: form.twitterCreator,
      language: form.language,
      country: form.country,
      region: form.region,
      city: form.city,
      includeInSitemap: Boolean(form.includeInSitemap),
      allowIndexing: Boolean(form.robotsIndex),
    },
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(buildPayload());
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to save content.");
    } finally {
      setSaving(false);
    }
  };

  const generateAiContent = async () => {
    const prompt = aiPrompt.trim() || form.title || `Create a ${label.toLowerCase()} about AI safety standards.`;
    setAiLoading(true);
    setError("");
    try {
      const response = await axiosInstance.post("/ai/editor/generate", {
        prompt,
        contentType,
        sections: ["title", "summary", "body", "seo"],
      });
      const data = response.data?.data || response.data || {};
      setForm((current) => ({
        ...current,
        title: data.title || current.title,
        slug: current.slug || slugify(data.title || current.title),
        summary: data.summary || current.summary,
        body: data.body || current.body,
        seoTitle: data.seoTitle || data.metaTitle || data.title || current.seoTitle,
        metaDescription: data.metaDescription || data.summary || current.metaDescription,
        focusKeyword: data.focusKeyword || current.focusKeyword,
        targetKeywords: Array.isArray(data.keywords) ? data.keywords.join(", ") : current.targetKeywords,
      }));
    } catch (err) {
      setError(err.response?.data?.message || "AI generation failed. Check AI provider keys in server/.env.");
    } finally {
      setAiLoading(false);
    }
  };

  const applyDemo = () => {
    setForm((current) => ({
      ...current,
      title: "AI Safety Labs Publish Shared Testing Standard",
      subtitle: "The framework focuses on model evaluation, audit records, and incident disclosure.",
      slug: "ai-safety-labs-publish-shared-testing-standard",
      summary: "Major labs and universities released a common testing standard for high-impact AI systems.",
      body: "<p>Major AI safety labs have agreed to a shared testing framework for high-impact systems.</p><p>The framework covers model evaluation, audit records, public incident disclosure, and newsroom explainability.</p>",
      heroImage: demoImage,
      imageAlt: "Abstract AI neural network visualization",
      imageCaption: "AI testing standard illustration for an editorial technology story.",
      imageCredit: "Unsplash",
      tags: "AI, Explainer, Analysis",
      status: "published",
      location: "San Francisco, CA",
      readingTime: 4,
      seoTitle: "AI Safety Labs Publish Shared Testing Standard",
      metaDescription: "A practical explainer on the new AI safety testing standard and public audit records.",
      focusKeyword: "ai safety testing",
      targetKeywords: "ai safety, model evaluation, audit records",
      semanticKeywords: "responsible ai, public disclosure, safety labs",
      canonicalUrl: "https://example.com/reports/ai-safety-labs-publish-shared-testing-standard",
      robotsIndex: true,
      robotsFollow: true,
      includeInSitemap: true,
      indexnowSubmit: true,
      language: "en",
      country: "US",
      region: "California",
      city: "San Francisco",
      schemaType: contentType === "report" ? "Report" : "NewsArticle",
      faqQuestion: "What is the new AI safety testing standard?",
      faqAnswer: "It is a shared framework for evaluating high-impact AI systems and documenting audit records.",
      ogTitle: "AI Safety Labs Publish Shared Testing Standard",
      ogDescription: "New AI testing standard explained for public audit and safety teams.",
      ogImage: demoImage,
      ogImageAlt: "Abstract AI neural network visualization",
      twitterTitle: "AI Safety Labs Publish Shared Testing Standard",
      twitterDescription: "New AI testing standard explained for public audit and safety teams.",
      twitterImage: demoImage,
    }));
  };

  const Field = ({ name, children, type = "text", textarea = false, ...props }) => (
    <label className={labelClass}>
      {children}
      {textarea ? (
        <textarea name={name} value={form[name] || ""} onChange={handleChange} className={inputClass} {...props} />
      ) : (
        <input name={name} type={type} value={form[name] || ""} onChange={handleChange} className={inputClass} {...props} />
      )}
    </label>
  );

  return (
    <div className="space-y-5">
      {showGuidance && <GuidanceTour config={newsCreationGuide} onClose={() => setShowGuidance(false)} />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">{label} Form Guide</h2>
          <p className="text-sm text-slate-600">Use demo values, AI generation, and CMS guidance while entering admin form data.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={applyDemo} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-indigo-700 shadow-sm">
            Apply Demo Data
          </button>
          <button type="button" onClick={() => setShowGuidance(true)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white">
            <HelpCircle size={15} /> Start Guided Tour
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {[
          ["content", FileText, "Content"],
          ["seo", Search, "SEO"],
          ["ai", Bot, "AI"],
        ].map(([tab, Icon, text]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition ${activeTab === tab ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="inline-flex items-center gap-2"><Icon size={15} /> {text}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-5">
        {activeTab === "content" && (
          <>
            <section className={cardClass}>
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950"><FileText size={18} /> Core Content</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Field name="title" onChange={handleTitle} required>{label} title</Field>
                <Field name="slug">URL slug</Field>
                <Field name="subtitle">Subtitle</Field>
                <Field name="location">Location</Field>
                <Field name="summary" textarea rows={3}>Summary</Field>
                <div className="md:col-span-2">
                  <span className={labelClass}>Body / rich content</span>
                  <div className="mt-1">
                    <RichTextEditor value={form.body || ""} onChange={(value) => setField("body", value)} />
                  </div>
                </div>
              </div>
            </section>

            <section className={cardClass}>
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950"><Image size={18} /> Media, Taxonomy, Status</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Field name="heroImage">Hero image URL</Field>
                <Field name="imageAlt">Image alt text</Field>
                <Field name="imageCaption">Image caption</Field>
                <Field name="imageCredit">Image credit</Field>
                <label className={labelClass}>
                  Category
                  <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
                    <option value="">Select category</option>
                    {categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                  </select>
                </label>
                <label className={labelClass}>
                  Subcategory
                  <select name="subCategory" value={form.subCategory} onChange={handleChange} className={inputClass}>
                    <option value="">Select subcategory</option>
                    {filteredSubCategories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                  </select>
                </label>
                <Field name="tags">Tags, comma separated</Field>
                <label className={labelClass}>
                  Status
                  <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                    <option value="draft">Draft</option>
                    <option value="editing">Editing</option>
                    <option value="approved">Approved</option>
                    <option value="published">Published</option>
                    <option value="drop">Drop</option>
                  </select>
                </label>
                <Field name="readingTime" type="number">Reading time</Field>
                <Field name="publishDate" type="date">Publish date</Field>
              </div>
              <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input name="isLive" type="checkbox" checked={Boolean(form.isLive)} onChange={handleChange} />
                Live coverage
              </label>
            </section>
          </>
        )}

        {activeTab === "seo" && (
          <section className={cardClass}>
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950"><Search size={18} /> SEO and Social Preview</h3>
            <div className="mb-5 rounded-lg bg-slate-50 p-4">
              <p className="text-xs text-green-700">localhost:3000/{contentType === "report" ? "reports" : "news"}/{form.slug || "slug"}</p>
              <p className="text-base font-semibold text-blue-700">{form.seoTitle || form.title || "Search title preview"}</p>
              <p className="text-sm text-slate-600">{form.metaDescription || form.summary || "Meta description preview"}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field name="seoTitle">SEO title</Field>
              <Field name="metaDescription" textarea rows={3}>Meta description</Field>
              <Field name="focusKeyword">Focus keyword</Field>
              <Field name="targetKeywords">Target keywords</Field>
              <Field name="semanticKeywords">Semantic keywords</Field>
              <Field name="canonicalUrl">Canonical URL</Field>
              <label className={labelClass}>
                Schema type
                <select name="schemaType" value={form.schemaType} onChange={handleChange} className={inputClass}>
                  <option value="Article">Article</option>
                  <option value="NewsArticle">NewsArticle</option>
                  <option value="BlogPosting">BlogPosting</option>
                  <option value="Report">Report</option>
                  <option value="FAQPage">FAQPage</option>
                </select>
              </label>
              <Field name="ogImage">Open Graph image</Field>
              <Field name="ogTitle">Open Graph title</Field>
              <Field name="ogDescription" textarea rows={3}>Open Graph description</Field>
              <Field name="ogImageAlt">Open Graph image alt</Field>
              <Field name="twitterTitle">Twitter title</Field>
              <Field name="twitterDescription" textarea rows={3}>Twitter description</Field>
              <Field name="twitterImage">Twitter image</Field>
              <Field name="twitterCreator">Twitter creator</Field>
              <Field name="language">Language</Field>
              <Field name="country">Country</Field>
              <Field name="region">Region</Field>
              <Field name="city">City</Field>
              <Field name="priority" type="number" min="0" max="1" step="0.1">Sitemap priority</Field>
              <label className={labelClass}>
                Change frequency
                <select name="changeFrequency" value={form.changeFrequency} onChange={handleChange} className={inputClass}>
                  {["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <Field name="faqQuestion">FAQ question</Field>
              <Field name="faqAnswer" textarea rows={3}>FAQ answer</Field>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input name="robotsIndex" type="checkbox" checked={Boolean(form.robotsIndex)} onChange={handleChange} />
                Allow indexing
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input name="robotsFollow" type="checkbox" checked={Boolean(form.robotsFollow)} onChange={handleChange} />
                Allow following links
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input name="includeInSitemap" type="checkbox" checked={Boolean(form.includeInSitemap)} onChange={handleChange} />
                Include in sitemap
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input name="indexnowSubmit" type="checkbox" checked={Boolean(form.indexnowSubmit)} onChange={handleChange} />
                Submit with IndexNow after publish
              </label>
            </div>
          </section>
        )}

        {activeTab === "ai" && (
          <section className={cardClass}>
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950"><Bot size={18} /> AI Content Generation</h3>
            <label className={labelClass}>
              Prompt or topic
              <textarea
                value={aiPrompt}
                onChange={(event) => setAiPrompt(event.target.value)}
                rows={4}
                className={inputClass}
                placeholder="Example: Generate a report about AI safety testing standards with SEO title, summary, body, and keywords."
              />
            </label>
            <button
              type="button"
              onClick={generateAiContent}
              disabled={aiLoading}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {aiLoading ? <Loader2 size={15} className="animate-spin" /> : <Bot size={15} />}
              {aiLoading ? "Generating..." : "Generate and Apply AI Fields"}
            </button>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              AI can generate draft titles, summaries, body content, meta descriptions, focus keywords,
              tags, and image alt text. Review and edit generated values before publishing.
            </div>
          </section>
        )}

        <div className="sticky bottom-4 flex items-center justify-between rounded-xl border border-slate-300 bg-white p-3 shadow-lg">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500"><Tag size={14} /> Status: {form.status}</span>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            {saving ? "Saving..." : initialData._id ? `Update ${label}` : `Create ${label}`}
          </button>
        </div>
      </form>
    </div>
  );
}
