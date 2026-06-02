import { useMemo, useState } from "react";

const tabs = ["SEO Editor", "Image SEO Editor", "Cloudinary Manager", "EXIF/XMP Viewer", "Schema Generator", "Sitemap Manager"];

function scoreSeo(form) {
  const checks = [
    form.title?.length >= 20 && form.title?.length <= 70,
    form.meta_description?.length >= 80 && form.meta_description?.length <= 170,
    Boolean(form.focus_keyword),
    Boolean(form.canonical_url),
    Boolean(form.alt_text),
    Boolean(form.schema_type),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export default function SeoManagementPanel() {
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [form, setForm] = useState({
    title: "",
    meta_description: "",
    focus_keyword: "",
    canonical_url: "",
    alt_text: "",
    schema_type: "Article",
  });
  const seoScore = useMemo(() => scoreSeo(form), [form]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <main className="seo-admin-shell">
      <aside className="seo-admin-sidebar">
        {tabs.map((tab) => (
          <button key={tab} type="button" className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>
            {tab}
          </button>
        ))}
      </aside>

      <section className="seo-admin-workspace">
        <header className="seo-admin-header">
          <h1>{activeTab}</h1>
          <meter min="0" max="100" value={seoScore} />
          <strong>{seoScore}%</strong>
        </header>

        <div className="seo-admin-grid">
          <label>
            Title
            <input name="title" value={form.title} onChange={updateField} maxLength={70} />
          </label>
          <label>
            Meta description
            <textarea name="meta_description" value={form.meta_description} onChange={updateField} maxLength={170} />
          </label>
          <label>
            Focus keyword
            <input name="focus_keyword" value={form.focus_keyword} onChange={updateField} />
          </label>
          <label>
            Canonical URL
            <input name="canonical_url" value={form.canonical_url} onChange={updateField} />
          </label>
          <label>
            Image alt text
            <input name="alt_text" value={form.alt_text} onChange={updateField} maxLength={160} />
          </label>
          <label>
            Schema type
            <select name="schema_type" value={form.schema_type} onChange={updateField}>
              <option>Article</option>
              <option>NewsArticle</option>
              <option>Report</option>
              <option>ImageObject</option>
            </select>
          </label>
        </div>

        <pre className="seo-admin-preview">{JSON.stringify(form, null, 2)}</pre>
      </section>
    </main>
  );
}
