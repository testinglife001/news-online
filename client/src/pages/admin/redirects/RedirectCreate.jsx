import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";

export default function RedirectCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ from: "", to: "", statusCode: "301", description: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      await axiosInstance.post("/redirects", { ...form, statusCode: parseInt(form.statusCode) });
      navigate("/admin/redirects");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create redirect.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate("/admin/redirects")} className="rounded-lg border border-slate-300 p-2 text-slate-600 transition hover:bg-slate-50">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add Redirect</h1>
          <p className="text-sm text-slate-500 mt-1">Create a 301/302 URL redirect</p>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <form onSubmit={save} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">From (old path)</label>
          <input type="text" required value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })}
            placeholder="/old-article-slug"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-700 focus:border-slate-500 focus:outline-none" />
          <p className="mt-1 text-xs text-slate-400">The path you want to redirect from (e.g., /old-page)</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">To (new path or URL)</label>
          <input type="text" required value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })}
            placeholder="/new-article-slug or https://example.com/page"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-700 focus:border-slate-500 focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">Redirect Type</label>
          <select value={form.statusCode} onChange={(e) => setForm({ ...form, statusCode: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none">
            <option value="301">301 — Permanent Redirect</option>
            <option value="302">302 — Temporary Redirect</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">Description <span className="font-normal text-slate-400">(optional)</span></label>
          <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Why this redirect exists"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none" />
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50">
            <Plus size={15} /> {saving ? "Creating..." : "Create Redirect"}
          </button>
          <button type="button" onClick={() => navigate("/admin/redirects")}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Cancel</button>
        </div>
      </form>
    </div>
  );
}
