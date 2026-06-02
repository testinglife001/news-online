import { useState, useContext, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, FolderPlus, Layers } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import BanglaField from "../../../components/editor/BanglaField";

export default function CategoryCreate() {
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    axiosInstance
      .get("/categories/all")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const isSubCategory = Boolean(parentCategory);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!name.trim()) return setError("Category name is required.");

    try {
      setSaving(true);
      setError("");

      if (isSubCategory) {
        await axiosInstance.post("/subcategories", {
          name: name.trim(),
          category: parentCategory,
        });
        navigate("/admin/subcategories");
      } else {
        await axiosInstance.post("/categories", { name: name.trim() });
        navigate("/admin/categories");
      }
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to create entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Create Category/Subcategory</h2>
            <p className="text-sm text-slate-500">
              Select a parent to create a subcategory, or leave it empty for top-level category.
            </p>
          </div>
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            Back
          </Link>
        </div>

        <div className="mb-6 grid gap-2 sm:grid-cols-2">
          <div
            className={[
              "rounded-xl border p-3 text-sm",
              step === 1 ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white",
            ].join(" ")}
          >
            <p className="font-semibold text-slate-900">Step 1</p>
            <p className="text-slate-600">Define hierarchy</p>
          </div>
          <div
            className={[
              "rounded-xl border p-3 text-sm",
              step === 2 ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white",
            ].join(" ")}
          >
            <p className="font-semibold text-slate-900">Step 2</p>
            <p className="text-slate-600">Review and create</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {step === 1 && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="block text-sm font-semibold text-slate-700">
                Name
                <BanglaField
                  as="input"
                  placeholder="e.g. Politics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Parent Category (optional)
                <select
                  value={parentCategory}
                  onChange={(e) => setParentCategory(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-800 outline-none ring-offset-1 transition-all focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <option value="">No parent (Top-level category)</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-700">Preview</p>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                {isSubCategory ? <Layers size={16} className="text-blue-600" /> : <FolderPlus size={16} className="text-emerald-600" />}
                <span className="text-sm font-medium text-slate-800">
                  {name || "Untitled"} {isSubCategory ? "(Subcategory)" : "(Top-level Category)"}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Parent: {isSubCategory ? categories.find((c) => c._id === parentCategory)?.name || "-" : "None"}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft size={14} />
              Back
            </button>

            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Next
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Check size={14} />
                {saving ? "Creating..." : "Create"}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
