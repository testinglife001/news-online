import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, Edit3, Plus, RefreshCw, Search, ToggleLeft, ToggleRight, Trash2, Upload } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { TableSkeleton } from "../../../components/ui/Skeleton";

export default function RedirectList() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [redirects, setRedirects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const load = async (p = 1) => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: p, limit: "20" });
      if (search) params.set("search", search);
      const res = await axiosInstance.get(`/redirects?${params}`);
      setRedirects(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load redirects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page]);
  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); load(1); }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const remove = async (id, from) => {
    if (!window.confirm(`Delete redirect "${from}"?`)) return;
    try {
      await axiosInstance.delete(`/redirects/${id}`);
      load(page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete redirect.");
    }
  };

  const toggleActive = async (id, current) => {
    try {
      await axiosInstance.put(`/redirects/${id}`, { isActive: !current });
      load(page);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to toggle redirect.");
    }
  };

  const exportCsv = async () => {
    try {
      const res = await axiosInstance.get("/redirects/export/csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "redirects.csv";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to export redirects.");
    }
  };

  const importCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split("\n").filter(Boolean);
      if (lines.length < 2) { setError("CSV must have a header and at least one row."); return; }
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        return { from: cols[0], to: cols[1], statusCode: parseInt(cols[2]) || 301, description: cols[3] || "" };
      });
      const res = await axiosInstance.post("/redirects/import", { rows });
      setError("");
      load(page);
      alert(`Imported ${res.data.created} redirects (${res.data.skipped} skipped).`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to import CSV.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Redirect Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            {pagination ? `${pagination.total} redirect${pagination.total !== 1 ? "s" : ""}` : "Loading..."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Download size={14} /> Export CSV
          </button>
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer">
            <Upload size={14} /> Import CSV
            <input ref={fileInputRef} type="file" accept=".csv" onChange={importCsv} className="hidden" />
          </label>
          <button onClick={() => load(page)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
          <Link to="/admin/redirects/create" className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
            <Plus size={14} /> Add Redirect
          </Link>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="flex items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search by path or description..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">From</th>
              <th className="px-4 py-3">To</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-0"><TableSkeleton rows={4} cols={6} /></td></tr>
            ) : redirects.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">No redirects found.</td></tr>
            ) : (
              redirects.map((r) => (
                <tr key={r._id} className="transition hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-800">{r.from}</td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{r.to}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${r.statusCode === 301 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
                      {r.statusCode}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleActive(r._id, r.isActive)} className="inline-flex items-center gap-1 text-xs font-semibold transition hover:opacity-70">
                      {r.isActive ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} className="text-slate-400" />}
                      {r.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.description || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => navigate(`/admin/redirects/edit/${r._id}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50">
                        <Edit3 size={13} /> Edit
                      </button>
                      <button onClick={() => remove(r._id, r.from)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50">
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Previous</button>
          <span className="px-3 text-sm text-slate-500">Page {pagination.page} of {pagination.pages}</span>
          <button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
        </div>
      )}
    </div>
  );
}
