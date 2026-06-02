import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";

export default function BreakingNewsList() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState({ key: "createdAt", dir: "desc" });

  const sorted = useMemo(() => {
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...items].sort((a, b) =>
      String(a?.[sort.key] || "").localeCompare(String(b?.[sort.key] || "")) * sign
    );
  }, [items, sort]);

  const toggleSort = (key) => {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }));
  };

  const load = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/breaking");
      setItems(res.data);
      setError("");
    } catch (err) {
      console.error("Failed to load breaking news:", err);
      setError("Failed to load breaking news.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const del = async (id, title) => {
    if (!window.confirm(`Delete breaking news "${title}"?`)) return;
    try {
      await axiosInstance.delete(`/breaking/${id}`);
      load();
    } catch (err) {
      setError("Failed to delete.");
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Breaking News</h2>
          <p className="text-sm text-slate-500">Manage urgent breaking news alerts shown site-wide.</p>
        </div>
        <Link
          to="/admin/breaking-news/create"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          + New Breaking News
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("title")} className="font-semibold">Title</button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("priority")} className="font-semibold">Priority</button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("isLive")} className="font-semibold">Live</button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("expiresAt")} className="font-semibold">Expires</button>
                </th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((item) => (
                <tr key={item._id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{item.title}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{item.priority}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${item.isLive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {item.isLive ? "Live" : "Off"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">
                    {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => nav(`/admin/breaking-news/edit/${item._id}`)}
                        className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => del(item._id, item.title)}
                        className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">No breaking news items yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
