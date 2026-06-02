import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import ContentPreview from "../../../components/admin/ContentPreview";

export default function ReportPreviewPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    axiosInstance
      .get(`/reports/preview/${id}`)
      .then((res) => {
        if (!mounted) return;
        setReport(res.data?.report || null);
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load report preview.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
        Loading report preview...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-sm text-rose-700">
        {error || "Report not found."}
        <Link to="/admin/reports" className="ml-2 font-semibold underline">
          Back to reports
        </Link>
      </div>
    );
  }

  return <ContentPreview item={report} type="report" backTo="/admin/reports" />;
}
