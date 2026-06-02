import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, Filter, Info, RefreshCw, Search, Trash2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";

const SEVERITY_COLORS = {
  error: "border-rose-200 bg-rose-50 text-rose-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  info: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const SEVERITY_ICONS = {
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const EVENT_TYPES = [
  "publish",
  "schedule",
  "workflow",
  "rollback",
  "slug_collision",
  "ai_fallback",
  "upload_failure",
  "scheduler_failure",
  "workflow_failure",
  "save_failure",
];

const TYPE_LABELS = {
  publish: "Publish",
  schedule: "Schedule",
  workflow: "Workflow",
  rollback: "Rollback",
  slug_collision: "Slug Collision",
  ai_fallback: "AI Fallback",
  upload_failure: "Upload Failure",
  scheduler_failure: "Scheduler Failure",
  workflow_failure: "Workflow Block",
  save_failure: "Save Failure",
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [search, setSearch] = useState("");
  const [days, setDays] = useState("90");
  const [cleaning, setCleaning] = useState(false);

  const load = async (p = 1) => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: p, limit: "25" });
      if (typeFilter) params.set("type", typeFilter);
      if (severityFilter) params.set("severity", severityFilter);
      if (search) params.set("search", search);
      if (days) params.set("days", days);
      const res = await axiosInstance.get(`/system/events?${params}`);
      setEvents(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page, typeFilter, severityFilter, days]);

  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); load(1); }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const cleanup = async () => {
    if (!window.confirm(`Delete all events older than ${days} days? This cannot be undone.`)) return;
    try {
      setCleaning(true);
      await axiosInstance.delete(`/system/events/cleanup?olderThanDays=${days}`);
      load(1);
    } catch (err) {
      setError(err.response?.data?.message || "Cleanup failed.");
    } finally {
      setCleaning(false);
    }
  };

  const fmtDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", {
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
          <h1 className="text-2xl font-bold text-slate-800">Operational Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            {pagination ? `${pagination.total} event${pagination.total !== 1 ? "s" : ""}` : "Loading..."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={cleanup} disabled={cleaning}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed">
            <Trash2 size={14} className={cleaning ? "animate-spin" : ""} />
            {cleaning ? "Cleaning..." : `Cleanup >${days}d`}
          </button>
          <button onClick={() => load(page)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search by message..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none" />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="w-44 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 appearance-none focus:border-slate-500 focus:outline-none">
            <option value="">All Types</option>
            {EVENT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t] || t}</option>)}
          </select>
        </div>
        <select value={severityFilter} onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }}
          className="w-32 rounded-lg border border-slate-300 bg-white py-2 px-3 text-sm text-slate-700 appearance-none focus:border-slate-500 focus:outline-none">
          <option value="">All Severity</option>
          <option value="error">Error</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
        <select value={days} onChange={(e) => { setDays(e.target.value); setPage(1); }}
          className="w-36 rounded-lg border border-slate-300 bg-white py-2 px-3 text-sm text-slate-700 appearance-none focus:border-slate-500 focus:outline-none">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
          <option value="">All time</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Message</th>
              <th className="px-4 py-3">Content</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-0"><TableSkeleton rows={6} cols={6} /></td></tr>
            ) : events.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">No events found.</td></tr>
            ) : (
              events.map((e) => {
                const SeverityIcon = SEVERITY_ICONS[e.severity] || Info;
                return (
                  <tr key={e._id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        {TYPE_LABELS[e.type] || e.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${SEVERITY_COLORS[e.severity] || "border-slate-200 bg-slate-50 text-slate-600"}`}>
                        <SeverityIcon size={11} />
                        {e.severity || "info"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-xs">
                      <p className="line-clamp-2">{e.message || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {e.contentType ? (
                        <span>{e.contentType}{e.contentId ? ` / ${e.contentId.slice(-6)}` : ""}</span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{e.actor?.name || "System"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(e.createdAt)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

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
