import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";

export default function BreakingNewsCreate() {
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", slug: "", isLive: false, priority: 0, expiresAt: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!form.title.trim()) return setError("Enter a title.");

    try {
      setSaving(true);
      setError("");
      const payload = { ...form };
      if (!payload.slug) payload.slug = form.title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      if (!payload.expiresAt) delete payload.expiresAt;
      await axiosInstance.post("/breaking", payload);
      navigate("/admin/breaking-news");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Create Breaking News</h2>
            <p className="text-sm text-slate-500">Add an urgent breaking news alert.</p>
          </div>
          <Link to="/admin/breaking-news" className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft size={14} /> Back
          </Link>
        </div>

        {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Title <span className="text-rose-500">*</span>
            <input name="title" value={form.title} onChange={handleChange} required
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-800 focus:border-slate-500 focus:outline-none"
              placeholder="Earthquake reported in region" />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Slug
            <input name="slug" value={form.slug} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-800 focus:border-slate-500 focus:outline-none"
              placeholder="Auto-generated if empty" />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              Priority
              <input name="priority" type="number" value={form.priority} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Expires At
              <input name="expiresAt" type="date" value={form.expiresAt} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input name="isLive" type="checkbox" checked={form.isLive} onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500" />
            Publish live immediately
          </label>

          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            <Check size={14} /> {saving ? "Creating..." : "Create Breaking News"}
          </button>
        </form>
      </div>
    </section>
  );
}
