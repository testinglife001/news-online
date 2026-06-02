import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, HelpCircle, Plus, Rocket, Save, Trash2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { FormSkeleton } from "../../../components/ui/Skeleton";
import { cmsTours } from "../../../data/cmsTours";
import {
  HOME_PREVIEW_SESSION_KEY,
  normalizeHomePreviewConfig,
  snapshotPreviewPayload,
  writePreviewSession,
} from "../../../utils/cmsPreviewSync";
import { CMSHomeSections } from "../../../components/cms/CMSPublicPreview";
import { CMSWorkflowPanel, useCmsWorkflow } from "../../../hooks/useCmsWorkflow";
import { describeCmsError } from "../../../utils/cmsErrors";

const CMSGuidedTour = lazy(() => import("../../../components/cms/CMSGuidedTour"));

const sectionTypes = [
  "hero",
  "breaking",
  "topStories",
  "categoryFeed",
  "subCategoryFeed",
  "tagFeed",
  "manualReports",
  "manualNews",
  "mixedManual",
  "adBanner",
  "newsletter",
  "htmlBlock",
];

const layouts = [
  "hero-large",
  "hero-split",
  "grid-2",
  "grid-3",
  "grid-4",
  "list",
  "carousel",
  "two-column",
  "sidebar",
  "compact-strip",
  "banner",
];

const emptySection = () => ({
  title: "",
  key: "",
  sectionType: "categoryFeed",
  layout: "grid-3",
  category: "",
  subCategory: "",
  tag: "",
  items: [],
  order: 0,
  limit: 6,
  isActive: true,
  showImages: true,
  showSummary: true,
  showCategoryLabel: true,
  showPublishDate: true,
  showAuthor: false,
  ad: { imageUrl: "", linkUrl: "", alt: "", sponsorName: "" },
  newsletter: { heading: "", description: "", buttonLabel: "Subscribe", actionUrl: "" },
  customHtml: "",
});

const idOf = (value) => value?._id || value || "";
const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "Never");

const statusBadgeClass = (status, isActive) => {
  if (status === "published" && isActive) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "published") return "border-blue-200 bg-blue-50 text-blue-700";
  if (status === "archived") return "border-slate-200 bg-slate-100 text-slate-600";
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const validateSection = (section, index) => {
  const errors = {};
  const path = `sections.${index}`;
  const add = (field, message) => {
    errors[`${path}.${field}`] = message;
  };

  if (!String(section.title || "").trim()) add("title", `Section ${index + 1} title is required.`);
  if (!String(section.key || "").trim()) add("key", `Section ${index + 1} key is required.`);
  if (!String(section.sectionType || "").trim()) add("sectionType", `Section ${index + 1} type is required.`);
  if (!String(section.layout || "").trim()) add("layout", `Section ${index + 1} layout is required.`);
  if (section.sectionType === "categoryFeed" && !section.category) add("category", "Category feed requires a category.");
  if (section.sectionType === "subCategoryFeed") {
    if (!section.category) add("category", "Subcategory feed requires a parent category.");
    if (!section.subCategory) add("subCategory", "Subcategory feed requires a subcategory.");
  }
  if (section.sectionType === "tagFeed" && !section.tag) add("tag", "Tag feed requires a tag.");
  if (["manualReports", "manualNews", "mixedManual"].includes(section.sectionType) && !(section.items || []).length) {
    add("items", "Manual sections require at least one selected report/news item.");
  }
  if (section.sectionType === "newsletter") {
    if (!String(section.newsletter?.heading || "").trim()) add("newsletter.heading", "Newsletter requires a heading.");
    if (!String(section.newsletter?.description || "").trim()) add("newsletter.description", "Newsletter requires a description.");
  }
  if (section.sectionType === "adBanner" && !String(section.ad?.imageUrl || section.title || "").trim()) {
    add("ad.imageUrl", "Ad banner requires an image URL or title.");
  }

  return errors;
};

const validateHome = (sections) => {
  const errors = {};
  const activeSections = sections.filter((section) => section.isActive !== false);
  if (!activeSections.length) errors.root = "At least one active homepage section is required.";
  sections.forEach((section, index) => {
    Object.assign(errors, validateSection(section, index));
  });
  return errors;
};

export default function HomeCMS() {
  const [config, setConfig] = useState(null);
  const [sections, setSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [reports, setReports] = useState([]);
  const [news, setNews] = useState([]);
  const [history, setHistory] = useState([]);
  const [activity, setActivity] = useState([]);
  const [archivedConfigs, setArchivedConfigs] = useState([]);
  const [publishedConfig, setPublishedConfig] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [publishChecklist, setPublishChecklist] = useState({
    validation: false,
    saved: false,
    preview: false,
    replace: false,
  });

  const normalizeSection = (section) => ({
    ...emptySection(),
    ...section,
    category: idOf(section.category),
    subCategory: idOf(section.subCategory),
    tag: idOf(section.tag),
    items: (section.items || []).map((item) => ({
      ...item,
      refId: idOf(item.refId),
    })),
  });

  const load = async () => {
    const [homeRes, catRes, subRes, tagRes, reportRes, newsRes, auditRes, activityRes] = await Promise.all([
      axiosInstance.get("/cms/home/admin"),
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
      axiosInstance.get("/tags/all"),
      axiosInstance.get("/reports"),
      axiosInstance.get("/news/preview/all"),
      axiosInstance.get("/cms/audit?type=home"),
      axiosInstance.get("/cms/audit?limit=10"),
    ]);

    const configs = Array.isArray(homeRes.data) ? homeRes.data : [];
    const first = configs.find((item) => item.status !== "archived") || configs[0] || null;
    const live = configs.find((item) => item.status === "published" && item.isActive) || null;
    const normalizedSections = (first?.sections || []).map(normalizeSection);
    const nextConfig = first || {
      name: "Homepage Draft",
      status: "draft",
      theme: "magazine",
      seo: {},
      globalSettings: {
        showBreakingTicker: true,
        showStickyCategoryBar: true,
        showNewsletterPopup: false,
        maxHomepageItems: 48,
      },
    };
    setConfig(nextConfig);
    setSections(normalizedSections);
    setPublishedConfig(live);
    setSavedSnapshot(snapshotPreviewPayload({
      name: nextConfig.name,
      theme: nextConfig.theme,
      seo: nextConfig.seo || {},
      globalSettings: nextConfig.globalSettings || {},
      sections: normalizedSections,
      expectedVersion: nextConfig.version || 1,
    }));
    setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    setSubCategories(Array.isArray(subRes.data) ? subRes.data : []);
    setTags(Array.isArray(tagRes.data) ? tagRes.data : []);
    setReports(Array.isArray(reportRes.data) ? reportRes.data : []);
    setNews(Array.isArray(newsRes.data?.news) ? newsRes.data.news : []);
    setHistory(Array.isArray(auditRes.data) ? auditRes.data : []);
    setActivity(Array.isArray(activityRes.data) ? activityRes.data : []);
    setArchivedConfigs(configs.filter((item) => item.status === "archived"));
  };

  useEffect(() => {
    load()
      .catch((err) => {
        console.error(err);
        setMessage(describeCmsError(err, "Homepage CMS"));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (localStorage.getItem("cmsTourSeen.home") !== "true") {
      setTourOpen(true);
    }
  }, []);

  const filteredSubCategories = (categoryId) =>
    subCategories.filter((sub) => idOf(sub.category) === categoryId);

  const updateSection = (index, patch) => {
    setSections((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const addManualItem = (sectionIndex, refType, refId) => {
    if (!refId) return;
    setSections((prev) => {
      const next = [...prev];
      const items = next[sectionIndex].items || [];
      next[sectionIndex] = {
        ...next[sectionIndex],
        items: [...items, { refType, refId, order: items.length, isPinned: false }],
      };
      return next;
    });
  };

  const removeManualItem = (sectionIndex, itemIndex) => {
    setSections((prev) => {
      const next = [...prev];
      next[sectionIndex] = {
        ...next[sectionIndex],
        items: next[sectionIndex].items.filter((_, idx) => idx !== itemIndex),
      };
      return next;
    });
  };

  const payload = useMemo(
    () => ({
      name: config?.name || "Homepage",
      theme: config?.theme || "magazine",
      seo: config?.seo || {},
      globalSettings: config?.globalSettings || {},
      sections,
      expectedVersion: config?.version || 1,
    }),
    [config, sections]
  );
  const previewRefs = useMemo(
    () => ({ categories, subCategories, tags, reports, news }),
    [categories, subCategories, tags, reports, news]
  );
  const previewConfig = useMemo(
    () => normalizeHomePreviewConfig(
      {
        ...config,
        ...payload,
        preview: true,
        previewSource: "form",
      },
      previewRefs
    ),
    [config, payload, previewRefs]
  );
  const publishedPreviewConfig = useMemo(
    () => publishedConfig ? normalizeHomePreviewConfig(publishedConfig, previewRefs) : null,
    [publishedConfig, previewRefs]
  );
  const currentSnapshot = useMemo(() => snapshotPreviewPayload(payload), [payload]);
  const isDirty = savedSnapshot ? currentSnapshot !== savedSnapshot : true;
  const validationIssueCount = useMemo(() => Object.keys(validateHome(sections)).length, [sections]);
  const livePreviewErrors = useMemo(() => validateHome(sections), [sections]);
  const workflow = useCmsWorkflow({
    type: "home",
    configId: config?._id || "local",
    onReload: () => load().then(() => setMessage("Reloaded latest homepage draft.")),
    onOpenPreview: () => {
      writeFullPreviewSession();
      window.open(`/admin/cms/preview/home/${config?._id || "local"}`, "_blank", "noopener,noreferrer");
    },
    getLocalSummary: () => `Sections: ${sections.map((section) => section.title || "Untitled").join(", ")}`,
  });

  useEffect(() => {
    if (isDirty) workflow.markEditing();
  }, [isDirty, workflow.markEditing]);

  const writeFullPreviewSession = () => {
    setPublishChecklist((prev) => ({ ...prev, preview: true }));
    writePreviewSession(HOME_PREVIEW_SESSION_KEY, {
      id: config?._id,
      type: "home",
      dirty: isDirty,
      errors: livePreviewErrors,
      config: previewConfig,
      liveConfig: publishedPreviewConfig,
    });
  };

  const save = async () => {
    const nextErrors = validateHome(sections);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setMessage("Fix validation errors before saving.");
      return;
    }

    setSaving(true);
    setMessage("");
    if (workflow.othersEditing.length) {
      workflow.notify("Another admin may be editing this draft. Saving will continue.", "warning");
    }
    try {
      const res = config?._id
        ? await axiosInstance.put(`/cms/home/${config._id}`, payload)
        : await axiosInstance.post("/cms/home", payload);
      setConfig(res.data);
      const normalizedSections = (res.data.sections || []).map(normalizeSection);
      setSections(normalizedSections);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        theme: res.data.theme,
        seo: res.data.seo || {},
        globalSettings: res.data.globalSettings || {},
        sections: normalizedSections,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Homepage draft saved.");
      workflow.notify("Homepage draft saved.", "success");
      workflow.markIdle();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 409) {
        workflow.markConflict("This homepage draft changed elsewhere. Reload before saving.", err.response.data);
        setMessage("This draft changed elsewhere. Reload before saving again.");
      } else {
        setMessage(describeCmsError(err, "Homepage CMS"));
      }
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    const nextErrors = validateHome(sections);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setMessage("Fix validation errors before publishing.");
      return;
    }
    if (!config?._id) {
      setMessage("Save the draft before publishing.");
      return;
    }
    setPublishChecklist({
      validation: Object.keys(nextErrors).length === 0,
      saved: !isDirty,
      preview: false,
      replace: Boolean(publishedConfig?._id),
    });
    setConfirmPublish(true);
  };

  const confirmPublishNow = async () => {
    setSaving(true);
    setMessage("");
    try {
      const res = await axiosInstance.patch(`/cms/home/${config._id}/publish`, {
        expectedVersion: config?.version || 1,
      });
      setConfig(res.data);
      const normalizedSections = (res.data.sections || []).map(normalizeSection);
      setSections(normalizedSections);
      setPublishedConfig(res.data);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        theme: res.data.theme,
        seo: res.data.seo || {},
        globalSettings: res.data.globalSettings || {},
        sections: normalizedSections,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Homepage published. Public homepage will use this config.");
      workflow.notify("Homepage published. Public cache cleared.", "success");
      workflow.markIdle();
      setConfirmPublish(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 409) {
        workflow.markConflict("This homepage draft changed elsewhere. Reload before publishing.", err.response.data);
        setMessage("This draft changed elsewhere. Reload before publishing.");
      } else {
        setMessage(describeCmsError(err, "Homepage CMS publish"));
      }
    } finally {
      setSaving(false);
    }
  };

  const restoreConfig = async (id) => {
    if (!window.confirm("Restore this archived homepage as a new draft? Preview archived configs before restoring when possible.")) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await axiosInstance.post(`/cms/home/${id}/restore`);
      setConfig(res.data);
      const normalizedSections = (res.data.sections || []).map(normalizeSection);
      setSections(normalizedSections);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        theme: res.data.theme,
        seo: res.data.seo || {},
        globalSettings: res.data.globalSettings || {},
        sections: normalizedSections,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Archived homepage restored as a new draft.");
      workflow.notify("Archived homepage restored as a new draft.", "success");
      workflow.markIdle();
      await load();
    } catch (err) {
      console.error(err);
      setMessage(describeCmsError(err, "Homepage CMS restore"));
    } finally {
      setSaving(false);
    }
  };

  const contentTitle = (item) => {
    const source = item.refType === "News" ? news : reports;
    return source.find((entry) => entry._id === item.refId)?.title || "Selected content";
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">CMS Control</p>
          <h2 className="text-2xl font-bold text-slate-900">Homepage CMS</h2>
          <p className="text-sm text-slate-500">Build sections, save draft, preview instantly, then publish.</p>
          {config?.status === "published" && config?.isActive && (
            <p className="mt-1 text-sm font-semibold text-emerald-700">Currently Live</p>
          )}
          {config?.status === "published" && config?.isActive && (
            <p className="mt-1 text-sm text-amber-700">Saving changes to a live config creates a draft copy before publishing.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTourOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-100">
            <HelpCircle size={15} /> Start Tour
          </button>
          <button type="button" onClick={() => setSections((prev) => [...prev, emptySection()])} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Plus size={15} /> Add Section
          </button>
          <Link onClick={writeFullPreviewSession} to={`/admin/cms/preview/home/${config?._id || "local"}`} className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-100">
            <Eye size={15} /> Open Full Preview
          </Link>
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
            <Save size={15} /> {saving ? "Saving..." : "Save Draft"}
          </button>
          <button type="button" onClick={publish} disabled={saving || validationIssueCount > 0} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
            <Rocket size={15} /> Publish{validationIssueCount ? ` (${validationIssueCount})` : ""}
          </button>
        </div>
      </div>

      {message && <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">{message}</div>}
      {loading && <FormSkeleton fields={6} />}
      {!!Object.keys(errors).length && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {Object.keys(errors).length} validation issue(s) found.
        </div>
      )}

      {!loading && (
      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
            <label className="text-sm font-semibold text-slate-700 md:col-span-2">
              Config Name
              <input value={config?.name || ""} onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Theme
              <select value={config?.theme || "magazine"} onChange={(e) => setConfig((prev) => ({ ...prev, theme: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                {["classic", "magazine", "breaking-news", "minimal", "feature-led"].map((theme) => <option key={theme} value={theme}>{theme}</option>)}
              </select>
            </label>
            <div className="text-sm font-semibold text-slate-700">
              Status
              <div className={`mt-2 rounded-xl border px-3 py-2 text-sm capitalize ${statusBadgeClass(config?.status, config?.isActive)}`}>
                {config?.status || "draft"}
                {config?.status === "published" && config?.isActive ? " / currently live" : config?.isActive ? " / active" : " / inactive"}
              </div>
            </div>
            <div className="md:col-span-4 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 md:grid-cols-3">
              <span>Version: {config?.version || 1}</span>
              <span>Updated: {formatDate(config?.updatedAt)}</span>
              <span>Published: {formatDate(config?.publishedAt)}</span>
              <span>Created by: {config?.createdBy?.name || config?.createdBy?.email || "Unknown"}</span>
              <span>Updated by: {config?.updatedBy?.name || config?.updatedBy?.email || "Unknown"}</span>
              <span>Published by: {config?.publishedBy?.name || config?.publishedBy?.email || "Not published"}</span>
            </div>
          </div>

          {sections.map((section, index) => (
            <article key={section._id || `section-${index}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 lg:grid-cols-4">
                <input value={section.title || ""} onChange={(e) => updateSection(index, { title: e.target.value, key: section.key || slugify(e.target.value) })} placeholder="Section title" className={`rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-2 ${errors[`sections.${index}.title`] ? "border-rose-300 focus-visible:ring-rose-300" : "border-slate-200 focus-visible:ring-slate-400"}`} />
                <input value={section.key || ""} onChange={(e) => updateSection(index, { key: slugify(e.target.value) })} placeholder="section-key" className={`rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-2 ${errors[`sections.${index}.key`] ? "border-rose-300 focus-visible:ring-rose-300" : "border-slate-200 focus-visible:ring-slate-400"}`} />
                <select value={section.sectionType} onChange={(e) => updateSection(index, { sectionType: e.target.value, category: "", subCategory: "", tag: "" })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                  {sectionTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
                <select value={section.layout} onChange={(e) => updateSection(index, { layout: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                  {layouts.map((layout) => <option key={layout} value={layout}>{layout}</option>)}
                </select>
                <input type="number" value={section.order || 0} onChange={(e) => updateSection(index, { order: Number(e.target.value) })} placeholder="Order" className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
                <input type="number" min="1" max="24" value={section.limit || 1} onChange={(e) => updateSection(index, { limit: Number(e.target.value) })} placeholder="Limit" className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
                {(section.sectionType === "categoryFeed" || section.sectionType === "subCategoryFeed") && (
                  <select value={section.category || ""} onChange={(e) => updateSection(index, { category: e.target.value, subCategory: "" })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                    <option value="">Select category</option>
                    {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
                  </select>
                )}
                {section.sectionType === "subCategoryFeed" && (
                  <select value={section.subCategory || ""} onChange={(e) => updateSection(index, { subCategory: e.target.value })} disabled={!section.category} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:bg-slate-100">
                    <option value="">Select subcategory</option>
                    {filteredSubCategories(section.category).map((sub) => <option key={sub._id} value={sub._id}>{sub.name}</option>)}
                  </select>
                )}
                {section.sectionType === "tagFeed" && (
                  <select value={section.tag || ""} onChange={(e) => updateSection(index, { tag: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                    <option value="">Select tag</option>
                    {tags.map((tag) => <option key={tag._id} value={tag._id}>{tag.name}</option>)}
                  </select>
                )}
              </div>
              {Object.entries(errors)
                .filter(([key]) => key.startsWith(`sections.${index}.`))
                .map(([key, value]) => (
                  <p key={key} className="mt-2 text-xs font-semibold text-rose-600">{value}</p>
                ))}

              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                {["isActive", "showImages", "showSummary", "showCategoryLabel", "showPublishDate", "showAuthor"].map((field) => (
                  <label key={field} className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={!!section[field]} onChange={(e) => updateSection(index, { [field]: e.target.checked })} />
                    {field}
                  </label>
                ))}
              </div>

              {["manualReports", "manualNews", "mixedManual"].includes(section.sectionType) && (
                <div className="mt-4 rounded-xl bg-slate-50 p-3">
                  <div className="grid gap-2 md:grid-cols-3">
                    {(section.sectionType === "manualReports" || section.sectionType === "mixedManual") && (
                      <select onChange={(e) => addManualItem(index, "Report", e.target.value)} value="" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                        <option value="">Add report</option>
                        {reports.map((report) => <option key={report._id} value={report._id}>{report.title}</option>)}
                      </select>
                    )}
                    {(section.sectionType === "manualNews" || section.sectionType === "mixedManual") && (
                      <select onChange={(e) => addManualItem(index, "News", e.target.value)} value="" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                        <option value="">Add news</option>
                        {news.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="mt-3 space-y-2">
                    {(section.items || []).map((item, itemIndex) => (
                      <div key={`${item.refType}-${item.refId}-${itemIndex}`} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm">
                        <span>{item.refType}: {contentTitle(item)}</span>
                        <button type="button" onClick={() => removeManualItem(index, itemIndex)} className="text-rose-600"><Trash2 size={14} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section.sectionType === "adBanner" && (
                <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 md:grid-cols-2">
                  {["imageUrl", "linkUrl", "alt", "sponsorName"].map((field) => (
                    <input key={field} value={section.ad?.[field] || ""} onChange={(e) => updateSection(index, { ad: { ...(section.ad || {}), [field]: e.target.value } })} placeholder={field} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  ))}
                </div>
              )}

              {section.sectionType === "newsletter" && (
                <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 md:grid-cols-2">
                  {["heading", "description", "buttonLabel", "actionUrl"].map((field) => (
                    <input key={field} value={section.newsletter?.[field] || ""} onChange={(e) => updateSection(index, { newsletter: { ...(section.newsletter || {}), [field]: e.target.value } })} placeholder={field} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  ))}
                </div>
              )}

              {section.sectionType === "htmlBlock" && (
                <textarea value={section.customHtml || ""} onChange={(e) => updateSection(index, { customHtml: e.target.value })} placeholder="Custom HTML" className="mt-4 min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
              )}

              <div className="mt-4 flex justify-end">
                <button type="button" onClick={() => setSections((prev) => prev.filter((_, idx) => idx !== index))} className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  <Trash2 size={13} /> Remove Section
                </button>
              </div>
            </article>
          ))}
          {!sections.length && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
              <p className="text-sm font-black uppercase tracking-wide text-slate-500">Empty Homepage Draft</p>
              <h3 className="mt-2 text-xl font-bold text-slate-950">Create your first homepage section</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Add at least one active section before publishing. For a new install, run
                <span className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run seed:cms</span>
                to create safe starter CMS configs.
              </p>
              <button type="button" onClick={() => setSections([{ ...emptySection(), title: "Top Stories", key: "top-stories", sectionType: "topStories" }])} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                <Plus size={15} /> Create Starter Section
              </button>
            </div>
          )}
        </div>

        <aside className="sticky top-4 h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Eye size={16} className="text-slate-500" />
            <h3 className="font-bold text-slate-950">Homepage Preview</h3>
            <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-sky-700">Live Form Preview</span>
            {isDirty && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-amber-700">Unsaved Changes</span>}
          </div>
          {!!Object.keys(livePreviewErrors).length && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Preview is best-effort. {Object.keys(livePreviewErrors).length} validation issue(s) must be fixed before save/publish.
            </div>
          )}
          <div className="max-h-[640px] overflow-auto rounded-2xl bg-slate-950 p-3">
            <CMSHomeSections
              config={previewConfig}
              compact
              contentPool={{
                articles: [...reports, ...news],
                breakingNews: [],
              }}
            />
          </div>
          {(!reports.length || !news.length || !categories.length || !tags.length) && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Some content sources are empty. Publish reports/news and add categories/tags to make dynamic homepage sections show real content.
            </div>
          )}
          <div className="mt-4">
            <CMSWorkflowPanel
              workflow={workflow}
              activity={activity}
              previewBasePath="/admin/cms/preview/home"
              title="Homepage Workflow"
            />
          </div>

          <div className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs md:grid-cols-2">
            <div>
              <p className="font-black uppercase tracking-wide text-slate-500">Currently Published</p>
              <div className="mt-2 space-y-1">
                {(publishedPreviewConfig?.sections || []).filter((section) => section.isActive !== false).slice(0, 5).map((section, index) => (
                  <p key={`live-section-${section._id || index}`} className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700">{section.title || "Untitled section"}</p>
                ))}
                {!publishedPreviewConfig?.sections?.length && <p className="text-slate-500">No live homepage config.</p>}
              </div>
            </div>
            <div>
              <p className="font-black uppercase tracking-wide text-sky-600">Draft/Form Preview</p>
              <div className="mt-2 space-y-1">
                {previewConfig.sections.filter((section) => section.isActive !== false).slice(0, 5).map((section, index) => (
                  <p key={`draft-section-${section._id || index}`} className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700">{section.title || "Untitled section"}</p>
                ))}
                {!previewConfig.sections.length && <p className="text-slate-500">No draft sections.</p>}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <h3 className="font-bold text-slate-950">History</h3>
            <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
              {history.slice(0, 8).map((log) => (
                <div key={log._id} className="rounded-xl bg-white p-3 text-xs text-slate-600">
                  <p className="font-bold capitalize text-slate-900">{String(log.action || "").replace(/_/g, " ")}</p>
                  <p>{formatDate(log.createdAt)}</p>
                  <p>{log.actor?.name || log.actor?.email || "System"}</p>
                  <p className="mt-1">Before: v{log.before?.version || "-"} / After: v{log.after?.version || "-"}</p>
                </div>
              ))}
              {!history.length && <p className="text-sm text-slate-500">No audit history yet.</p>}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <h3 className="font-bold text-slate-950">Restore Archived</h3>
            <div className="mt-3 space-y-2">
              {archivedConfigs.slice(0, 5).map((item) => (
                <div key={item._id} className="rounded-xl bg-white p-3 text-xs text-slate-600">
                  <p className="font-bold text-slate-900">{item.name}</p>
                  <p>Version {item.version || 1} / {formatDate(item.updatedAt)}</p>
                  <Link to={`/admin/cms/preview/home/${item._id}`} className="mt-2 mr-2 inline-flex rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-100">
                    Preview Archived
                  </Link>
                  <button type="button" onClick={() => restoreConfig(item._id)} className="mt-2 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
                    Restore as Draft
                  </button>
                </div>
              ))}
              {!archivedConfigs.length && <p className="text-sm text-slate-500">No archived configs available.</p>}
            </div>
          </div>
        </aside>
      </div>
      )}

      {tourOpen && (
        <Suspense fallback={null}>
          <CMSGuidedTour
            tourKey="home"
            slides={cmsTours.home}
            open={tourOpen}
            onClose={() => setTourOpen(false)}
          />
        </Suspense>
      )}

      {confirmPublish && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-950">Publish homepage?</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              This will replace the current public homepage layout and sections.
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
              {[
                ["validation", "Validation passed"],
                ["saved", "No unsaved changes"],
                ["preview", "Full preview reviewed"],
                ["replace", "I understand this replaces the live homepage"],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={!!publishChecklist[key]}
                    onChange={(e) => setPublishChecklist((prev) => ({ ...prev, [key]: e.target.checked }))}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmPublish(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button type="button" onClick={confirmPublishNow} disabled={saving || Object.values(publishChecklist).some((item) => !item)} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? "Publishing..." : "Confirm Publish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
