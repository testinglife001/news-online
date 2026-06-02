import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";

export default function PublisherProfileCreate() {
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", slug: "", organization: "", websiteUrl: "", logoUrl: "",
    copyrightOwner: "", copyrightUrl: "", licenseName: "", licenseUrl: "",
    description: "", email: "", isActive: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!form.name.trim()) return setError("Enter a publisher name.");

    try {
      setSaving(true);
      setError("");
      await axiosInstance.post("/publisher-profiles", form);
      navigate("/admin/publisher-profiles");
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
            <h2 className="text-2xl font-bold text-slate-900">Create Publisher Profile</h2>
            <p className="text-sm text-slate-500">Add attribution metadata for content publishing.</p>
          </div>
          <Link to="/admin/publisher-profiles" className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <ArrowLeft size={14} /> Back
          </Link>
        </div>

        {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              Name <span className="text-rose-500">*</span>
              <input name="name" value={form.name} onChange={handleChange} required
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              Organization
              <input name="organization" value={form.organization} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Website URL
              <input name="websiteUrl" value={form.websiteUrl} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" placeholder="https://..." />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Logo URL
            <input name="logoUrl" value={form.logoUrl} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" placeholder="https://..." />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              Copyright Owner
              <input name="copyrightOwner" value={form.copyrightOwner} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Copyright URL
              <input name="copyrightUrl" value={form.copyrightUrl} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              License Name
              <input name="licenseName" value={form.licenseName} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" placeholder="All Rights Reserved" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              License URL
              <input name="licenseUrl" value={form.licenseUrl} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Description
            <textarea name="description" value={form.description} onChange={handleChange} rows={2}
              className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500" />
            Active profile
          </label>

          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            <Check size={14} /> {saving ? "Creating..." : "Create Profile"}
          </button>
        </form>
      </div>
    </section>
  );
}
