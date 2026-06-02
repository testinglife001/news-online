import { useState, useEffect, useContext } from "react";
import { CheckCircle2, XCircle, Trash2, Filter } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";

const statusClass = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function CommentsList() {
  const { token } = useContext(storeContext);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState(null);

  const fetchComments = async (page = 1) => {
    if (!token) return setError("Auth token missing.");
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page, limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      const res = await axiosInstance.get(`/comments?${params}`);
      setComments(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch comments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [statusFilter]);

  const handleApprove = async (id) => {
    try {
      await axiosInstance.patch(`/comments/${id}/approve`);
      fetchComments();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve.");
    }
  };

  const handleReject = async (id) => {
    try {
      await axiosInstance.patch(`/comments/${id}/reject`);
      fetchComments();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this comment permanently?")) return;
    try {
      await axiosInstance.delete(`/comments/${id}`);
      fetchComments();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete.");
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Comment Moderation</h1>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : comments.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          No comments found.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div
              key={c._id}
              className="bg-white border border-gray-200 rounded-lg p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-gray-800">
                      {c.author}
                    </span>
                    {c.email && (
                      <span className="text-xs text-gray-400">{c.email}</span>
                    )}
                    <span className="text-xs text-gray-400">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${statusClass[c.status] || "border-gray-200 bg-gray-50 text-gray-600"}`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-1">{c.text}</p>
                  <a
                    href={`/reports/${c.articleSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    View article: {c.articleTitle || c.articleSlug}
                  </a>
                </div>
                <div className="flex items-center gap-1 ml-4">
                  {c.status !== "approved" && (
                    <button
                      onClick={() => handleApprove(c._id)}
                      className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-600"
                      title="Approve"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {c.status !== "rejected" && (
                    <button
                      onClick={() => handleReject(c._id)}
                      className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600"
                      title="Reject"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(c._id)}
                    className="p-1.5 rounded-md hover:bg-red-50 text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {c.moderatedBy && (
                <div className="mt-2 text-xs text-gray-400">
                  Moderated by {c.moderatedBy.name || c.moderatedBy.email}
                  {c.moderatedAt && ` on ${new Date(c.moderatedAt).toLocaleString()}`}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(
            (page) => (
              <button
                key={page}
                onClick={() => fetchComments(page)}
                className={`px-3 py-1 rounded-md text-sm ${
                  page === pagination.page
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {page}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
