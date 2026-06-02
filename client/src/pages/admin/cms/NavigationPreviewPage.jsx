import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import {
  NAV_PREVIEW_SESSION_KEY,
  previewDeviceModes,
  readPreviewSession,
  summarizeNavigationChanges,
} from "../../../utils/cmsPreviewSync";

const CMSNavigationPublicPreview = lazy(() =>
  import("../../../components/cms/CMSPublicPreview").then((mod) => ({
    default: mod.CMSNavigationPublicPreview,
  }))
);

export default function NavigationPreviewPage() {
  const { id } = useParams();
  const [config, setConfig] = useState(null);
  const [sessionPreview, setSessionPreview] = useState(null);
  const [savedConfig, setSavedConfig] = useState(null);
  const [liveConfig, setLiveConfig] = useState(null);
  const [previewMode, setPreviewMode] = useState("current");
  const [deviceMode, setDeviceMode] = useState("desktop");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    const localPreview = readPreviewSession(NAV_PREVIEW_SESSION_KEY, id);
    if (localPreview?.config) {
      setSessionPreview(localPreview);
      setConfig(localPreview.config);
      setLiveConfig(localPreview.liveConfig || null);
      setLoading(false);
    }

    axiosInstance
      .get(`/cms/navigation/${id}/preview`)
      .then((res) => {
        if (mounted) {
          setSavedConfig(res.data);
          if (!localPreview?.config) setConfig(res.data);
        }
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load navigation preview.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
    axiosInstance
      .get("/cms/navigation/public?location=header")
      .then((res) => {
        if (mounted && !localPreview?.liveConfig) setLiveConfig(res.data);
      })
      .catch(() => null);
  }, [id]);

  const useCurrentForm = () => {
    if (sessionPreview?.config) {
      setConfig(sessionPreview.config);
      setPreviewMode("current");
    }
  };

  const reloadSavedDraft = () => {
    if (savedConfig) {
      setConfig(savedConfig);
      setPreviewMode("saved");
    }
  };

  const compareWithLive = () => {
    if (liveConfig) {
      setConfig(liveConfig);
      setPreviewMode("live");
    }
  };

  const changeSummary = summarizeNavigationChanges(liveConfig, sessionPreview?.config || savedConfig || config);
  const issueCount = sessionPreview?.errors ? Object.keys(sessionPreview.errors).length : 0;
  const device = previewDeviceModes[deviceMode] || previewDeviceModes.desktop;
  const previewNavCount = (config?.items || []).filter((item) => item.visible !== false).length;
  const liveNavCount = (liveConfig?.items || []).filter((item) => item.visible !== false).length;

  if (loading) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">Loading navigation preview...</div>;
  }

  if (!config) {
    return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-sm text-rose-700">{error || "Navigation config not found."}</div>;
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-2">
            <p className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-700">Draft Preview</p>
            {sessionPreview?.dirty && (
              <p className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-sky-700">Includes Unsaved Changes</p>
            )}
          </div>
          <h2 className="text-2xl font-bold text-slate-950">{config.name}</h2>
          <p className="text-sm text-slate-500">
            {sessionPreview ? "This preview uses the current NavCMS form state from this browser tab." : "This preview uses the saved draft config."} It is not public until published.
          </p>
          {!!sessionPreview?.errors && !!Object.keys(sessionPreview.errors).length && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
              Best-effort preview: {Object.keys(sessionPreview.errors).length} validation issue(s) still need fixing before publish.
            </p>
          )}
        </div>
        <Link to="/admin/navigation" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
          <ArrowLeft size={16} />
          Back to NavCMS
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-slate-500">Device Preview</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(previewDeviceModes).map(([key, mode]) => (
              <button key={key} type="button" onClick={() => setDeviceMode(key)} className={`rounded-xl px-3 py-2 text-xs font-bold ${deviceMode === key ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
                {mode.label}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-slate-500">Preview Controls</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={useCurrentForm} disabled={!sessionPreview?.config} className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 disabled:opacity-50">Use Current Form</button>
            <button type="button" onClick={reloadSavedDraft} disabled={!savedConfig} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">Reload Saved Draft</button>
            <button type="button" onClick={compareWithLive} disabled={!liveConfig} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 disabled:opacity-50">Compare With Live</button>
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-500">Active mode: {previewMode}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-slate-500">Publish Readiness</p>
          <div className="mt-3 space-y-2 text-sm">
            <p className={issueCount ? "font-semibold text-amber-700" : "font-semibold text-emerald-700"}>{issueCount ? `${issueCount} validation issue(s)` : "Validation ready"}</p>
            <p className={sessionPreview?.dirty ? "font-semibold text-amber-700" : "font-semibold text-slate-600"}>{sessionPreview?.dirty ? "Unsaved changes included" : "No unsaved changes in preview"}</p>
            <p className="text-slate-600">Status: {config?.status || "draft"}</p>
            <p className="text-slate-600">Last published: {config?.publishedAt ? new Date(config.publishedAt).toLocaleString() : "Never"}</p>
            {liveConfig && previewMode !== "live" && previewNavCount !== liveNavCount && (
              <p className="font-semibold text-sky-700">Preview nav items: {previewNavCount} / public live: {liveNavCount}</p>
            )}
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-black uppercase tracking-wide text-slate-500">Change Summary</p>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {changeSummary.length ? changeSummary.slice(0, 8).map((change, index) => (
            <div key={`${change.text}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
              {change.text}
            </div>
          )) : <p className="text-sm text-slate-500">No meaningful differences detected against live navigation.</p>}
        </div>
      </div>
      <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading preview renderer...</div>}>
        <div className={`mx-auto transition-all duration-300 ${device.widthClass}`} data-testid="cms-preview-frame">
          <CMSNavigationPublicPreview config={config} deviceMode={deviceMode} />
        </div>
      </Suspense>
    </section>
  );
}
