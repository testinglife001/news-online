import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosInstance from "../../../config/axiosConfig";
import ContentPreview from "../../../components/admin/ContentPreview";

export default function NewsPreviewPage() {
  const { id } = useParams();
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    axiosInstance
      .get(`/news/${id}`)
      .then((res) => {
        if (!mounted) return;
        setNews(res.data?.news || null);
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to load news preview.");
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
        Loading news preview...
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

  return <ContentPreview item={news} type="news" backTo="/admin/news" />;
}
