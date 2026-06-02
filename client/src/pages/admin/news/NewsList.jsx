import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import jwtDecode from "jwt-decode";
import { CheckCircle2, Edit3, Eye, FileText, Newspaper, RefreshCw, Send, Trash2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";
import ViewModeToggle from "../../../components/admin/ViewModeToggle";

const statusClass = {
  draft: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  published: "border-blue-200 bg-blue-50 text-blue-700",
};

const getRole = () => {
  const token = localStorage.getItem("newsToken");
  if (!token) return "guest";
  try {
    return jwtDecode(token)?.role || "guest";
  } catch {
    return "guest";
  }
};

export default function NewsList() {
  const navigate = useNavigate();
  const [news, setNews] = useState([]);
  const [mode, setMode] = useState("table");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = getRole() === "admin";

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axiosInstance.get("/news/preview/all");
      setNews(Array.isArray(res.data?.news) ? res.data.news : []);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load news.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Delete this news item?")) return;
    await axiosInstance.delete(`/news/${id}`);
    load();
  };

  const updateStatus = async (id, status) => {
    try {
      setError("");
      await axiosInstance.patch(`/news/${id}/status`, { status });
      load();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update news status.");
    }
  };

  const rows = useMemo(
    () =>
      news.map((item) => ({
        ...item,
        categoryName: item.category?.name || "Unassigned",
        subCategoryName: item.subCategory?.name || "None",
        statusLabel: item.status || "draft",
      })),
    [news]
  );

  const Actions = ({ item }) => (
    <div className="flex flex-wrap justify-end gap-2">
      <button
        type="button"
        onClick={() => navigate(`/admin/news/edit/${item._id}`)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
      >
        <Edit3 size={13} />
        Edit
      </button>
      <button
        type="button"
        onClick={() => navigate(`/admin/news/preview/${item._id}`)}
        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
      >
        <Eye size={13} />
        Preview
      </button>
      {isAdmin && item.status !== "approved" && item.status !== "published" && (
        <button
          type="button"
          onClick={() => updateStatus(item._id, "approved")}
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          <CheckCircle2 size={13} />
          Approve
        </button>
      )}
      {isAdmin && item.status !== "published" && (
        <button
          type="button"
          onClick={() => updateStatus(item._id, "published")}
          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
        >
          <Send size={13} />
          Publish
        </button>
      )}
      {isAdmin && (
        <button
          type="button"
          onClick={() => remove(item._id)}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
        >
          <Trash2 size={13} />
          Delete
        </button>
      )}
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">News CMS</p>
          <h2 className="text-2xl font-bold text-slate-950">News Desk</h2>
          <p className="mt-1 text-sm text-slate-500">Manage legacy news entries with the same admin surface as reports.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle mode={mode} setMode={setMode} />
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link
            to="/admin/news/create"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <FileText size={16} />
            Create News
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {mode === "table" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-0"><TableSkeleton rows={5} cols={4} /></td></tr>
              ) : rows.length ? (
                rows.map((item) => (
                  <tr key={item._id} className="border-t border-slate-100 transition hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.slug || item.summary || "No summary"}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {item.categoryName}
                      <span className="block text-xs text-slate-400">{item.subCategoryName}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusClass[item.statusLabel] || statusClass.draft}`}>
                        {item.statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Actions item={item} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                    <Newspaper className="mx-auto mb-2 text-slate-400" size={24} />
                    No news items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {mode === "grid" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((item) => (
            <article key={item._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.categoryName}</p>
                  <h3 className="mt-2 text-lg font-bold text-slate-950">{item.title}</h3>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusClass[item.statusLabel] || statusClass.draft}`}>
                  {item.statusLabel}
                </span>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-slate-600">{item.summary || "No summary available."}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {item.subCategoryName}
                </span>
                <Actions item={item} />
              </div>
            </article>
          ))}
        </div>
      )}

      {mode === "list" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {rows.map((item) => (
            <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 last:border-b-0 hover:bg-slate-50">
              <div>
                <h3 className="font-semibold text-slate-950">{item.title}</h3>
                <p className="text-sm text-slate-500">{item.categoryName} / {item.subCategoryName}</p>
              </div>
              <Actions item={item} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
