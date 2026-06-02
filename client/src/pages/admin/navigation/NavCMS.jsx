import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, HelpCircle, Plus, Rocket, Save, Trash2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { NavCMSSkeleton } from "../../../components/ui/Skeleton";
import { cmsTours } from "../../../data/cmsTours";
import {
  NAV_PREVIEW_SESSION_KEY,
  normalizeNavigationPreviewConfig,
  snapshotPreviewPayload,
  writePreviewSession,
} from "../../../utils/cmsPreviewSync";
import { CMSNavigationPublicPreview } from "../../../components/cms/CMSPublicPreview";
import { CMSWorkflowPanel, useCmsWorkflow } from "../../../hooks/useCmsWorkflow";
import { describeCmsError } from "../../../utils/cmsErrors";

const CMSGuidedTour = lazy(() => import("../../../components/cms/CMSGuidedTour"));

const emptyItem = () => ({
  label: "",
  type: "custom",
  url: "",
  pageKey: "",
  category: "",
  subCategory: "",
  tag: "",
  order: 0,
  visible: true,
  openInNewTab: false,
  badgeText: "",
  badgeTone: "none",
  children: [],
});

const itemTypes = ["custom", "page", "category", "subcategory", "tag"];
const locations = ["header", "footer", "mobile", "utility"];
const pageKeys = ["home", "portal", "magazine", "profile"];

const idOf = (value) => value?._id || value || "";
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "Never");

const statusBadgeClass = (status, isActive) => {
  if (status === "published" && isActive) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "published") return "border-blue-200 bg-blue-50 text-blue-700";
  if (status === "archived") return "border-slate-200 bg-slate-100 text-slate-600";
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const validateNavItem = (item, path, label) => {
  const errors = {};
  const add = (field, message) => {
    errors[`${path}.${field}`] = message;
  };

  if (!String(item.label || "").trim()) add("label", `${label} label is required.`);
  if (item.type === "custom" && !String(item.url || "").trim()) add("url", `${label} custom link requires a URL.`);
  if (item.type === "page" && !String(item.pageKey || "").trim()) add("pageKey", `${label} page link requires a page.`);
  if (item.type === "category" && !item.category) add("category", `${label} category link requires a category.`);
  if (item.type === "subcategory") {
    if (!item.category) add("category", `${label} subcategory link requires a parent category.`);
    if (!item.subCategory) add("subCategory", `${label} subcategory link requires a subcategory.`);
  }
  if (item.type === "tag" && !item.tag) add("tag", `${label} tag link requires a tag.`);

  (item.children || []).forEach((child, childIndex) => {
    Object.assign(errors, validateNavItem(child, `${path}.children.${childIndex}`, `${label} child ${childIndex + 1}`));
  });

  return errors;
};

const validateNavigation = (items) => {
  const errors = {};
  const visibleItems = items.filter((item) => item.visible !== false);
  if (!visibleItems.length) errors.root = "At least one visible navigation item is required.";
  items.forEach((item, index) => {
    Object.assign(errors, validateNavItem(item, `items.${index}`, `Item ${index + 1}`));
  });
  return errors;
};

export default function NavCMS() {
  const [config, setConfig] = useState(null);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [tags, setTags] = useState([]);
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

  const load = async () => {
    const [navRes, catRes, subRes, tagRes, auditRes, activityRes] = await Promise.all([
      axiosInstance.get("/cms/navigation/admin?location=header"),
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
      axiosInstance.get("/tags/all"),
      axiosInstance.get("/cms/audit?type=navigation"),
      axiosInstance.get("/cms/audit?limit=10"),
    ]);

    const configs = Array.isArray(navRes.data) ? navRes.data : [];
    const first = configs.find((item) => item.status !== "archived") || configs[0] || null;
    const live = configs.find((item) => item.status === "published" && item.isActive) || null;
    const normalizedItems = (first?.items || []).map(normalizeItem);
    const nextConfig = first || {
      name: "Header Navigation Draft",
      location: "header",
      status: "draft",
      settings: { showLogo: true, showSearch: true, showAuthLinks: true, sticky: true, maxDepth: 2 },
    };
    setConfig(first || {
      name: "Header Navigation Draft",
      location: "header",
      status: "draft",
      settings: { showLogo: true, showSearch: true, showAuthLinks: true, sticky: true, maxDepth: 2 },
    });
    setItems(normalizedItems);
    setPublishedConfig(live);
    setSavedSnapshot(snapshotPreviewPayload({
      name: nextConfig.name,
      location: nextConfig.location,
      settings: nextConfig.settings || {},
      items: normalizedItems,
      expectedVersion: nextConfig.version || 1,
    }));
    setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    setSubCategories(Array.isArray(subRes.data) ? subRes.data : []);
    setTags(Array.isArray(tagRes.data) ? tagRes.data : []);
    setHistory(Array.isArray(auditRes.data) ? auditRes.data : []);
    setActivity(Array.isArray(activityRes.data) ? activityRes.data : []);
    setArchivedConfigs(configs.filter((item) => item.status === "archived"));
  };

  useEffect(() => {
    load()
      .catch((err) => {
        console.error(err);
        setMessage(describeCmsError(err, "Navigation CMS"));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (localStorage.getItem("cmsTourSeen.nav") !== "true") {
      setTourOpen(true);
    }
  }, []);

  const normalizeItem = (item) => ({
    ...emptyItem(),
    ...item,
    category: idOf(item.category),
    subCategory: idOf(item.subCategory),
    tag: idOf(item.tag),
    children: (item.children || []).map(normalizeItem),
  });

  const filteredSubCategories = (categoryId) =>
    subCategories.filter((sub) => idOf(sub.category) === categoryId);

  const updateItem = (index, patch) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const updateChild = (parentIndex, childIndex, patch) => {
    setItems((prev) => {
      const next = [...prev];
      const children = [...(next[parentIndex].children || [])];
      children[childIndex] = { ...children[childIndex], ...patch };
      next[parentIndex] = { ...next[parentIndex], children };
      return next;
    });
  };

  const removeChild = (parentIndex, childIndex) => {
    setItems((prev) => {
      const next = [...prev];
      next[parentIndex] = {
        ...next[parentIndex],
        children: next[parentIndex].children.filter((_, idx) => idx !== childIndex),
      };
      return next;
    });
  };

  const payload = useMemo(
    () => ({
      name: config?.name || "Header Navigation",
      location: config?.location || "header",
      settings: config?.settings || {},
      items,
      expectedVersion: config?.version || 1,
    }),
    [config, items]
  );
  const previewRefs = useMemo(
    () => ({ categories, subCategories, tags }),
    [categories, subCategories, tags]
  );
  const previewConfig = useMemo(
    () => normalizeNavigationPreviewConfig(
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
    () => publishedConfig ? normalizeNavigationPreviewConfig(publishedConfig, previewRefs) : null,
    [publishedConfig, previewRefs]
  );
  const currentSnapshot = useMemo(() => snapshotPreviewPayload(payload), [payload]);
  const isDirty = savedSnapshot ? currentSnapshot !== savedSnapshot : true;
  const validationIssueCount = useMemo(() => Object.keys(validateNavigation(items)).length, [items]);
  const livePreviewErrors = useMemo(() => validateNavigation(items), [items]);
  const workflow = useCmsWorkflow({
    type: "navigation",
    configId: config?._id || "local",
    onReload: () => load().then(() => setMessage("Reloaded latest navigation draft.")),
    onOpenPreview: () => {
      writeFullPreviewSession();
      window.open(`/admin/cms/preview/navigation/${config?._id || "local"}`, "_blank", "noopener,noreferrer");
    },
    getLocalSummary: () => `Nav items: ${items.map((item) => item.label || "Untitled").join(", ")}`,
  });

  useEffect(() => {
    if (isDirty) workflow.markEditing();
  }, [isDirty, workflow.markEditing]);

  const writeFullPreviewSession = () => {
    setPublishChecklist((prev) => ({ ...prev, preview: true }));
    writePreviewSession(NAV_PREVIEW_SESSION_KEY, {
      id: config?._id,
      type: "navigation",
      dirty: isDirty,
      errors: livePreviewErrors,
      config: previewConfig,
      liveConfig: publishedPreviewConfig,
    });
  };

  const save = async () => {
    const nextErrors = validateNavigation(items);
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
        ? await axiosInstance.put(`/cms/navigation/${config._id}`, payload)
        : await axiosInstance.post("/cms/navigation", payload);
      setConfig(res.data);
      const normalizedItems = (res.data.items || []).map(normalizeItem);
      setItems(normalizedItems);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        location: res.data.location,
        settings: res.data.settings || {},
        items: normalizedItems,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Navigation draft saved.");
      workflow.notify("Navigation draft saved.", "success");
      workflow.markIdle();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 409) {
        workflow.markConflict("This navigation draft changed elsewhere. Reload before saving.", err.response.data);
        setMessage("This draft changed elsewhere. Reload before saving again.");
      } else {
        setMessage(describeCmsError(err, "Navigation CMS"));
      }
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    const nextErrors = validateNavigation(items);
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
      const res = await axiosInstance.patch(`/cms/navigation/${config._id}/publish`, {
        expectedVersion: config?.version || 1,
      });
      setConfig(res.data);
      const normalizedItems = (res.data.items || []).map(normalizeItem);
      setItems(normalizedItems);
      setPublishedConfig(res.data);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        location: res.data.location,
        settings: res.data.settings || {},
        items: normalizedItems,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Navigation published. Public navigation will use this config.");
      workflow.notify("Navigation published. Public cache cleared.", "success");
      workflow.markIdle();
      setConfirmPublish(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 409) {
        workflow.markConflict("This navigation draft changed elsewhere. Reload before publishing.", err.response.data);
        setMessage("This draft changed elsewhere. Reload before publishing.");
      } else {
        setMessage(describeCmsError(err, "Navigation CMS publish"));
      }
    } finally {
      setSaving(false);
    }
  };

  const restoreConfig = async (id) => {
    if (!window.confirm("Restore this archived navigation as a new draft? Preview archived configs before restoring when possible.")) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await axiosInstance.post(`/cms/navigation/${id}/restore`);
      setConfig(res.data);
      const normalizedItems = (res.data.items || []).map(normalizeItem);
      setItems(normalizedItems);
      setSavedSnapshot(snapshotPreviewPayload({
        name: res.data.name,
        location: res.data.location,
        settings: res.data.settings || {},
        items: normalizedItems,
        expectedVersion: res.data.version || 1,
      }));
      setMessage("Archived navigation restored as a new draft.");
      workflow.notify("Archived navigation restored as a new draft.", "success");
      workflow.markIdle();
      await load();
    } catch (err) {
      console.error(err);
      setMessage(describeCmsError(err, "Navigation CMS restore"));
    } finally {
      setSaving(false);
    }
  };

  const renderDynamicFields = (item, onChange) => (
    <>
      {item.type === "custom" && (
        <input
          value={item.url || ""}
          onChange={(e) => onChange({ url: e.target.value })}
          placeholder="/custom-url"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        />
      )}
      {item.type === "page" && (
        <select
          value={item.pageKey || ""}
          onChange={(e) => onChange({ pageKey: e.target.value, url: `/${e.target.value === "home" ? "" : e.target.value}` })}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <option value="">Select page</option>
          {pageKeys.map((key) => <option key={key} value={key}>{key}</option>)}
        </select>
      )}
      {(item.type === "category" || item.type === "subcategory") && (
        <select
          value={item.category || ""}
          onChange={(e) => onChange({ category: e.target.value, subCategory: "" })}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <option value="">Select category</option>
          {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
        </select>
      )}
      {item.type === "subcategory" && (
        <select
          value={item.subCategory || ""}
          onChange={(e) => onChange({ subCategory: e.target.value })}
          disabled={!item.category}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:bg-slate-100"
        >
          <option value="">Select subcategory</option>
          {filteredSubCategories(item.category).map((sub) => <option key={sub._id} value={sub._id}>{sub.name}</option>)}
        </select>
      )}
      {item.type === "tag" && (
        <select
          value={item.tag || ""}
          onChange={(e) => onChange({ tag: e.target.value })}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <option value="">Select tag</option>
          {tags.map((tag) => <option key={tag._id} value={tag._id}>{tag.name}</option>)}
        </select>
      )}
    </>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">CMS Control</p>
          <h2 className="text-2xl font-bold text-slate-900">Navigation CMS</h2>
          <p className="text-sm text-slate-500">Save draft, preview below, then publish to update public navigation.</p>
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
          <button type="button" onClick={() => setItems((prev) => [...prev, emptyItem()])} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Plus size={15} /> Add Item
          </button>
          <Link onClick={writeFullPreviewSession} to={`/admin/cms/preview/navigation/${config?._id || "local"}`} className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-100">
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
      {loading && <NavCMSSkeleton />}
      {!!Object.keys(errors).length && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {Object.keys(errors).length} validation issue(s) found.
        </div>
      )}

      {!loading && (
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">
              Name
              <input value={config?.name || ""} onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Location
              <select value={config?.location || "header"} onChange={(e) => setConfig((prev) => ({ ...prev, location: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                {locations.map((location) => <option key={location} value={location}>{location}</option>)}
              </select>
            </label>
            <div className="text-sm font-semibold text-slate-700">
              Status
              <div className={`mt-2 rounded-xl border px-3 py-2 text-sm capitalize ${statusBadgeClass(config?.status, config?.isActive)}`}>
                {config?.status || "draft"}
                {config?.status === "published" && config?.isActive ? " / currently live" : config?.isActive ? " / active" : " / inactive"}
              </div>
            </div>
            <div className="md:col-span-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 md:grid-cols-3">
              <span>Version: {config?.version || 1}</span>
              <span>Updated: {formatDate(config?.updatedAt)}</span>
              <span>Published: {formatDate(config?.publishedAt)}</span>
              <span>Created by: {config?.createdBy?.name || config?.createdBy?.email || "Unknown"}</span>
              <span>Updated by: {config?.updatedBy?.name || config?.updatedBy?.email || "Unknown"}</span>
              <span>Published by: {config?.publishedBy?.name || config?.publishedBy?.email || "Not published"}</span>
            </div>
          </div>

          {items.map((item, index) => (
            <div key={item._id || `item-${index}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 lg:grid-cols-4">
                <input value={item.label || ""} onChange={(e) => updateItem(index, { label: e.target.value })} placeholder="Label" className={`rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-2 ${errors[`items.${index}.label`] ? "border-rose-300 focus-visible:ring-rose-300" : "border-slate-200 focus-visible:ring-slate-400"}`} />
                <select value={item.type} onChange={(e) => updateItem(index, { type: e.target.value, category: "", subCategory: "", tag: "", url: "", pageKey: "" })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                  {itemTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
                <input type="number" value={item.order || 0} onChange={(e) => updateItem(index, { order: Number(e.target.value) })} placeholder="Order" className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-slate-400" />
                {renderDynamicFields(item, (patch) => updateItem(index, patch))}
              </div>
              {Object.entries(errors)
                .filter(([key]) => key.startsWith(`items.${index}.`))
                .map(([key, value]) => (
                  <p key={key} className="mt-2 text-xs font-semibold text-rose-600">{value}</p>
                ))}

              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={!!item.visible} onChange={(e) => updateItem(index, { visible: e.target.checked })} /> Visible</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={!!item.openInNewTab} onChange={(e) => updateItem(index, { openInNewTab: e.target.checked })} /> New tab</label>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3">
                {(item.children || []).map((child, childIndex) => (
                  <div key={child._id || `child-${index}-${childIndex}`} className="grid gap-2 lg:grid-cols-5">
                    <input value={child.label || ""} onChange={(e) => updateChild(index, childIndex, { label: e.target.value })} placeholder="Child label" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                    <select value={child.type} onChange={(e) => updateChild(index, childIndex, { type: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2 text-sm capitalize">
                      {itemTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    {renderDynamicFields(child, (patch) => updateChild(index, childIndex, patch))}
                    <button type="button" onClick={() => removeChild(index, childIndex)} className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => updateItem(index, { children: [...(item.children || []), emptyItem()] })} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                  <Plus size={13} /> Add Dropdown Item
                </button>
              </div>

              <div className="mt-4 flex justify-end">
                <button type="button" onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== index))} className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  <Trash2 size={13} /> Remove Item
                </button>
              </div>
            </div>
          ))}
          {!items.length && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
              <p className="text-sm font-black uppercase tracking-wide text-slate-500">Empty Navigation Draft</p>
              <h3 className="mt-2 text-xl font-bold text-slate-950">Create your first menu item</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Add at least one visible navigation item before saving or publishing. For a new install, run
                <span className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run seed:cms</span>
                to create a safe default header navigation and homepage.
              </p>
              <button type="button" onClick={() => setItems([emptyItem()])} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                <Plus size={15} /> Create Default Item
              </button>
            </div>
          )}
        </div>

        <aside className="sticky top-4 h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Eye size={16} className="text-slate-500" />
            <h3 className="font-bold text-slate-950">Live Navigation Preview</h3>
            <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-sky-700">Live Form Preview</span>
            {isDirty && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-amber-700">Unsaved Changes</span>}
          </div>
          {!!Object.keys(livePreviewErrors).length && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Preview is best-effort. {Object.keys(livePreviewErrors).length} validation issue(s) must be fixed before save/publish.
            </div>
          )}
          <CMSNavigationPublicPreview config={previewConfig} compact />
          {(!categories.length || !tags.length) && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Some link sources are empty. Add categories, subcategories, or tags before using those nav item types.
            </div>
          )}
          <div className="mt-4">
            <CMSWorkflowPanel
              workflow={workflow}
              activity={activity}
              previewBasePath="/admin/cms/preview/navigation"
              title="Navigation Workflow"
            />
          </div>

          <div className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs md:grid-cols-2">
            <div>
              <p className="font-black uppercase tracking-wide text-slate-500">Currently Published</p>
              <div className="mt-2 space-y-1">
                {(publishedPreviewConfig?.items || []).filter((item) => item.visible !== false).slice(0, 5).map((item, index) => (
                  <p key={`live-${item._id || index}`} className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700">{item.label || "Untitled"}</p>
                ))}
                {!publishedPreviewConfig?.items?.length && <p className="text-slate-500">No live nav config.</p>}
              </div>
            </div>
            <div>
              <p className="font-black uppercase tracking-wide text-sky-600">Draft/Form Preview</p>
              <div className="mt-2 space-y-1">
                {previewConfig.items.filter((item) => item.visible !== false).slice(0, 5).map((item, index) => (
                  <p key={`draft-${item._id || index}`} className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700">{item.label || "Untitled"}</p>
                ))}
                {!previewConfig.items.length && <p className="text-slate-500">No draft nav items.</p>}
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
                  <p className="mt-1">Before: v{log.before?.version || "-" } / After: v{log.after?.version || "-"}</p>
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
                  <Link to={`/admin/cms/preview/navigation/${item._id}`} className="mt-2 mr-2 inline-flex rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-100">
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
            tourKey="nav"
            slides={cmsTours.nav}
            open={tourOpen}
            onClose={() => setTourOpen(false)}
          />
        </Suspense>
      )}

      {confirmPublish && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-950">Publish navigation?</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              This will replace the current public navigation for the selected location.
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
              {[
                ["validation", "Validation passed"],
                ["saved", "No unsaved changes"],
                ["preview", "Full preview reviewed"],
                ["replace", "I understand this replaces the live navigation"],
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
