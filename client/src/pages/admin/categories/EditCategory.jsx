import { useState, useEffect, useContext, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save, Undo2 } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import BanglaField from "../../../components/editor/BanglaField";

export default function EditCategory() {
  const { id } = useParams();
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [initialName, setInitialName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dirty = useMemo(() => name.trim() !== initialName.trim(), [name, initialName]);

  useEffect(() => {
    axiosInstance
      .get(`/categories/${id}`)
      .then((res) => {
        const nextName = res.data?.name || "";
        setName(nextName);
        setInitialName(nextName);
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load category.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!name.trim()) return setError("Category name is required.");

    try {
      setSaving(true);
      setError("");
      await axiosInstance.put(`/categories/${id}`, { name: name.trim() });
      navigate("/admin/categories");
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to update category.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl pb-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Edit Category</h2>
            <p className="text-sm text-slate-500">Update category name and slug source.</p>
          </div>
          <Link
            to="/admin/categories"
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
          <p className="text-sm text-slate-500">Loading category...</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Category Name
              <BanglaField
                as="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
              />
            </label>
          </form>
        )}
      </div>

      {dirty && !loading && (
        <div className="sticky bottom-4 mt-4 rounded-xl border border-slate-300 bg-white p-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">You have unsaved changes.</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setName(initialName)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Undo2 size={14} />
                Reset
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={(e) => submit(e)}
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
