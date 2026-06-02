import { useState, useEffect, useContext } from "react";
import { Search, Trash2, Filter } from "lucide-react";
import storeContext from "../../../context/storeContext";
import axiosInstance from "../../../config/axiosConfig";

const statusClass = {
  subscribed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  unsubscribed: "border-gray-200 bg-gray-50 text-gray-600",
  bounced: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function SubscriberList() {
  const { token } = useContext(storeContext);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);

  const fetchSubscribers = async (page = 1) => {
    if (!token) return setError("Auth token missing.");
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page, limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      if (search) params.set("search", search);
      const res = await axiosInstance.get(`/newsletter?${params}`);
      setSubscribers(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch subscribers.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axiosInstance.get("/newsletter/stats");
      if (res.data.success) setStats(res.data.data);
    } catch {}
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchSubscribers();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchSubscribers();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this subscriber permanently?")) return;
    try {
      await axiosInstance.delete(`/newsletter/${id}`);
      fetchSubscribers();
      fetchStats();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete.");
    }
  };

  const exportCSV = () => {
    const headers = "Email,Name,Status,Subscribed At\n";
    const rows = subscribers
      .map(
        (s) =>
          `${s.email},"${s.name || ""}",${s.status},${new Date(s.createdAt).toISOString()}`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Subscribers</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      {stats && (
        <div className="flex gap-4 mb-6">
          <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            <div className="text-xs text-gray-500">Total</div>
          </div>
          <div className="flex-1 bg-white border border-emerald-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-emerald-600">
              {stats.subscribed}
            </div>
            <div className="text-xs text-gray-500">Subscribed</div>
          </div>
          <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-gray-600">
              {stats.unsubscribed}
            </div>
            <div className="text-xs text-gray-500">Unsubscribed</div>
          </div>
          <div className="flex-1 bg-white border border-rose-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-rose-600">
              {stats.bounced}
            </div>
            <div className="text-xs text-gray-500">Bounced</div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email or name..."
              className="pl-9 pr-3 py-1.5 border border-gray-300 rounded-md text-sm w-64"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-sm bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            <option value="subscribed">Subscribed</option>
            <option value="unsubscribed">Unsubscribed</option>
            <option value="bounced">Bounced</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-500">
          Loading subscribers...
        </div>
      ) : subscribers.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          No subscribers found.
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Email
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Name
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Status
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Subscribed
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Source
                </th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((s) => (
                <tr key={s._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-800">{s.email}</td>
                  <td className="px-4 py-3 text-gray-600">{s.name || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                        statusClass[s.status] ||
                        "border-gray-200 bg-gray-50 text-gray-600"
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{s.source || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(s._id)}
                      className="p-1.5 rounded-md hover:bg-red-50 text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(
            (page) => (
              <button
                key={page}
                onClick={() => fetchSubscribers(page)}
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
