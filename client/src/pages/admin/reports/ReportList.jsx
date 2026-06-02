import { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import jwtDecode from "jwt-decode";
import { CheckCircle2, Eye, FilePlus2, Filter, Pencil, Radio, Send } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import ViewModeToggle from "../../../components/admin/ViewModeToggle";
import { TableSkeleton, CardSkeleton } from "../../../components/ui/Skeleton";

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

export default function ReportList() {
  const { token } = useContext(storeContext);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [mode, setMode] = useState("table");
  const isAdmin = getRole() === "admin";

  const fetchReports = async () => {
    if (!token) return setError("Auth token missing. Please login.");
    try {
      setLoading(true);
      setError("");
      const res = await axiosInstance.get(statusFilter ? `/reports?status=${statusFilter}` : "/reports");
      setReports(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to fetch reports.");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axiosInstance.patch(`/reports/${id}/status`, { status });
      fetchReports();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update status.");
    }
  };

  useEffect(() => {
    fetchReports();
  }, [token, statusFilter]);

  const StatusBadge = ({ status }) => (
    <span
      className={[
        "inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize",
        statusClass[status] || "border-slate-200 bg-slate-50 text-slate-600",
      ].join(" ")}
    >
      {status || "draft"}
    </span>
  );

  const ReportActions = ({ report }) => (
    <div className="flex flex-wrap justify-end gap-2">
      <Link
        to={`/admin/reports/editor/edit/${report._id}`}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50"
      >
        <Pencil size={13} />
        Edit
      </Link>
      <Link
        to={`/admin/reports/preview/${report._id}`}
        className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
      >
        <Eye size={13} />
        Preview
      </Link>
      {!isAdmin && (
        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
          Admin controls status
        </span>
      )}
      {isAdmin && report.status !== "approved" && report.status !== "published" && (
        <button
          type="button"
          onClick={() => updateStatus(report._id, "approved")}
          className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <CheckCircle2 size={13} />
          Approve
        </button>
      )}
      {isAdmin && report.status !== "published" && (
        <button
          type="button"
          onClick={() => updateStatus(report._id, "published")}
          className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
        >
          <Send size={13} />
          Publish
        </button>
      )}
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Editorial Queue</p>
          <h2 className="text-2xl font-bold text-slate-900">Reports</h2>
        </div>
        <Link
          to="/admin/reports/editor/create"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <FilePlus2 size={16} />
          Create Report
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Filter size={16} className="text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
          </select>
        </div>
        <ViewModeToggle mode={mode} setMode={setMode} />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {mode === "table" && (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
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
              <tr><td colSpan={4} className="px-4 py-0"><TableSkeleton rows={4} cols={4} /></td></tr>
            ) : reports.length ? (
              reports.map((report) => (
                <tr key={report._id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{report.title}</p>
                    <p className="text-xs text-slate-500">{report.slug || "No slug"}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">{report.category?.name || "N/A"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={report.status} />
                  </td>
                  <td className="px-4 py-3">
                    <ReportActions report={report} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                  <Radio className="mx-auto mb-2 text-slate-400" size={22} />
                  No reports found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}

      {mode === "grid" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
          ) : reports.length ? (
            reports.map((report) => (
              <article key={report._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {report.category?.name || "Unassigned"}
                    </p>
                    <h3 className="mt-2 text-lg font-bold text-slate-950">{report.title}</h3>
                  </div>
                  <StatusBadge status={report.status} />
                </div>
                <p className="mt-3 line-clamp-3 text-sm text-slate-600">{report.summary || report.slug || "No summary available."}</p>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ReportActions report={report} />
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              <Radio className="mx-auto mb-2 text-slate-400" size={22} />
              No reports found.
            </div>
          )}
        </div>
      )}

      {mode === "list" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          ) : reports.length ? (
            reports.map((report) => (
              <div key={report._id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 last:border-b-0 hover:bg-slate-50">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-950">{report.title}</h3>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{report.category?.name || "Unassigned"} / {report.slug || "No slug"}</p>
                </div>
                <ReportActions report={report} />
              </div>
            ))
          ) : (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              <Radio className="mx-auto mb-2 text-slate-400" size={22} />
              No reports found.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
