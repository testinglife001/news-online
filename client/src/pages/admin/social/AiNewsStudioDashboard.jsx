import { useEffect, useState } from "react";
import { Bot, Clapperboard, Mic2, RefreshCw, Send, Share2, UserRoundPlus, Video } from "lucide-react";
import axiosInstance from "../../../utils/axiosInstance";

const panel = "rounded-lg border border-slate-200 bg-white p-4 shadow-sm";
const input = "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-700";

function StatusTile({ label, value }) {
  return (
    <div className={panel}>
      <p className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-black text-slate-950">{value ?? 0}</p>
    </div>
  );
}

function SceneList({ scenes = [] }) {
  return (
    <div className="space-y-3">
      {scenes.map((scene) => (
        <div key={scene.order} className="rounded border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900">{scene.order}. {scene.title}</h3>
            <span className="text-xs font-bold text-slate-500">{scene.durationSeconds}s</span>
          </div>
          <p className="mt-2 text-sm text-slate-700">{scene.narration}</p>
          <p className="mt-2 text-xs text-slate-500">{scene.visualPrompt}</p>
        </div>
      ))}
    </div>
  );
}

export default function AiNewsStudioDashboard() {
  const [status, setStatus] = useState(null);
  const [presenters, setPresenters] = useState([]);
  const [projects, setProjects] = useState([]);
  const [renderJobs, setRenderJobs] = useState([]);
  const [providers, setProviders] = useState(null);
  const [form, setForm] = useState({
    contentId: "",
    contentModel: "Content",
    presenterId: "",
    format: "short",
    presenterMode: "news-presenter",
    renderEngine: "ffmpeg",
  });
  const [presenterForm, setPresenterForm] = useState({
    name: "AI News Presenter",
    persona: "calm faceless newsroom presenter",
    visualStyle: "modern newsroom, clean lower thirds, factual tone",
    presenterType: "news-presenter",
  });
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const [statusRes, presentersRes, projectsRes, providersRes] = await Promise.all([
      axiosInstance.get("/api/ai-studio/status"),
      axiosInstance.get("/api/ai-studio/presenters"),
      axiosInstance.get("/api/ai-studio/projects"),
      axiosInstance.get("/api/ai-studio/providers"),
    ]);
    const jobsRes = await axiosInstance.get("/api/ai-render/jobs");
    setStatus(statusRes.data.data);
    setPresenters(presentersRes.data.data || []);
    setProjects(projectsRes.data.data || []);
    setProviders(providersRes.data.data || null);
    setRenderJobs(jobsRes.data.data || []);
    if (!form.presenterId && presentersRes.data.data?.[0]?._id) {
      setForm((current) => ({ ...current, presenterId: presentersRes.data.data[0]._id }));
    }
  };

  useEffect(() => {
    load().catch((error) => setMessage(error.response?.data?.message || "Failed to load AI news studio."));
  }, []);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const setPresenterField = (name, value) => setPresenterForm((current) => ({ ...current, [name]: value }));

  const seedPresenter = async () => {
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post("/api/ai-studio/presenters/default");
      setMessage("Default AI presenter is ready.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to seed presenter.");
    } finally {
      setLoading(false);
    }
  };

  const seedInfluencerPresenter = async () => {
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post("/api/ai-studio/presenters/influencer-default");
      setMessage("Default AI influencer news presenter is ready.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to seed AI influencer presenter.");
    } finally {
      setLoading(false);
    }
  };

  const createPresenter = async () => {
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post("/api/ai-studio/presenters", presenterForm);
      setMessage("Presenter profile created.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to create presenter.");
    } finally {
      setLoading(false);
    }
  };

  const generateProject = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await axiosInstance.post("/api/ai-studio/projects/generate", form);
      setSelected(res.data.data);
      setMessage("AI news studio package generated.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to generate project.");
    } finally {
      setLoading(false);
    }
  };

  const queueRender = async (projectId) => {
    setLoading(true);
    setMessage("");
    try {
      const res = await axiosInstance.post(`/api/ai-studio/projects/${projectId}/queue-render`, { engine: form.renderEngine });
      setSelected(res.data.data?.project || res.data.data);
      setMessage("Render plan queued for worker processing.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to queue render.");
    } finally {
      setLoading(false);
    }
  };

  const runRenderJob = async (jobId) => {
    setLoading(true);
    setMessage("");
    try {
      await axiosInstance.post(`/api/ai-render/jobs/${jobId}/run`);
      setMessage("Local render artifacts generated.");
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to run render job.");
    } finally {
      setLoading(false);
    }
  };

  const createSocialVideoDrafts = async (jobId) => {
    setLoading(true);
    setMessage("");
    try {
      const res = await axiosInstance.post(`/api/social/render-jobs/${jobId}/video-drafts`, {
        platforms: ["facebook", "youtube"],
        createPublishJobs: true,
        dryRun: true,
      });
      const posts = res.data.data?.posts?.length || 0;
      const jobs = res.data.data?.jobs?.length || 0;
      setMessage(`Created ${posts} social video drafts and ${jobs} dry-run publish jobs.`);
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to create social video drafts.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-500">Phase 11</p>
          <h1 className="text-2xl font-black text-slate-950">AI News Studio</h1>
        </div>
        <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded bg-slate-950 px-3 py-2 text-sm font-bold text-white">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatusTile label="Presenters" value={status?.totals?.presenters} />
        <StatusTile label="Projects" value={status?.totals?.projects} />
        <StatusTile label="Generated" value={status?.totals?.generated} />
        <StatusTile label="Queued" value={status?.totals?.queued} />
      </div>

      <section className={panel}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Free / No-card Provider Catalog</h2>
          <span className="text-xs font-bold text-slate-500">Live calls: {providers?.liveCallsEnabled ? "enabled" : "disabled"}</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(providers?.catalog || {}).flatMap(([kind, entries]) =>
            entries.slice(0, 4).map((provider) => (
              <div key={`${kind}-${provider.id}`} className="rounded border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-black uppercase text-slate-500">{kind}</p>
                    <p className="text-sm font-black text-slate-900">{provider.name}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-black ${provider.readiness?.configured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {provider.readiness?.configured ? "ready" : "setup"}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{provider.notes || provider.mode}</p>
                <p className="mt-2 text-[11px] font-bold text-slate-500">
                  {provider.creditCardUsuallyRequired ? "May require card" : "No card target"} · {provider.mode || "api"}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className={panel}>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Bot size={16} /> Presenter Profile</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-sm font-bold text-slate-700">
            Name
            <input className={input} value={presenterForm.name} onChange={(event) => setPresenterField("name", event.target.value)} />
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Persona
            <input className={input} value={presenterForm.persona} onChange={(event) => setPresenterField("persona", event.target.value)} />
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Visual Style
            <input className={input} value={presenterForm.visualStyle} onChange={(event) => setPresenterField("visualStyle", event.target.value)} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={loading} onClick={seedPresenter} className="inline-flex items-center gap-2 rounded border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 disabled:opacity-50">
            <UserRoundPlus size={16} /> Seed Default
          </button>
          <button type="button" disabled={loading} onClick={seedInfluencerPresenter} className="inline-flex items-center gap-2 rounded border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 disabled:opacity-50">
            <UserRoundPlus size={16} /> Seed Influencer
          </button>
          <button type="button" disabled={loading} onClick={createPresenter} className="inline-flex items-center gap-2 rounded bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            <Bot size={16} /> Create Presenter
          </button>
        </div>
      </section>

      <section className={panel}>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Clapperboard size={16} /> Generate News Package</h2>
        <div className="grid gap-4 md:grid-cols-4">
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
            Format
            <select className={input} value={form.format} onChange={(event) => setField("format", event.target.value)}>
              <option value="short">Short</option>
              <option value="reel">Reel</option>
              <option value="youtube">YouTube</option>
              <option value="image-post">Image Post</option>
              <option value="voiceover">Voiceover</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Presenter Mode
            <select className={input} value={form.presenterMode} onChange={(event) => setField("presenterMode", event.target.value)}>
              <option value="news-presenter">AI News Presenter</option>
              <option value="ai-influencer">AI Influencer</option>
              <option value="faceless">Faceless Cards</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700">
            Render Engine
            <select className={input} value={form.renderEngine} onChange={(event) => setField("renderEngine", event.target.value)}>
              <option value="ffmpeg">FFmpeg MP4</option>
              <option value="local-artifact">Local Artifacts</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700 md:col-span-2">
            Presenter
            <select className={input} value={form.presenterId} onChange={(event) => setField("presenterId", event.target.value)}>
              <option value="">Default presenter</option>
              {presenters.map((presenter) => <option key={presenter._id} value={presenter._id}>{presenter.name}</option>)}
            </select>
          </label>
        </div>
        <button type="button" disabled={loading} onClick={generateProject} className="mt-4 inline-flex items-center gap-2 rounded bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          <Send size={16} /> Generate Package
        </button>
        {message && <p className="mt-3 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{message}</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className={panel}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Video size={16} /> Projects</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-2 py-2">Title</th>
                  <th className="px-2 py-2">Format</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Presenter</th>
                  <th className="px-2 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {projects.length ? projects.map((project) => (
                  <tr key={project._id} className="border-b border-slate-100 last:border-0">
                    <td className="px-2 py-2 font-semibold text-slate-800">{project.title}</td>
                    <td className="px-2 py-2 text-slate-600">{project.format}</td>
                    <td className="px-2 py-2 text-slate-600">{project.status}</td>
                    <td className="px-2 py-2 text-slate-600">{project.presenter?.name || "-"}</td>
                    <td className="px-2 py-2">
                      <button type="button" onClick={() => setSelected(project)} className="rounded border border-slate-300 px-2 py-1 text-xs font-bold">Open</button>
                    </td>
                  </tr>
                )) : (
                  <tr><td className="px-2 py-4 text-slate-500" colSpan={5}>No generated projects yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className={panel}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Mic2 size={16} /> Package Preview</h2>
          {selected ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-black text-slate-950">{selected.headline || selected.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{selected.hook}</p>
              </div>
              <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{selected.disclosure}</div>
              <div>
                <p className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">Voiceover</p>
                <p className="whitespace-pre-line rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{selected.voiceoverScript}</p>
              </div>
              <SceneList scenes={selected.scenes || []} />
              <button type="button" disabled={loading} onClick={() => queueRender(selected._id)} className="inline-flex items-center gap-2 rounded bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                <Video size={16} /> Queue Render Plan
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Open or generate a package to preview the script, scenes, prompts, and render plan.</p>
          )}
        </aside>
      </div>

      <section className={panel}>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><Video size={16} /> Render Jobs</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-2 py-2">Project</th>
                <th className="px-2 py-2">Engine</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Outputs</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {renderJobs.length ? renderJobs.map((job) => (
                <tr key={job._id} className="border-b border-slate-100 last:border-0">
                  <td className="px-2 py-2 font-semibold text-slate-800">{job.project?.title || job.project || "-"}</td>
                  <td className="px-2 py-2 text-slate-600">{job.engine}</td>
                  <td className="px-2 py-2 text-slate-600">{job.status}</td>
                  <td className="px-2 py-2 text-slate-600">
                    {(job.outputs || []).length ? (
                      <div className="flex flex-wrap gap-2">
                        {job.outputs.map((output) => (
                          <a key={`${job._id}-${output.kind}`} href={output.url} target="_blank" rel="noreferrer" className="rounded border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700">
                            {output.kind}
                          </a>
                        ))}
                      </div>
                    ) : "-"}
                  </td>
                  <td className="px-2 py-2">
                    {job.status === "queued" ? (
                      <button type="button" disabled={loading} onClick={() => runRenderJob(job._id)} className="rounded bg-slate-950 px-2 py-1 text-xs font-bold text-white disabled:opacity-50">Run</button>
                    ) : job.status === "succeeded" ? (
                      <button type="button" disabled={loading} onClick={() => createSocialVideoDrafts(job._id)} className="inline-flex items-center gap-1 rounded bg-slate-950 px-2 py-1 text-xs font-bold text-white disabled:opacity-50">
                        <Share2 size={13} /> Social Drafts
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-500">{job.status}</span>
                    )}
                  </td>
                </tr>
              )) : (
                <tr><td className="px-2 py-4 text-slate-500" colSpan={5}>No render jobs yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
