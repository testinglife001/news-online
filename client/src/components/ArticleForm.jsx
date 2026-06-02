import { useMemo, useState } from "react";
import { Check, FileText, Globe2, Image, Link2, MessageSquareText, Search, Share2, ShieldCheck, Workflow } from "lucide-react";
import axiosInstance from "../config/axiosConfig";
import RichTextEditor from "./editor/RichTextEditor";
import SchemaPreview from "./SchemaPreview";
import { buildArticleSchema, buildFAQSchema } from "../utils/schemaBuilder";

const inputClass = "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none";
const labelClass = "block text-sm font-semibold text-slate-700";
const sectionClass = "rounded-lg border border-slate-200 bg-white p-4";

const defaultForm = {
  title: "",
  slug: "",
  content: "",
  contentHtml: "",
  plainText: "",
  excerpt: "",
  category: "",
  tags: "",
  status: "draft",
  publishedAt: "",
  seoTitle: "",
  metaDescription: "",
  focusKeyword: "",
  secondaryKeywords: "",
  canonicalUrl: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  ogType: "article",
  twitterTitle: "",
  twitterDescription: "",
  twitterImage: "",
  twitterCardType: "summary_large_image",
  schemaType: "Article",
  faqQuestion: "",
  faqAnswer: "",
  robotsIndex: true,
  robotsFollow: true,
  robotsArchive: true,
  robotsSnippet: true,
  robotsImageindex: true,
  sitemapInclude: true,
  priority: 0.8,
  changeFrequency: "weekly",
  indexNowSubmit: false,
  language: "en",
  country: "",
  region: "",
  city: "",
  latitude: "",
  longitude: "",
  relatedArticles: "",
  internalLinks: "",
  externalLinks: "",
};

const tabs = [
  ["core", FileText, "Core Content"],
  ["seo", Search, "SEO"],
  ["og", Image, "Open Graph"],
  ["twitter", Share2, "Twitter"],
  ["schema", MessageSquareText, "Schema"],
  ["robots", ShieldCheck, "Robots"],
  ["discovery", Workflow, "Discovery"],
  ["localization", Globe2, "Localization"],
  ["linking", Link2, "Linking"],
];

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export default function ArticleForm({ initialData = {}, onSaved }) {
  const [activeTab, setActiveTab] = useState("core");
  const [form, setForm] = useState({ ...defaultForm, ...initialData });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const faqContent = form.faqQuestion && form.faqAnswer ? [{ question: form.faqQuestion, answer: form.faqAnswer }] : [];
  const schemaJson = useMemo(() => {
    const articleSchema = buildArticleSchema({ ...form, keywords: splitList(form.secondaryKeywords) });
    return faqContent.length ? [articleSchema, buildFAQSchema(faqContent)] : articleSchema;
  }, [form, faqContent.length]);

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
      twitterTitle: current.twitterTitle || title,
    }));
  };

  const payload = () => ({
    ...form,
    tags: splitList(form.tags),
    secondaryKeywords: splitList(form.secondaryKeywords),
    relatedArticles: splitList(form.relatedArticles),
    internalLinks: splitList(form.internalLinks),
    externalLinks: splitList(form.externalLinks),
    priority: Number(form.priority),
    latitude: form.latitude === "" ? undefined : Number(form.latitude),
    longitude: form.longitude === "" ? undefined : Number(form.longitude),
    schemaJson,
    faqContent,
    contentHtml: form.contentHtml || form.content,
    plainText: form.plainText || String(form.content || "").replace(/<[^>]*>/g, " "),
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const body = payload();
      const response = initialData?._id
        ? await axiosInstance.put(`/articles/${initialData._id}`, body)
        : await axiosInstance.post("/articles", body);
      setMessage("Article saved with SEO metadata.");
      onSaved?.(response.data?.data || response.data);
    } catch (err) {
      setMessage(err.response?.data?.message || err.message || "Failed to save article.");
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ name, label, textarea = false, type = "text", ...props }) => (
    <label className={labelClass}>
      {label}
      {textarea ? (
        <textarea name={name} value={form[name] || ""} onChange={handleChange} className={inputClass} {...props} />
      ) : (
        <input name={name} type={type} value={form[name] || ""} onChange={handleChange} className={inputClass} {...props} />
      )}
    </label>
  );

  const Checkbox = ({ name, label }) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
      <input name={name} type="checkbox" checked={Boolean(form[name])} onChange={handleChange} />
      {label}
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-9">
        {tabs.map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center justify-center gap-2 rounded border px-3 py-2 text-sm font-semibold ${activeTab === key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "core" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="title" label="Title" required onChange={handleTitle} />
            <Field name="slug" label="Slug" />
            <div className="md:col-span-2">
              <span className={labelClass}>Content</span>
              <div className="mt-1">
                <RichTextEditor value={form.content || ""} onChange={(value) => setField("content", value)} />
              </div>
            </div>
            <Field name="excerpt" label="Excerpt" textarea rows={3} />
            <Field name="category" label="Category" />
            <Field name="tags" label="Tags, comma separated" />
            <label className={labelClass}>
              Status
              <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <Field name="publishedAt" label="Publish date" type="date" />
          </div>
        </section>
      )}

      {activeTab === "seo" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="seoTitle" label="SEO title" />
            <Field name="metaDescription" label="Meta description" textarea rows={3} maxLength={160} />
            <Field name="focusKeyword" label="Focus keyword" />
            <Field name="secondaryKeywords" label="Secondary keywords, comma separated" />
            <Field name="canonicalUrl" label="Canonical URL" />
          </div>
        </section>
      )}

      {activeTab === "og" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="ogTitle" label="Open Graph title" />
            <Field name="ogDescription" label="Open Graph description" textarea rows={3} />
            <Field name="ogImage" label="Open Graph image URL" />
            <Field name="ogType" label="Open Graph type" />
          </div>
        </section>
      )}

      {activeTab === "twitter" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="twitterTitle" label="Twitter title" />
            <Field name="twitterDescription" label="Twitter description" textarea rows={3} />
            <Field name="twitterImage" label="Twitter image URL" />
            <label className={labelClass}>
              Twitter card type
              <select name="twitterCardType" value={form.twitterCardType} onChange={handleChange} className={inputClass}>
                <option value="summary_large_image">Summary large image</option>
                <option value="summary">Summary</option>
              </select>
            </label>
          </div>
        </section>
      )}

      {activeTab === "schema" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>
              Schema type
              <select name="schemaType" value={form.schemaType} onChange={handleChange} className={inputClass}>
                <option value="Article">Article</option>
                <option value="NewsArticle">NewsArticle</option>
                <option value="BlogPosting">BlogPosting</option>
                <option value="Report">Report</option>
              </select>
            </label>
            <Field name="faqQuestion" label="FAQ question" />
            <Field name="faqAnswer" label="FAQ answer" textarea rows={3} />
          </div>
          <div className="mt-4">
            <SchemaPreview schema={schemaJson} />
          </div>
        </section>
      )}

      {activeTab === "robots" && (
        <section className={sectionClass}>
          <div className="grid gap-3 md:grid-cols-2">
            <Checkbox name="robotsIndex" label="Allow indexing" />
            <Checkbox name="robotsFollow" label="Allow following links" />
            <Checkbox name="robotsArchive" label="Allow archive" />
            <Checkbox name="robotsSnippet" label="Allow snippets" />
            <Checkbox name="robotsImageindex" label="Allow image indexing" />
          </div>
        </section>
      )}

      {activeTab === "discovery" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Checkbox name="sitemapInclude" label="Include in sitemap" />
            <Checkbox name="indexNowSubmit" label="Submit to IndexNow after publish" />
            <label className={labelClass}>
              Priority: {form.priority}
              <input name="priority" type="range" min="0" max="1" step="0.1" value={form.priority} onChange={handleChange} className="mt-3 w-full" />
            </label>
            <label className={labelClass}>
              Change frequency
              <select name="changeFrequency" value={form.changeFrequency} onChange={handleChange} className={inputClass}>
                {["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
      )}

      {activeTab === "localization" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="language" label="Language" />
            <Field name="country" label="Country" />
            <Field name="region" label="Region" />
            <Field name="city" label="City" />
            <Field name="latitude" label="Latitude" type="number" step="any" />
            <Field name="longitude" label="Longitude" type="number" step="any" />
          </div>
        </section>
      )}

      {activeTab === "linking" && (
        <section className={sectionClass}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field name="relatedArticles" label="Related article IDs, comma separated" textarea rows={3} />
            <Field name="internalLinks" label="Internal links, comma separated" textarea rows={3} />
            <Field name="externalLinks" label="External links, comma separated" textarea rows={3} />
          </div>
        </section>
      )}

      {message && <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{message}</p>}

      <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        <Check size={15} />
        {saving ? "Saving..." : "Save article"}
      </button>
    </form>
  );
}
