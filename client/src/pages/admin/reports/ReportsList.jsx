import { useEffect, useState } from "react";
import { Eye, Newspaper } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { CardSkeleton } from "../../../components/ui/Skeleton";

export default function ReportsList() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    axiosInstance
      .get("/reports/approved")
      .then((res) => {
        setReports(Array.isArray(res.data) ? res.data : []);
        setError("");
      })
      .catch((err) => {
        console.error(err);
        setError("Failed to load approved reports.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Published Content</p>
        <h2 className="text-2xl font-bold text-slate-900">Approved Reports</h2>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((report) => (
            <article
              key={report._id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {report.category?.name || "Uncategorized"}
                  </p>
                  <h3 className="mt-1 line-clamp-2 font-semibold text-slate-900">{report.title}</h3>
                </div>
                <Newspaper size={18} className="shrink-0 text-slate-400" />
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">{report.summary || "No summary available."}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                  {report.status || "approved"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye size={13} />
                  {Number(report.views || 0).toLocaleString()}
                </span>
              </div>
            </article>
          ))}
          {!reports.length && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm md:col-span-2 xl:col-span-3">
              No approved reports found.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
