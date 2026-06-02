import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import NewsForm from "./NewsForm";

export default function NewsEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [news, setNews] = useState(null);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([
      axiosInstance.get(`/news/${id}`),
      axiosInstance.get("/categories/all"),
      axiosInstance.get("/subcategories/all"),
    ])
      .then(([newsRes, catRes, subRes]) => {
        if (!mounted) return;
        setNews(newsRes.data?.news || null);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setSubCategories(Array.isArray(subRes.data) ? subRes.data : []);
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load news editor.");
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
      setError("");
      await axiosInstance.put(`/news/${id}`, data);
      navigate("/admin/news");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update news.");
      throw err;
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
        Loading news editor...
      </div>
    );
  }

  if (!news) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-sm text-rose-700">
        {error || "News not found."}
        <Link to="/admin/news" className="ml-2 font-semibold underline">
          Back to news
        </Link>
      </div>
    );
  }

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
        initialData={news}
        onSubmit={handleSubmit}
        categories={categories}
        subCategories={subCategories}
      />
    </section>
  );
}
