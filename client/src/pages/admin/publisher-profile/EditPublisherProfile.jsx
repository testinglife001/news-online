import { useState, useEffect, useContext, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save, Undo2 } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";

export default function EditPublisherProfile() {
  const { id } = useParams();
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [initialForm, setInitialForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dirty = useMemo(() => {
    if (!form || !initialForm) return false;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [form, initialForm]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axiosInstance.get(`/publisher-profiles/${id}`);
        const item = res.data.data || res.data;
        const vals = {
          name: item.name || "",
          slug: item.slug || "",
          organization: item.organization || "",
          websiteUrl: item.websiteUrl || "",
          logoUrl: item.logoUrl || "",
          copyrightOwner: item.copyrightOwner || "",
          copyrightUrl: item.copyrightUrl || "",
          licenseName: item.licenseName || "",
          licenseUrl: item.licenseUrl || "",
          description: item.description || "",
          email: item.email || "",
          isActive: item.isActive !== false,
        };
        setForm(vals);
        setInitialForm({ ...vals });
      } catch (err) {
        setError("Failed to load publisher profile.");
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
      await axiosInstance.put(`/publisher-profiles/${id}`, form);
      navigate("/admin/publisher-profiles");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500 p-6">Loading publisher profile...</div>;
  if (!form) return <div className="text-sm text-rose-500 p-6">Publisher profile not found.</div>;

  const Field = ({ name, label, type = "text", required, placeholder }) => (
    <label className="block text-sm font-semibold text-slate-700">
      {label} {required && <span className="text-rose-500">*</span>}
      {type === "textarea" ? (
        <textarea name={name} value={form[name]} onChange={handleChange} rows={2}
          className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" />
      ) : (
        <input name={name} type={type} value={form[name]} onChange={handleChange} required={required}
          className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none" placeholder={placeholder} />
      )}
    </label>
  );

  return (
    <section className="mx-auto max-w-2xl pb-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Edit Publisher Profile</h2>
            <p className="text-sm text-slate-500">{form.name}</p>
          </div>
          <Link to="/admin/publisher-profiles" className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Back to list</Link>
        </div>

        {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field name="name" label="Name" required />
            <Field name="email" label="Email" type="email" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field name="organization" label="Organization" />
            <Field name="websiteUrl" label="Website URL" placeholder="https://..." />
          </div>
          <Field name="logoUrl" label="Logo URL" placeholder="https://..." />
          <div className="grid grid-cols-2 gap-4">
            <Field name="copyrightOwner" label="Copyright Owner" />
            <Field name="copyrightUrl" label="Copyright URL" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field name="licenseName" label="License Name" placeholder="All Rights Reserved" />
            <Field name="licenseUrl" label="License URL" />
          </div>
          <Field name="description" label="Description" type="textarea" />
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500" />
            Active profile
          </label>
        </div>
      </div>

      {dirty && (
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
