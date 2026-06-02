import { useMemo, useState, useEffect } from "react";
import { BarChart3, Cloud, Code2, FileSearch, Globe2, Image, KeyRound, RefreshCw, Sparkles, Upload } from "lucide-react";
import axiosInstance from "../../../utils/axiosInstance";
import { base_url } from "../../../config/config";

const tabs = [
  { id: "seo", label: "SEO Editor", icon: FileSearch },
  { id: "image", label: "Image SEO Inspector", icon: Image },
  { id: "cloudinary", label: "Cloudinary Manager", icon: Cloud },
  { id: "metadata", label: "EXIF Viewer", icon: Upload },
  { id: "schema", label: "Schema Generator", icon: Code2 },
  { id: "sitemap", label: "Sitemap Manager", icon: Globe2 },
];

const initialImage = {
  vehicle_make: "Toyota",
  vehicle_model: "Corolla Hybrid",
  vehicle_year: "2026",
  vehicle_color: "Red",
  city: "Dhaka",
  category: "car",
  original_filename: "upload.jpg",
  image_url: "https://example.com/image.jpg",
  title: "",
  headline: "",
  description: "",
  alt_text: "",
  caption: "",
  subject: "",
  focus_keyword: "",
  keywords: "toyota, hybrid, toyota",
  semantic_keywords: "",
  search_phrases: "",
  image_title: "",
  image_caption: "",
  image_description: "",
  image_alt: "",
  social_alt_text: "",
  og_title: "",
  og_description: "",
  og_image_alt: "",
  twitter_title: "",
  twitter_description: "",
  twitter_image_alt: "",
  publisher: "",
  organization: "",
  copyright_owner: "",
  copyright_url: "",
  license_name: "",
  license_url: "",
  rights_usage_terms: "",
  canonical_url: "",
  source_url: "",
  location_label: "",
  width: "2400",
  file_size: "650000",
};

function scoreSeo(form) {
  const checks = [form.title?.length >= 20, form.meta_description?.length >= 80, form.focus_keyword, form.canonical_url, form.og_image, form.schema_type];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function suggestionsFrom(value = "") {
  return [...new Set(String(value).toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3))].slice(0, 10);
}

function keywordList(value = "") {
  return String(value)
    .split(/[,;\s]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function duplicateKeywords(...values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const keyword of values.flatMap(keywordList)) {
    if (seen.has(keyword)) duplicates.add(keyword);
    seen.add(keyword);
  }
  return [...duplicates];
}

function imageWarnings(image = {}) {
  const warnings = [];
  if (!image.alt_text && !image.altText) warnings.push("Missing alt text");
  if (Number(image.width || 0) > 2000) warnings.push("Image width is larger than 2000px");
  if (Number(image.file_size || 0) > 500000) warnings.push("Image file is larger than 500KB");
  if (!String(image.image_url || "").match(/\.(webp|avif)(\?|$)/i)) warnings.push("Consider WebP or AVIF delivery");
  return warnings;
}

function applySeoSuggestionToForm(current, suggestion = {}) {
  return {
    ...current,
    title: suggestion.metaTitle || suggestion.title || current.title,
    meta_description: suggestion.metaDescription || suggestion.description || current.meta_description,
    focus_keyword: suggestion.focusKeyword || current.focus_keyword,
    canonical_url: suggestion.canonicalUrl || current.canonical_url,
    og_image: suggestion.ogImage || current.og_image,
    og_title: suggestion.ogTitle || current.og_title,
    og_description: suggestion.ogDescription || current.og_description,
    twitter_title: suggestion.twitterTitle || current.twitter_title,
    twitter_description: suggestion.twitterDescription || current.twitter_description,
    publisher: suggestion.publisher || current.publisher,
    organization: suggestion.organization || current.organization,
    copyright_owner: suggestion.copyrightOwner || current.copyright_owner,
    copyright_url: suggestion.copyrightUrl || current.copyright_url,
    license_url: suggestion.licenseUrl || current.license_url,
    image_alt: suggestion.imageAlt || suggestion.altText || current.image_alt,
    image_caption: suggestion.imageCaption || suggestion.caption || current.image_caption,
    image_title: suggestion.imageTitle || suggestion.title || current.image_title,
    image_description: suggestion.imageDescription || suggestion.description || current.image_description,
  };
}

function applyImageSuggestionToForm(current, suggestion = {}) {
  return {
    ...current,
    title: suggestion.title || suggestion.metaTitle || current.title,
    headline: suggestion.headline || current.headline,
    description: suggestion.description || suggestion.metaDescription || current.description,
    caption: suggestion.caption || current.caption,
    alt_text: suggestion.altText || suggestion.alt_text || current.alt_text,
    focus_keyword: suggestion.focusKeyword || current.focus_keyword,
    keywords: Array.isArray(suggestion.keywords) ? suggestion.keywords.join(", ") : current.keywords,
    semantic_keywords: Array.isArray(suggestion.semanticKeywords) ? suggestion.semanticKeywords.join(", ") : current.semantic_keywords,
    search_phrases: Array.isArray(suggestion.searchPhrases) ? suggestion.searchPhrases.join(", ") : current.search_phrases,
    image_title: suggestion.imageTitle || suggestion.title || current.image_title,
    image_caption: suggestion.imageCaption || suggestion.caption || current.image_caption,
    image_description: suggestion.imageDescription || suggestion.description || current.image_description,
    image_alt: suggestion.imageAlt || suggestion.altText || current.image_alt,
    social_alt_text: suggestion.socialAltText || suggestion.altText || current.social_alt_text,
    og_title: suggestion.ogTitle || current.og_title,
    og_description: suggestion.ogDescription || current.og_description,
    og_image_alt: suggestion.ogImageAlt || current.og_image_alt,
    twitter_title: suggestion.twitterTitle || current.twitter_title,
    twitter_description: suggestion.twitterDescription || current.twitter_description,
    twitter_image_alt: suggestion.twitterImageAlt || current.twitter_image_alt,
    publisher: suggestion.publisher || current.publisher,
    organization: suggestion.organization || current.organization,
    copyright_owner: suggestion.copyrightOwner || current.copyright_owner,
    copyright_url: suggestion.copyrightUrl || current.copyright_url,
    license_name: suggestion.licenseName || current.license_name,
    license_url: suggestion.licenseUrl || current.license_url,
    rights_usage_terms: suggestion.rightsUsageTerms || current.rights_usage_terms,
    canonical_url: suggestion.canonicalUrl || current.canonical_url,
    source_url: suggestion.sourceUrl || current.source_url,
    location_label: suggestion.locationLabel || current.location_label,
  };
}

function Field({ label, value, onChange, textarea = false, placeholder = "", readOnly = false }) {
  const className = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900";
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      {textarea ? (
        <textarea className={`${className} min-h-24`} value={value || ""} onChange={readOnly ? undefined : (event) => onChange(event.target.value)} placeholder={placeholder} readOnly={readOnly} />
      ) : (
        <input className={className} value={value || ""} onChange={readOnly ? undefined : (event) => onChange(event.target.value)} placeholder={placeholder} readOnly={readOnly} />
      )}
    </label>
  );
}

export default function SeoDiscoveryCMS() {
  const [active, setActive] = useState("seo");
  const [seoForm, setSeoForm] = useState({
    title: "",
    meta_description: "",
    focus_keyword: "",
    canonical_url: "",
    og_image: "",
    schema_type: "Article",
    og_title: "",
    og_description: "",
    twitter_title: "",
    twitter_description: "",
    publisher: "",
    organization: "",
    copyright_owner: "",
    copyright_url: "",
    license_url: "",
    image_alt: "",
    image_caption: "",
    image_title: "",
    image_description: "",
  });
  const [imageForm, setImageForm] = useState(initialImage);
  const [imagePreview, setImagePreview] = useState(null);
  const [schemaInput, setSchemaInput] = useState("{}");
  const [indexUrl, setIndexUrl] = useState("");
  const [result, setResult] = useState(null);
  const [seoSuggestion, setSeoSuggestion] = useState(null);
  const [imageSuggestion, setImageSuggestion] = useState(null);
  const [showSeoAiFields, setShowSeoAiFields] = useState(false);
  const [showImageAiFields, setShowImageAiFields] = useState(false);
  const [loadingAiSeo, setLoadingAiSeo] = useState(false);
  const [loadingAiImage, setLoadingAiImage] = useState(false);
  const [sitemapStatus, setSitemapStatus] = useState([]);
  const [loadingSitemap, setLoadingSitemap] = useState(false);
  const [regeneratingSitemap, setRegeneratingSitemap] = useState(false);
  const [sitemapMessage, setSitemapMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingSitemap(true);
        const res = await axiosInstance.get("/sitemap/status");
        setSitemapStatus(res.data.data || []);
      } catch {} finally {
        setLoadingSitemap(false);
      }
    };
    load();
  }, []);

  const regenerateSitemap = async () => {
    try {
      setRegeneratingSitemap(true);
      setSitemapMessage("");
      const res = await axiosInstance.post("/sitemap/regenerate");
      setSitemapMessage(res.data.message || "Sitemaps regenerated.");
      const statusRes = await axiosInstance.get("/sitemap/status");
      setSitemapStatus(statusRes.data.data || []);
    } catch (err) {
      setSitemapMessage(err.response?.data?.message || "Failed to regenerate sitemaps.");
    } finally {
      setRegeneratingSitemap(false);
    }
  };

  const seoScore = useMemo(() => scoreSeo(seoForm), [seoForm]);
  const duplicates = useMemo(() => duplicateKeywords(seoForm.focus_keyword, seoForm.meta_description, imageForm.keywords), [seoForm, imageForm]);
  const warnings = useMemo(() => imageWarnings(imagePreview || imageForm), [imagePreview, imageForm]);
  const keywordSuggestions = useMemo(
    () => suggestionsFrom(`${seoForm.title} ${seoForm.meta_description} ${imageForm.vehicle_make} ${imageForm.vehicle_model} ${imageForm.city}`),
    [seoForm, imageForm]
  );

  const setSeo = (field, value) => setSeoForm((current) => ({ ...current, [field]: value }));
  const setImage = (field, value) => setImageForm((current) => ({ ...current, [field]: value }));

  const createImageSeo = async () => {
    const { data } = await axiosInstance.post("/api/seo-images", imageForm);
    setImagePreview(data.data);
    setResult(data);
  };

  const generateSeoAi = async () => {
    setLoadingAiSeo(true);
    try {
      const { data } = await axiosInstance.post("/api/ai/editor/seo", {
        ...seoForm,
        title: seoForm.title,
        summary: seoForm.meta_description,
        contentType: "report",
        body: seoForm.meta_description,
      });
      setSeoSuggestion(data?.result || data?.data || data);
      setResult(data);
    } finally {
      setLoadingAiSeo(false);
    }
  };

  const generateImageAi = async () => {
    setLoadingAiImage(true);
    try {
      const { data } = await axiosInstance.post("/api/seo-images/ai", imageForm);
      setImageSuggestion(data?.data || data);
      setResult(data);
    } finally {
      setLoadingAiImage(false);
    }
  };

  const submitDiscovery = async () => {
    const urls = indexUrl.split(/\s|,/).map((url) => url.trim()).filter(Boolean);
    const { data } = await axiosInstance.post("/api/indexnow/submit", { urls });
    setResult(data);
  };

  const generateSchema = () => {
    let parsed = {};
    try {
      parsed = JSON.parse(schemaInput || "{}");
    } catch {
      parsed = { title: schemaInput };
    }
    setResult({
      "@context": "https://schema.org",
      "@type": parsed.schema_type || parsed.type || "Article",
      headline: parsed.title || seoForm.title,
      description: parsed.meta_description || seoForm.meta_description,
      image: parsed.og_image || seoForm.og_image,
      mainEntityOfPage: parsed.canonical_url || seoForm.canonical_url,
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">Search Discovery CMS</p>
            <h1 className="mt-1 text-2xl font-black text-slate-950">SEO, Image Metadata, Schema, and Sitemap Manager</h1>
          </div>
          <div className="min-w-44 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-700"><BarChart3 size={18} /> SEO score</div>
            <div className="mt-2 h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${seoScore}%` }} /></div>
            <p className="mt-1 text-right text-sm font-black text-slate-900">{seoScore}%</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} type="button" onClick={() => setActive(tab.id)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${active === tab.id ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {active === "seo" && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="SEO title" value={seoForm.title} onChange={(value) => setSeo("title", value)} />
                <Field label="Focus keyword" value={seoForm.focus_keyword} onChange={(value) => setSeo("focus_keyword", value)} />
                <Field label="Canonical URL" value={seoForm.canonical_url} onChange={(value) => setSeo("canonical_url", value)} />
                <Field label="OG image" value={seoForm.og_image} onChange={(value) => setSeo("og_image", value)} />
                <div className="md:col-span-2"><Field label="Meta description" textarea value={seoForm.meta_description} onChange={(value) => setSeo("meta_description", value)} /></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setShowSeoAiFields((prev) => !prev)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">
                  {showSeoAiFields ? "Hide AI generated fields" : "Show AI generated fields"}
                </button>
                <button type="button" onClick={generateSeoAi} disabled={loadingAiSeo} className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  {loadingAiSeo ? "Generating..." : "Generate SEO with AI"}
                </button>
                <button
                  type="button"
                  onClick={() => seoSuggestion && setSeoForm((current) => applySeoSuggestionToForm(current, seoSuggestion))}
                  disabled={!seoSuggestion}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                >
                  Apply AI fields
                </button>
              </div>
              {showSeoAiFields && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-indigo-700">AI generated SEO values</p>
                      <p className="text-sm text-indigo-900">Review suggested metadata before applying it to the editor.</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-indigo-700">
                      {seoSuggestion?.ai_provider || "no suggestion"}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Field label="Meta title" value={seoSuggestion?.metaTitle || seoSuggestion?.title || ""} readOnly />
                    <Field label="Meta description" value={seoSuggestion?.metaDescription || seoSuggestion?.description || ""} readOnly />
                    <Field label="Focus keyword" value={seoSuggestion?.focusKeyword || ""} readOnly />
                    <Field label="OG title" value={seoSuggestion?.ogTitle || ""} readOnly />
                    <Field label="OG description" value={seoSuggestion?.ogDescription || ""} readOnly />
                    <Field label="Twitter title" value={seoSuggestion?.twitterTitle || ""} readOnly />
                    <Field label="Twitter description" value={seoSuggestion?.twitterDescription || ""} readOnly />
                    <Field label="Image alt" value={seoSuggestion?.imageAlt || seoSuggestion?.altText || ""} readOnly />
                    <Field label="Publisher" value={seoSuggestion?.publisher || ""} readOnly />
                    <Field label="Copyright owner" value={seoSuggestion?.copyrightOwner || ""} readOnly />
                  </div>
                </div>
              )}
            </div>
          )}

          {active === "image" && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {Object.keys(initialImage).map((field) => <Field key={field} label={field.replace(/_/g, " ")} value={imageForm[field]} onChange={(value) => setImage(field, value)} />)}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setShowImageAiFields((prev) => !prev)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">
                  {showImageAiFields ? "Hide AI generated fields" : "Show AI generated fields"}
                </button>
                <button type="button" onClick={generateImageAi} disabled={loadingAiImage} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  <Sparkles size={16} /> {loadingAiImage ? "Generating..." : "Generate Image SEO with AI"}
                </button>
                <button
                  type="button"
                  onClick={() => imageSuggestion && setImageForm((current) => applyImageSuggestionToForm(current, imageSuggestion))}
                  disabled={!imageSuggestion}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                >
                  Apply AI fields
                </button>
              </div>
              {showImageAiFields && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-indigo-700">AI generated image SEO</p>
                      <p className="text-sm text-indigo-900">These values help with image search, stock metadata compatibility, and Cloudinary sync.</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-indigo-700">
                      {imageSuggestion?.ai_provider || "no suggestion"}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Field label="SEO filename" value={imageSuggestion?.seoFilename || imageSuggestion?.seo_filename || ""} readOnly />
                    <Field label="Title" value={imageSuggestion?.title || ""} readOnly />
                    <Field label="Headline" value={imageSuggestion?.headline || ""} readOnly />
                    <Field label="Caption" value={imageSuggestion?.caption || ""} readOnly />
                    <Field label="Alt text" value={imageSuggestion?.altText || imageSuggestion?.alt_text || ""} readOnly />
                    <Field label="Focus keyword" value={imageSuggestion?.focusKeyword || ""} readOnly />
                    <Field label="Publisher" value={imageSuggestion?.publisher || ""} readOnly />
                    <Field label="Copyright owner" value={imageSuggestion?.copyrightOwner || ""} readOnly />
                    <Field label="Canonical URL" value={imageSuggestion?.canonicalUrl || ""} readOnly />
                    <Field label="Search phrases" value={(imageSuggestion?.searchPhrases || []).join(", ")} readOnly />
                  </div>
                </div>
              )}
              <div className="grid gap-3 md:grid-cols-3">
                <div className={`rounded-lg border p-3 text-sm font-bold ${warnings.includes("Missing alt text") ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                  Missing alt text detection: {warnings.includes("Missing alt text") ? "Failed" : "Passed"}
                </div>
                <div className={`rounded-lg border p-3 text-sm font-bold ${duplicates.length ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                  Duplicate keywords: {duplicates.length ? duplicates.join(", ") : "None"}
                </div>
                <div className={`rounded-lg border p-3 text-sm font-bold ${warnings.length ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                  Optimization warnings: {warnings.length}
                </div>
              </div>
              <button type="button" onClick={createImageSeo} className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white">Generate Image SEO Record</button>
            </div>
          )}

          {active === "cloudinary" && (
            <div className="space-y-4 text-sm text-slate-700">
              <p>Upload through <code>/api/seo-images/upload</code> to send SEO tags, context, and structured metadata to Cloudinary automatically.</p>
              <div className="rounded-lg bg-slate-50 p-4">Context: alt, caption, headline, author, language, category, brand, model</div>
              <div className="rounded-lg bg-slate-50 p-4">Structured metadata: title, description, country, city, copyrightOwner</div>
            </div>
          )}

          {active === "metadata" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">Use the backend CLI to extract or embed EXIF/IPTC/XMP metadata and map only missing SEO fields.</p>
              <pre className="overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">node server/scripts/embedMetadata.js &lt;filePath&gt; --extract</pre>
              <pre className="overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">node server/scripts/syncMetadata.js &lt;seoImageId&gt; --file &lt;filePath&gt;</pre>
            </div>
          )}

          {active === "schema" && (
            <div className="space-y-4">
              <Field label="Content JSON" textarea value={schemaInput} onChange={setSchemaInput} />
              <button type="button" onClick={generateSchema} className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white">Generate Schema Preview</button>
            </div>
          )}

          {active === "sitemap" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold text-slate-800">Sitemap Files</h3>
                <button
                  type="button"
                  onClick={regenerateSitemap}
                  disabled={regeneratingSitemap}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw size={15} className={regeneratingSitemap ? "animate-spin" : ""} />
                  {regeneratingSitemap ? "Regenerating..." : "Regenerate All"}
                </button>
              </div>
              {sitemapMessage && (
                <div className={`rounded-lg border px-4 py-3 text-sm ${sitemapMessage.includes("Failed") ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                  {sitemapMessage}
                </div>
              )}
              <div className="grid gap-3 md:grid-cols-2">
                {sitemapStatus.length > 0 ? sitemapStatus.map((file) => (
                  <div key={file.file} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <a href={`${base_url}/${file.file}`} target="_blank" rel="noreferrer" className="font-bold text-slate-800 hover:text-accent transition-colors">{file.file}</a>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {file.exists ? `${(file.sizeBytes / 1024).toFixed(1)} KB — ${file.lastModified ? new Date(file.lastModified).toLocaleString() : "unknown"}` : "Not generated yet"}
                      </p>
                    </div>
                    <span className={`inline-flex h-2.5 w-2.5 rounded-full ${file.exists ? "bg-emerald-500" : "bg-slate-300"}`} />
                  </div>
                )) : (
                  ["robots.txt", "sitemap-index.xml", "sitemap.xml", "image-sitemap.xml", "news-sitemap.xml"].map((file) => (
                    <a key={file} href={`${base_url}/${file}`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 p-3 text-sm font-bold hover:bg-slate-50">{file}</a>
                  ))
                )}
              </div>
              <hr className="border-slate-200" />
              <Field label="Submit URLs to search engines" textarea value={indexUrl} onChange={setIndexUrl} placeholder="https://example.com/news/story" />
              <button type="button" onClick={submitDiscovery} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white"><KeyRound size={16} /> Submit IndexNow</button>
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Keyword suggestions</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {keywordSuggestions.map((word) => <button key={word} type="button" onClick={() => setSeo("focus_keyword", word)} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700">{word}</button>)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">SEO inspections</h2>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p>Duplicate keyword detection: <strong>{duplicates.length ? duplicates.join(", ") : "none"}</strong></p>
              <p>Missing alt text detection: <strong>{warnings.includes("Missing alt text") ? "missing" : "ok"}</strong></p>
              <p>Image optimization warnings: <strong>{warnings.length ? warnings.join("; ") : "none"}</strong></p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Image preview</h2>
            <div className="mt-3 rounded-lg bg-slate-100 p-3">
              {imagePreview?.image_url ? <img src={imagePreview.image_url} alt={imagePreview.alt_text || ""} className="aspect-video w-full rounded object-cover" /> : <div className="aspect-video rounded bg-slate-200" />}
              <p className="mt-3 text-sm font-bold text-slate-900">{imagePreview?.seo_filename || "SEO filename preview appears after generation"}</p>
              <p className="text-xs text-slate-600">{imagePreview?.alt_text || "Alt text preview"}</p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Metadata inspector</h2>
            <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">{JSON.stringify(result || imagePreview || seoForm, null, 2)}</pre>
          </div>
        </aside>
      </div>
    </div>
  );
}
