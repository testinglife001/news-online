import { useState, useEffect, useContext, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save, Undo2 } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import BanglaField from "../../../components/editor/BanglaField";

export default function EditSub() {
  const { id } = useParams();
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", category: "" });
  const [initialForm, setInitialForm] = useState({ name: "", category: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dirty = useMemo(
    () => form.name.trim() !== initialForm.name.trim() || form.category !== initialForm.category,
    [form, initialForm]
  );

  useEffect(() => {
    Promise.all([axiosInstance.get("/categories/all"), axiosInstance.get(`/subcategories/${id}`)])
      .then(([categoriesRes, subRes]) => {
        const nextForm = {
          name: subRes.data?.name || "",
          category: subRes.data?.category?._id || subRes.data?.category || "",
        };
        setCategories(categoriesRes.data || []);
        setForm(nextForm);
        setInitialForm(nextForm);
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load subcategory data.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const submit = async () => {
    if (!token) return setError("Login required.");
    if (!form.name.trim()) return setError("Subcategory name is required.");
    if (!form.category) return setError("Parent category is required.");

    try {
      setSaving(true);
      setError("");
      await axiosInstance.put(`/subcategories/${id}`, {
        name: form.name.trim(),
        category: form.category,
      });
      navigate("/admin/subcategories");
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to update subcategory.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl pb-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Edit Subcategory</h2>
            <p className="text-sm text-slate-500">Update parent linkage and naming.</p>
          </div>
          <Link
            to="/admin/subcategories"
            className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to list
          </Link>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading subcategory...</p>
        ) : (
          <div className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Subcategory Name
              <BanglaField
                as="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Parent Category
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      {dirty && !loading && (
        <div className="sticky bottom-4 mt-4 rounded-xl border border-slate-300 bg-white p-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">You have unsaved changes.</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm(initialForm)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Undo2 size={14} />
                Reset
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={submit}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save size={14} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
