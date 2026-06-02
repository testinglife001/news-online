import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import SimplifiedReportForm from "./SimplifiedReportForm";

const initialReportData = { status: "draft" };

export default function ReportFormCreatePage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
    ])
      .then(([catRes, subRes]) => {
        if (!mounted) return;
        if (catRes.status === "fulfilled") {
          setCategories(Array.isArray(catRes.value.data) ? catRes.value.data : []);
        }
        if (subRes.status === "fulfilled") {
          setSubCategories(Array.isArray(subRes.value.data) ? subRes.value.data : []);
        }
        if (catRes.status === "rejected" || subRes.status === "rejected") {
          setError("Taxonomy data is unavailable. The editor is still usable, but category validation will require the API.");
        }
      })
      .catch((err) => {
        console.error("Failed to load report create data", err);
        setError(err.response?.data?.message || "Failed to load report create data.");
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (data) => {
    try {
      setError("");
      await axiosInstance.post("/reports", data);
      navigate("/admin/reports");
    } catch (err) {
      console.error("Failed to create report", err);
      setError(err.response?.data?.message || "Failed to create report.");
      throw err;
    }
  };

  return (
    <section className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      <SimplifiedReportForm
        initialData={initialReportData}
        onSubmit={handleSubmit}
        categories={categories}
        subCategories={subCategories}
      />
    </section>
  );
}
