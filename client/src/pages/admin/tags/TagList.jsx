import { useEffect, useMemo, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import ViewModeToggle from "../../../components/admin/ViewModeToggle";
import { TableSkeleton } from "../../../components/ui/Skeleton";

const VIEW_KEY = "admin_tags_view";
const normalizeMode = (value) => (["table", "grid", "list"].includes(value) ? value : "table");

export default function TagList() {
  const { token } = useContext(storeContext);
  const nav = useNavigate();
  const [tags, setTags] = useState([]);
  const [mode, setMode] = useState(normalizeMode(localStorage.getItem(VIEW_KEY)));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState({ key: "name", dir: "asc" });

  const sortedTags = useMemo(() => {
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...tags].sort((a, b) =>
      String(a?.[sort.key] || "").localeCompare(String(b?.[sort.key] || "")) * sign
    );
  }, [tags, sort]);

  const toggleSort = (key) => {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }));
  };

  const load = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/tags/all");
      setTags(res.data);
      setError("");
    } catch (err) {
      console.error("Failed to load tags:", err);
      setError("Failed to load tags.");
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
    if (!window.confirm("Delete this tag?")) return;
    try {
      await axiosInstance.delete(`/tags/${id}`);
      load();
    } catch (err) {
      console.error("Failed to delete tag:", err);
      setError("Failed to delete tag.");
    }
  };

  const actions = (id) => (
    <div className="flex items-center gap-2">
      <button
        onClick={() => nav(`/admin/tags/edit/${id}`)}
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
          <h2 className="text-2xl font-bold text-slate-900">Tags</h2>
          <p className="text-sm text-slate-500">Maintain searchable metadata tags.</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewModeToggle mode={mode} setMode={setMode} />
          <Link
            to="/admin/tags/create"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + New Tag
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
                    Tag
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
              {sortedTags.map((t) => (
                <tr key={t._id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{t.name}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{t.slug || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">{actions(t._id)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {mode === "list" ? (
        <div className="space-y-3">
          {sortedTags.map((t) => (
            <div
              key={t._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold text-slate-800">{t.name}</p>
                <p className="text-xs text-slate-500">{t.slug || "-"}</p>
              </div>
              {actions(t._id)}
            </div>
          ))}
        </div>
      ) : null}

      {mode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedTags.map((t) => (
            <div key={t._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow">
              <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                Tag
              </span>
              <p className="mt-1 text-lg font-semibold text-slate-800">{t.name}</p>
              <p className="mt-1 text-xs text-slate-500">{t.slug || "-"}</p>
              <div className="mt-4">{actions(t._id)}</div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
