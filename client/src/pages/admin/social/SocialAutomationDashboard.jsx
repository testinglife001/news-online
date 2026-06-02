import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Clapperboard, Play, RefreshCw, Send, Share2, Video } from "lucide-react";
import axiosInstance from "../../../utils/axiosInstance";

const panel = "rounded-lg border border-slate-200 bg-white p-4 shadow-sm";
const input = "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-700";

function ProviderCard({ id, provider }) {
  const Icon = id === "facebook" ? Share2 : Video;
  return (
    <div className={panel}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-950 text-white">
            <Icon size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold capitalize text-slate-900">{id}</h3>
            <p className="text-xs text-slate-500">{provider?.mode || "dry-run"}</p>
          </div>
        </div>
        <span className={`rounded-full px-2 py-1 text-xs font-bold ${provider?.configured ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
          {provider?.configured ? "Configured" : "Needs env"}
        </span>
      </div>
      <div className="mt-3 text-xs text-slate-500">
        Required: {(provider?.requiredEnv || []).join(", ")}
      </div>
    </div>
  );
}

function Table({ title, rows, columns }) {
  return (
    <section className={panel}>
      <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>{columns.map((column) => <th key={column.key} className="px-2 py-2">{column.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows?.length ? rows.map((row) => (
              <tr key={row._id} className="border-b border-slate-100 last:border-0">
                {columns.map((column) => <td key={column.key} className="px-2 py-2 text-slate-700">{column.render ? column.render(row) : row[column.key]}</td>)}
              </tr>
            )) : (
              <tr><td className="px-2 py-4 text-slate-500" colSpan={columns.length}>No records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function SocialAutomationDashboard() {
  const [status, setStatus] = useState(null);
  const [posts, setPosts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState({
    contentId: "",
    contentModel: "Content",
    provider: "facebook",
    format: "text",
    scheduledFor: "",
  });
  const [selectedPost, setSelectedPost] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const [statusRes, postsRes, jobsRes] = await Promise.all([
      axiosInstance.get("/api/social/status"),
      axiosInstance.get("/api/social/posts"),
      axiosInstance.get("/api/social/jobs"),
    ]);
    setStatus(statusRes.data.data);
    setPosts(postsRes.data.data || []);
    setJobs(jobsRes.data.data || []);
  };

  useEffect(() => {
    load().catch((error) => setMessage(error.response?.data?.message || "Failed to load social automation data."));
  }, []);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const createDraft = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await axiosInstance.post("/api/social/drafts", form);
      setSelectedPost(res.data.data?._id || "");
      setMessage("Social draft generated.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to generate draft.");
    } finally {
      setLoading(false);
    }
  };

  const scheduleDraft = async () => {
    if (!selectedPost) return setMessage("Select or generate a post first.");
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post(`/api/social/posts/${selectedPost}/schedule`, {
        scheduledFor: form.scheduledFor || new Date().toISOString(),
        dryRun: true,
      });
      setMessage("Publish job queued in dry-run mode.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to schedule post.");
    } finally {
      setLoading(false);
    }
  };

  const runJob = async (jobId) => {
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post(`/api/social/jobs/${jobId}/run`, { forceDryRun: true });
      setMessage("Dry-run publish executed.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to run publish job.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-500">Phase 10</p>
          <h1 className="text-2xl font-black text-slate-950">Social Automation & Publishing</h1>
        </div>
        <button type="button" onClick={() => load()} className="inline-flex items-center gap-2 rounded bg-slate-950 px-3 py-2 text-sm font-bold text-white">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ProviderCard id="facebook" provider={status?.providers?.facebook} />
        <ProviderCard id="youtube" provider={status?.providers?.youtube} />
      </div>

      <section className={panel}>
        <div className="grid gap-4 md:grid-cols-5">
          <label className="block text-sm font-bold text-slate-700 md:col-span-2">
            Content ID
            <input className={input} value={form.contentId} onChange={(event) => setField("contentId", event.target.value)} placeholder="MongoDB content/news/report id" />
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Model
            <select className={input} value={form.contentModel} onChange={(event) => setField("contentModel", event.target.value)}>
              <option value="Content">Content</option>
              <option value="News">News</option>
              <option value="Report">Report</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Provider
            <select className={input} value={form.provider} onChange={(event) => setField("provider", event.target.value)}>
              <option value="facebook">Facebook</option>
              <option value="youtube">YouTube</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Format
            <select className={input} value={form.format} onChange={(event) => setField("format", event.target.value)}>
              <option value="text">Text</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="short">Short</option>
              <option value="reel">Reel</option>
            </select>
          </label>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="block text-sm font-bold text-slate-700">
            Schedule time
            <input className={input} type="datetime-local" value={form.scheduledFor} onChange={(event) => setField("scheduledFor", event.target.value)} />
          </label>
          <button type="button" disabled={loading} onClick={createDraft} className="inline-flex items-center justify-center gap-2 rounded bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            <Clapperboard size={16} /> Generate Draft
          </button>
          <button type="button" disabled={loading} onClick={scheduleDraft} className="inline-flex items-center justify-center gap-2 rounded border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 disabled:opacity-50">
            <CalendarClock size={16} /> Queue Dry Run
          </button>
        </div>
        {message && <p className="mt-3 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{message}</p>}
      </section>

      <Table
        title="Social Posts"
        rows={posts}
        columns={[
          { key: "provider", label: "Provider" },
          { key: "format", label: "Format" },
          { key: "status", label: "Status" },
          { key: "title", label: "Title" },
          { key: "scheduledFor", label: "Scheduled", render: (row) => row.scheduledFor ? new Date(row.scheduledFor).toLocaleString() : "-" },
          { key: "select", label: "Use", render: (row) => <button type="button" onClick={() => setSelectedPost(row._id)} className="rounded border border-slate-300 px-2 py-1 text-xs font-bold">Select</button> },
        ]}
      />

      <Table
        title="Publish Jobs"
        rows={jobs}
        columns={[
          { key: "provider", label: "Provider" },
          { key: "status", label: "Status" },
          { key: "dryRun", label: "Mode", render: (row) => row.dryRun ? "dry-run" : "live" },
          { key: "runAt", label: "Run At", render: (row) => row.runAt ? new Date(row.runAt).toLocaleString() : "-" },
          { key: "action", label: "Action", render: (row) => row.status === "queued" ? <button type="button" onClick={() => runJob(row._id)} className="inline-flex items-center gap-1 rounded bg-slate-950 px-2 py-1 text-xs font-bold text-white"><Play size={12} /> Run</button> : <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><CheckCircle2 size={12} /> {row.status}</span> },
        ]}
      />

      <section className={panel}>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Send size={15} /> Publishing Guardrails</h2>
        <p className="text-sm leading-6 text-slate-600">
          This foundation keeps generated posts in draft/scheduled state and runs provider calls in dry-run mode by default.
          Use disclosed AI presenters, review facts before publishing, and only enable live tokens after Meta and Google app review requirements are satisfied.
        </p>
      </section>
    </div>
  );
}
