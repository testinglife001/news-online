import { useEffect, useMemo, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import storeContext from "../../../context/storeContext";
import ViewModeToggle from "../../../components/admin/ViewModeToggle";
import { TableSkeleton } from "../../../components/ui/Skeleton";

const VIEW_KEY = "admin_subcategories_view";
const normalizeMode = (value) => (["table", "grid", "list"].includes(value) ? value : "table");

export default function SubList() {
  const { token } = useContext(storeContext);
  const nav = useNavigate();
  const [subs, setSubs] = useState([]);
  const [mode, setMode] = useState(normalizeMode(localStorage.getItem(VIEW_KEY)));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState({ key: "name", dir: "asc" });

  const sortedSubs = useMemo(() => {
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...subs].sort((a, b) => {
      const aValue = sort.key === "category" ? a.category?.name : a?.[sort.key];
      const bValue = sort.key === "category" ? b.category?.name : b?.[sort.key];
      return String(aValue || "").localeCompare(String(bValue || "")) * sign;
    });
  }, [subs, sort]);

  const toggleSort = (key) => {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }));
  };

  const load = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/subcategories/all");
      setSubs(res.data);
      setError("");
    } catch (err) {
      console.error("Failed to load subcategories:", err);
      setError("Failed to load subcategories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, mode);
  }, [mode]);

  useEffect(() => {
    load();
  }, []);

  const del = async (id) => {
    if (!token) return setError("Login required for delete action.");
    if (!window.confirm("Delete this subcategory?")) return;

    try {
      await axiosInstance.delete(`/subcategories/${id}`);
      load();
    } catch (err) {
      console.error("Failed to delete subcategory:", err);
      setError("Failed to delete subcategory.");
    }
  };

  const actions = (id) => (
    <div className="flex items-center gap-2">
      <button
        onClick={() => nav(`/admin/subcategories/edit/${id}`)}
        className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
      >
        Edit
      </button>
      <button
        onClick={() => del(id)}
        className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
      >
        Delete
      </button>
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Subcategories</h2>
          <p className="text-sm text-slate-500">Manage child categories and parent relations.</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewModeToggle mode={mode} setMode={setMode} />
          <Link
            to="/admin/subcategories/create"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + New Subcategory
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? <TableSkeleton /> : mode === "table" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("name")} className="font-semibold">
                    Subcategory
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("category")} className="font-semibold">
                    Parent Category
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("slug")} className="font-semibold">
                    Slug
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedSubs.map((s) => (
                <tr key={s._id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{s.name}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{s.category?.name || "-"}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{s.slug || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">{actions(s._id)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {mode === "list" ? (
        <div className="space-y-3">
          {sortedSubs.map((s) => (
            <div
              key={s._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold text-slate-800">{s.name}</p>
                <p className="text-xs text-slate-500">
                  Parent: {s.category?.name || "-"} | {s.slug || "-"}
                </p>
              </div>
              {actions(s._id)}
            </div>
          ))}
        </div>
      ) : null}

      {mode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedSubs.map((s) => (
            <div key={s._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow">
              <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                Subcategory
              </span>
              <p className="mt-1 text-lg font-semibold text-slate-800">{s.name}</p>
              <p className="mt-1 text-sm text-slate-600">Parent: {s.category?.name || "-"}</p>
              <p className="mt-1 text-xs text-slate-500">{s.slug || "-"}</p>
              <div className="mt-4">{actions(s._id)}</div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
