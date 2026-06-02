import { useState, useEffect, useContext, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save, Undo2 } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";

export default function EditBreakingNews() {
  const { id } = useParams();
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", slug: "", isLive: false, priority: 0, expiresAt: "" });
  const [initialForm, setInitialForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dirty = useMemo(() => {
    if (!initialForm) return false;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [form, initialForm]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axiosInstance.get("/breaking");
        const item = res.data.find((b) => b._id === id);
        if (!item) { setError("Not found"); setLoading(false); return; }
        const vals = {
          title: item.title || "",
          slug: item.slug || "",
          isLive: !!item.isLive,
          priority: item.priority ?? 0,
          expiresAt: item.expiresAt ? item.expiresAt.split("T")[0] : "",
        };
        setForm(vals);
        setInitialForm({ ...vals });
      } catch (err) {
        setError("Failed to load.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const submit = async () => {
    if (!token) return setError("Login required.");
    try {
      setSaving(true);
      setError("");
      const payload = { ...form };
      if (!payload.expiresAt) delete payload.expiresAt;
      if (!payload.slug) delete payload.slug;
      await axiosInstance.put(`/breaking/${id}`, payload);
      navigate("/admin/breaking-news");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500 p-6">Loading...</div>;

  return (
    <section className="mx-auto max-w-2xl pb-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Edit Breaking News</h2>
            <p className="text-sm text-slate-500">Update breaking news alert details.</p>
          </div>
          <Link to="/admin/breaking-news" className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Back to list</Link>
        </div>

        {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <div className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Title <span className="text-rose-500">*</span>
            <input name="title" value={form.title} onChange={handleChange} required
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Slug
            <input name="slug" value={form.slug} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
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
            Published live
          </label>
        </div>
      </div>

      {dirty && !loading && (
        <div className="sticky bottom-4 mt-4 rounded-xl border border-slate-300 bg-white p-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">You have unsaved changes.</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setForm({ ...initialForm })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <Undo2 size={14} /> Reset
              </button>
              <button type="button" disabled={saving} onClick={submit}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                <Save size={14} /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
