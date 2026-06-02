// 📁 ReportFormEditPage.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import SimplifiedReportForm from "./SimplifiedReportForm";

export default function ReportFormEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    Promise.all([
      axiosInstance.get(`/reports/preview/${id}`),
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
    ])
      .then(([reportRes, categoriesRes, subCategoriesRes]) => {
        if (!mounted) return;
        setReport(reportRes.data.report);
        setCategories(categoriesRes.data);
        setSubCategories(subCategoriesRes.data);
      })
      .catch((err) => {
        console.error("Failed to load report edit data", err);
        setError(err.response?.data?.message || "Failed to load report.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  const handleSubmit = async (data) => {
    try {
      setSaving(true);
      setError("");
      await axiosInstance.put(`/reports/${id}`, data);
      navigate("/admin/reports");
    } catch (err) {
      console.error("Failed to update report", err);
      setError(err.response?.data?.message || "Failed to update report.");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
        Loading report editor...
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

  return (
    <section className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {saving && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          Saving report update...
        </div>
      )}
      <SimplifiedReportForm
        initialData={report}
        onSubmit={handleSubmit}
        categories={categories}
        subCategories={subCategories}
      />
    </section>
  );
}
