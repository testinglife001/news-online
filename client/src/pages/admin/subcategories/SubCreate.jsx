import { useState, useEffect, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import BanglaField from "../../../components/editor/BanglaField";

export default function SubCreate() {
  const { token } = useContext(storeContext);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", category: "" });
  const [parentName, setParentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [creatingParent, setCreatingParent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = async () => {
    const res = await axiosInstance.get("/categories/all");
    setCategories(res.data || []);
  };

  useEffect(() => {
    fetchCategories().catch((err) => {
      console.error(err);
      setError("Failed to load parent categories.");
    });
  }, []);

  const createParentCategory = async () => {
    if (!token) return setError("Login required.");
    if (!parentName.trim()) return setError("Parent category name is required.");

    try {
      setCreatingParent(true);
      setError("");
      const res = await axiosInstance.post("/categories", { name: parentName.trim() });
      setParentName("");
      await fetchCategories();
      if (res?.data?._id) {
        setForm((prev) => ({ ...prev, category: res.data._id }));
      }
      setSuccess("Parent category created and selected.");
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to create parent category.");
    } finally {
      setCreatingParent(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError("Login required.");
    if (!form.name.trim()) return setError("Subcategory name is required.");
    if (!form.category) return setError("Select a parent category.");

    setError("");
    setLoading(true);
    try {
      await axiosInstance.post("/subcategories", {
        name: form.name.trim(),
        category: form.category,
      });
      setSuccess("Subcategory created successfully.");
      navigate("/admin/subcategories");
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to create subcategory.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Create Subcategory</h2>
            <p className="text-sm text-slate-500">
              Add a child category and connect it to a parent category.
            </p>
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
        {success && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Quick Parent Category Add
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <BanglaField
              as="input"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              placeholder="Create and select parent category"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
            <button
              type="button"
              onClick={createParentCategory}
              disabled={creatingParent}
              className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              {creatingParent ? "Adding..." : "Add Parent"}
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Subcategory Name
            <BanglaField
              as="input"
              placeholder="e.g. South Asia"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Parent Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create Subcategory"}
          </button>
        </form>
      </div>
    </section>
  );
}

