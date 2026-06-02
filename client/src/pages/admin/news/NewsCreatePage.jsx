import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import NewsForm from "./NewsForm";

const initialNewsData = { status: "draft" };

export default function NewsCreatePage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
    ])
      .then(([catRes, subRes]) => {
        if (!mounted) return;
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setSubCategories(Array.isArray(subRes.data) ? subRes.data : []);
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load news create data.");
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (data) => {
    try {
      setError("");
      await axiosInstance.post("/news", data);
      navigate("/admin/news");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create news.");
      throw err;
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex justify-end">
        <Link
          to="/admin/news"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to News
        </Link>
      </div>
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      <NewsForm
        initialData={initialNewsData}
        onSubmit={handleSubmit}
        categories={categories}
        subCategories={subCategories}
      />
    </section>
  );
}
