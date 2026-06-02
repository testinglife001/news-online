import { useEffect, useState } from "react";
import { History, RefreshCw, RotateCcw, Search, ChevronDown, ChevronRight, Filter } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";

const ACTION_COLORS = {
  create: "border-emerald-200 bg-emerald-50 text-emerald-700",
  update: "border-blue-200 bg-blue-50 text-blue-700",
  "status-change": "border-amber-200 bg-amber-50 text-amber-700",
  rollback: "border-purple-200 bg-purple-50 text-purple-700",
};

const ACTION_LABELS = {
  create: "Created",
  update: "Updated",
  "status-change": "Status Change",
  rollback: "Rollback",
};

export default function VersionsPage() {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [contentType, setContentType] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [rollingBack, setRollingBack] = useState(null);

  const load = async (p = 1) => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: p, limit: "20" });
      if (contentType) params.set("contentType", contentType);
      if (search) params.set("search", search);
      const res = await axiosInstance.get(`/versions?${params}`);
      setVersions(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load version history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page, contentType]);

  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); load(1); }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const rollback = async (versionId) => {
    if (!window.confirm("Roll back to this version? Current state will be saved as a new version.")) return;
    try {
      setRollingBack(versionId);
      await axiosInstance.post(`/versions/${versionId}/rollback`);
      load(page);
    } catch (err) {
      setError(err.response?.data?.message || "Rollback failed.");
    } finally {
      setRollingBack(null);
    }
  };

  const toggleExpand = (id) => {
    setExpanded((prev) => (prev === id ? null : id));
  };

  const fmtDate = (d) => {
    if (!d) return "—";
    const date = new Date(d);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Version History</h1>
          <p className="mt-1 text-sm text-slate-500">
            {pagination ? `${pagination.total} version${pagination.total !== 1 ? "s" : ""} across all content` : "Loading..."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => load(page)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by content title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={contentType}
            onChange={(e) => { setContentType(e.target.value); setPage(1); }}
            className="w-40 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 appearance-none focus:border-slate-500 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="news">News</option>
            <option value="report">Reports</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3 w-8"></th>
              <th className="px-4 py-3">Version</th>
              <th className="px-4 py-3">Content</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Changed Fields</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-0"><TableSkeleton rows={5} cols={8} /></td></tr>
            ) : versions.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-400">No versions found.</td></tr>
            ) : (
              versions.map((v) => {
                const isExpanded = expanded === v._id;
                return (
                  <tr key={v._id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <button onClick={() => toggleExpand(v._id)} className="text-slate-400 hover:text-slate-600">
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-800">v{v.version}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 line-clamp-1">{v.contentTitle}</p>
                      {v.contentSlug && <p className="text-xs text-slate-500">/{v.contentSlug}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        {v.contentTypeLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ACTION_COLORS[v.action] || "border-slate-200 bg-slate-50 text-slate-600"}`}>
                        {ACTION_LABELS[v.action] || v.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {v.actor?.name || "System"}
                      {v.actor?.role && <span className="ml-1 text-slate-400">({v.actor.role})</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {v.diff?.changedFields?.length
                        ? `${v.diff.changedFields.length} field${v.diff.changedFields.length !== 1 ? "s" : ""}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(v.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => rollback(v._id)}
                        disabled={rollingBack === v._id}
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <RotateCcw size={12} className={rollingBack === v._id ? "animate-spin" : ""} />
                        {rollingBack === v._id ? "Restoring..." : "Restore"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {expanded && (() => {
        const v = versions.find((x) => x._id === expanded);
        if (!v) return null;
        return (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-slate-800">
              Version v{v.version} Details — {v.contentTitle}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Changed Fields</p>
                {v.diff?.changedFields?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {v.diff.changedFields.map((field) => (
                      <span key={field} className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-700">
                        {field}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">No field-level diff recorded</p>
                )}
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Body Stats</p>
                <div className="space-y-1 text-sm text-slate-600">
                  <p>Blocks: {v.diff?.blockCountBefore ?? "?"} → {v.diff?.blockCountAfter ?? "?"}</p>
                  <p>Body length: {v.diff?.bodyLengthBefore?.toLocaleString() ?? "?"} → {v.diff?.bodyLengthAfter?.toLocaleString() ?? "?"} chars</p>
                </div>
              </div>
            </div>
            {v.note && (
              <div className="mt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Note</p>
                <p className="text-sm text-slate-600 italic">&ldquo;{v.note}&rdquo;</p>
              </div>
            )}
          </div>
        );
      })()}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Previous</button>
          <span className="px-3 text-sm text-slate-500">Page {pagination.page} of {pagination.pages}</span>
          <button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
        </div>
      )}
    </div>
  );
}
