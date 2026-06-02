import { useEffect, useMemo, useState } from "react";
import {
  Bot,
  CheckCircle2,
  DatabaseZap,
  FileSearch,
  Filter,
  Globe2,
  Plus,
  RefreshCw,
  Rss,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import axiosInstance from "../../../utils/axiosInstance";

const panel = "rounded-lg border border-slate-200 bg-white p-4 shadow-sm";
const input = "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-700";
const button = "inline-flex items-center justify-center gap-2 rounded px-3 py-2 text-sm font-bold disabled:opacity-50";

function StatusTile({ label, value, icon: Icon }) {
  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</p>
        {Icon && <Icon size={17} className="text-slate-500" />}
      </div>
      <p className="mt-2 text-2xl font-black text-slate-950">{value ?? 0}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const classes = {
    imported: "bg-sky-100 text-sky-800",
    duplicate: "bg-slate-200 text-slate-700",
    needs_fact_check: "bg-amber-100 text-amber-800",
    verified: "bg-emerald-100 text-emerald-800",
    rejected: "bg-rose-100 text-rose-800",
  };
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-black ${classes[status] || "bg-slate-100 text-slate-700"}`}>
      {String(status || "unknown").replaceAll("_", " ")}
    </span>
  );
}

function ProviderBadge({ provider }) {
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-bold ${provider?.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
      {provider?.id || "-"} {provider?.configured ? "ready" : "missing"}
    </span>
  );
}

export default function IngestionReviewDashboard() {
  const [status, setStatus] = useState(null);
  const [sources, setSources] = useState([]);
  const [stories, setStories] = useState([]);
  const [providers, setProviders] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("imported");
  const [sourceForm, setSourceForm] = useState({
    name: "",
    feedUrl: "",
    type: "rss",
    category: "news",
    language: "bn",
    country: "BD",
    trustLevel: "medium",
    defaultTags: "news,bangladesh",
  });
  const [packageForm, setPackageForm] = useState({
    presenter: "Nira AI",
    lang: "bn,en",
    text: "local-template",
    image: "local-prompt",
    voice: "placeholder",
  });

  const selectedPackage = selected?.generatedPackage?.manifest;
  const providerSummary = useMemo(() => {
    if (!providers) return [];
    return [providers.text, providers.image, providers.voice, providers.avatar, providers.assembly].filter(Boolean);
  }, [providers]);

  const load = async (nextFilter = filter) => {
    const [statusRes, sourcesRes, storiesRes, providersRes] = await Promise.all([
      axiosInstance.get("/api/ingestion/status"),
      axiosInstance.get("/api/ingestion/sources"),
      axiosInstance.get(`/api/ingestion/stories${nextFilter ? `?status=${nextFilter}` : ""}`),
      axiosInstance.get("/api/ai-studio/providers"),
    ]);
    setStatus(statusRes.data.data);
    setSources(sourcesRes.data.data || []);
    setStories(storiesRes.data.data || []);
    setProviders(providersRes.data.data);
  };

  useEffect(() => {
    load().catch((error) => setMessage(error.response?.data?.message || "Failed to load ingestion review data."));
  }, []);

  const setSourceField = (name, value) => setSourceForm((current) => ({ ...current, [name]: value }));
  const setPackageField = (name, value) => setPackageForm((current) => ({ ...current, [name]: value }));

  const runAction = async (action, successMessage) => {
    setLoading(true);
    setMessage("");
    try {
      const result = await action();
      setMessage(successMessage);
      await load();
      return result;
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Action failed.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const createSource = () => runAction(async () => {
    await axiosInstance.post("/api/ingestion/sources", {
      ...sourceForm,
      defaultTags: sourceForm.defaultTags.split(",").map((tag) => tag.trim()).filter(Boolean),
    });
  }, "Source created.");

  const runSource = (sourceId) => runAction(async () => {
    const res = await axiosInstance.post(`/api/ingestion/${sourceId}/run`, { limit: 20 });
    return res.data.data;
  }, "Source ingestion finished.");

  const runAllSources = () => runAction(async () => {
    await axiosInstance.post("/api/ingestion/run", { limit: 20, limitSources: 10 });
  }, "Active source ingestion finished.");

  const changeStatus = (story, nextStatus) => runAction(async () => {
    const res = await axiosInstance.patch(`/api/ingestion/stories/${story._id}/status`, {
      status: nextStatus,
      notes: nextStatus === "verified" ? "Verified from admin review queue." : "Updated from admin review queue.",
    });
    setSelected(res.data.data);
  }, `Story moved to ${nextStatus.replaceAll("_", " ")}.`);

  const generatePackage = (story) => runAction(async () => {
    const res = await axiosInstance.post(`/api/ingestion/stories/${story._id}/generate-package`, {
      presenter: packageForm.presenter,
      lang: packageForm.lang,
      providers: {
        text: packageForm.text,
        image: packageForm.image,
        voice: packageForm.voice,
      },
    });
    setSelected(res.data.data);
  }, "AI asset package generated for review.");

  const applyFilter = async (nextFilter) => {
    setFilter(nextFilter);
    await load(nextFilter);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-500">Phase 23</p>
          <h1 className="text-2xl font-black text-slate-950">Ingestion & AI Asset Review</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={loading} onClick={runAllSources} className={`${button} bg-slate-950 text-white`}>
            <DatabaseZap size={15} /> Run Active Sources
          </button>
          <button type="button" onClick={() => load()} className={`${button} border border-slate-300 text-slate-800`}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {message && <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{message}</p>}

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatusTile label="Sources" value={status?.sources} icon={Rss} />
        <StatusTile label="Active" value={status?.activeSources} icon={Globe2} />
        <StatusTile label="Stories" value={status?.stories} icon={FileSearch} />
        <StatusTile label="Needs Review" value={status?.needsReview} icon={ShieldCheck} />
        <StatusTile label="Verified" value={status?.verified} icon={CheckCircle2} />
        <StatusTile label="Duplicates" value={status?.duplicates} icon={Filter} />
      </div>

      <section className={panel}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Sparkles size={16} /> Provider Readiness</h2>
          <span className="text-xs font-bold text-slate-500">Live calls: {providers?.liveCallsEnabled ? "enabled" : "disabled"}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {providerSummary.map((provider) => <ProviderBadge key={`${provider.kind}-${provider.id}`} provider={provider} />)}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[420px_minmax(0,1fr)]">
        <section className={panel}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Plus size={16} /> Source Setup</h2>
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-700">
              Source name
              <input className={input} value={sourceForm.name} onChange={(event) => setSourceField("name", event.target.value)} placeholder="BBC Bangla RSS" />
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Feed URL
              <input className={input} value={sourceForm.feedUrl} onChange={(event) => setSourceField("feedUrl", event.target.value)} placeholder="https://example.com/rss.xml" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-bold text-slate-700">
                Type
                <select className={input} value={sourceForm.type} onChange={(event) => setSourceField("type", event.target.value)}>
                  <option value="rss">RSS</option>
                  <option value="atom">Atom</option>
                  <option value="json">JSON</option>
                  <option value="newsapi">NewsAPI</option>
                </select>
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Trust
                <select className={input} value={sourceForm.trustLevel} onChange={(event) => setSourceField("trustLevel", event.target.value)}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="unknown">Unknown</option>
                </select>
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Category
                <input className={input} value={sourceForm.category} onChange={(event) => setSourceField("category", event.target.value)} />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Language
                <input className={input} value={sourceForm.language} onChange={(event) => setSourceField("language", event.target.value)} />
              </label>
            </div>
            <label className="block text-sm font-bold text-slate-700">
              Tags
              <input className={input} value={sourceForm.defaultTags} onChange={(event) => setSourceField("defaultTags", event.target.value)} />
            </label>
            <button type="button" disabled={loading || !sourceForm.name || !sourceForm.feedUrl} onClick={createSource} className={`${button} w-full bg-slate-950 text-white`}>
              <Plus size={15} /> Add Source
            </button>
          </div>

          <div className="mt-5 space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-500">Configured Sources</h3>
            {sources.length ? sources.map((source) => (
              <div key={source._id} className="rounded border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-slate-900">{source.name}</p>
                    <p className="mt-1 break-all text-xs text-slate-500">{source.feedUrl}</p>
                  </div>
                  <span className="rounded-full bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700">{source.type}</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span>{source.category || "news"} / {source.language || "en"}</span>
                  <button type="button" disabled={loading} onClick={() => runSource(source._id)} className="rounded bg-slate-950 px-2 py-1 font-bold text-white disabled:opacity-50">Run</button>
                </div>
              </div>
            )) : <p className="text-sm text-slate-500">No sources configured.</p>}
          </div>
        </section>

        <section className={panel}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><FileSearch size={16} /> Story Review Queue</h2>
            <select className="rounded border border-slate-300 px-3 py-2 text-sm font-bold" value={filter} onChange={(event) => applyFilter(event.target.value)}>
              <option value="">All</option>
              <option value="imported">Imported</option>
              <option value="needs_fact_check">Needs fact check</option>
              <option value="verified">Verified</option>
              <option value="duplicate">Duplicate</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-2 py-2">Story</th>
                  <th className="px-2 py-2">Source</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Published</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stories.length ? stories.map((story) => (
                  <tr key={story._id} className="border-b border-slate-100 align-top last:border-0">
                    <td className="px-2 py-3">
                      <button type="button" onClick={() => setSelected(story)} className="text-left font-black text-slate-900 hover:underline">{story.title}</button>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{story.summary || story.sourceUrl}</p>
                    </td>
                    <td className="px-2 py-3 text-slate-600">{story.sourceName || story.source?.name || "-"}</td>
                    <td className="px-2 py-3"><StatusBadge status={story.ingestionStatus} /></td>
                    <td className="px-2 py-3 text-slate-600">{story.publishedAt ? new Date(story.publishedAt).toLocaleDateString() : "-"}</td>
                    <td className="px-2 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={loading} onClick={() => changeStatus(story, "needs_fact_check")} className="rounded border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 disabled:opacity-50">Fact check</button>
                        <button type="button" disabled={loading} onClick={() => changeStatus(story, "verified")} className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 size={12} /> Verify</button>
                        <button type="button" disabled={loading} onClick={() => changeStatus(story, "rejected")} className="inline-flex items-center gap-1 rounded bg-rose-700 px-2 py-1 text-xs font-bold text-white disabled:opacity-50"><XCircle size={12} /> Reject</button>
                        <button type="button" disabled={loading} onClick={() => generatePackage(story)} className="inline-flex items-center gap-1 rounded bg-slate-950 px-2 py-1 text-xs font-bold text-white disabled:opacity-50"><Bot size={12} /> AI package</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td className="px-2 py-4 text-slate-500" colSpan={5}>No stories in this queue.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className={panel}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Bot size={16} /> AI Package Controls</h2>
          <div className="grid gap-4 md:grid-cols-5">
            <label className="block text-sm font-bold text-slate-700">
              Presenter
              <input className={input} value={packageForm.presenter} onChange={(event) => setPackageField("presenter", event.target.value)} />
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Language
              <input className={input} value={packageForm.lang} onChange={(event) => setPackageField("lang", event.target.value)} />
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Text
              <select className={input} value={packageForm.text} onChange={(event) => setPackageField("text", event.target.value)}>
                <option value="local-template">Local template</option>
                <option value="groq-llama3">Groq Llama 3</option>
                <option value="gemini-flash">Gemini Flash</option>
              </select>
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Image
              <select className={input} value={packageForm.image} onChange={(event) => setPackageField("image", event.target.value)}>
                <option value="local-prompt">Local prompt</option>
                <option value="sdxl-huggingface">SDXL Hugging Face</option>
              </select>
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Voice
              <select className={input} value={packageForm.voice} onChange={(event) => setPackageField("voice", event.target.value)}>
                <option value="placeholder">Placeholder</option>
                <option value="file">File</option>
                <option value="edge-tts">edge-tts</option>
                <option value="piper">Piper</option>
                <option value="elevenlabs">ElevenLabs</option>
              </select>
            </label>
          </div>
        </section>

        <aside className={panel}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><ShieldCheck size={16} /> Selected Story</h2>
          {selected ? (
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-black text-slate-950">{selected.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{selected.summary || "No summary imported."}</p>
              </div>
              <a className="block break-all text-sm font-bold text-slate-700 underline" href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.sourceUrl}</a>
              <StatusBadge status={selected.ingestionStatus} />
              {selectedPackage ? (
                <div className="space-y-3">
                  <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{selectedPackage.disclosure}</div>
                  <div>
                    <p className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">Script</p>
                    <p className="max-h-48 overflow-auto whitespace-pre-line rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{selectedPackage.assets?.script}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">Thumbnail Prompt</p>
                    <p className="rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{selectedPackage.assets?.visualPrompts?.thumbnail}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Generate an AI package to preview script, captions, prompts, and disclosure.</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a story from the review queue.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
