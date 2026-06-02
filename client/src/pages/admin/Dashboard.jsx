import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import jwtDecode from "jwt-decode";
import {
  BarChart3,
  Bookmark,
  Clock3,
  Eye,
  FileText,
  Home,
  MessageSquareMore,
  Navigation,
  Newspaper,
  Settings,
  Tag,
  TrendingUp,
  Users,
  Image,
  Mail,
  AlertTriangle,
} from "lucide-react";
import axiosInstance from "../../config/axiosConfig";

const num = (value) => Number(value || 0).toLocaleString();

const Sparkline = ({ values = [], color = "#0f172a" }) => {
  const width = 120;
  const height = 36;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const diff = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y = height - ((value - min) / diff) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-10 w-28">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

const rolePanels = {
  admin: {
    title: "Admin Controls",
    text: "Full access to analytics, user management, and global settings.",
    actions: [
      { to: "/admin/navigation", label: "Global Settings", icon: Settings },
      { to: "/admin/home/cms", label: "Site Analytics", icon: BarChart3 },
      { to: "/admin/reports", label: "Moderate Content", icon: MessageSquareMore },
    ],
  },
  author: {
    title: "Author Controls",
    text: "Create articles, track your report performance, and moderate comments.",
    actions: [
      { to: "/admin/reports/create", label: "Create Article", icon: FileText },
      { to: "/admin/reports", label: "My Reports", icon: TrendingUp },
      { to: "/admin/reports", label: "Comment Moderation", icon: MessageSquareMore },
    ],
  },
  user: {
    title: "User Controls",
    text: "Manage saved articles and update your personal profile settings.",
    actions: [
      { to: "/portal", label: "Saved Articles", icon: Bookmark },
      { to: "/profile", label: "Profile Settings", icon: Settings },
      { to: "/admin/reports", label: "Browse Reports", icon: FileText },
    ],
  },
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiStats, setAiStats] = useState(null);
  const [opsStats, setOpsStats] = useState(null);

  const role = useMemo(() => {
    try {
      const token = localStorage.getItem("newsToken");
      return token ? jwtDecode(token)?.role || "user" : "guest";
    } catch {
      return "guest";
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("newsToken");
    if (!token) {
      setLoading(false);
      setError("Missing auth token. Please log in again.");
      return;
    }

    setLoading(true);
    axiosInstance
      .get("/dashboard/stats")
      .then((res) => {
        setData(res.data?.data || null);
        setError("");
      })
      .catch((err) => {
        console.error("Failed to load dashboard", err);
        setError(err?.response?.data?.message || "Failed to load dashboard data.");
      })
      .finally(() => setLoading(false));

    if (role === "admin") {
      axiosInstance
        .get("/ai/editor/stats")
        .then((res) => setAiStats(res.data || null))
        .catch(() => setAiStats(null));
      axiosInstance
        .get("/system/operations")
        .then((res) => setOpsStats(res.data || null))
        .catch(() => setOpsStats(null));
    }
  }, [role]);

  const metricCards = [
    {
      label: "Reports",
      value: data?.reports?.total || 0,
      sub: `${num(data?.reports?.views || 0)} views`,
      icon: FileText,
      trend: [2, 3, 5, 6, 7, 8, 10],
      color: "#1e293b",
    },
    {
      label: "News",
      value: data?.news?.total || 0,
      sub: `${num(data?.news?.views || 0)} views`,
      icon: Newspaper,
      trend: [4, 6, 7, 12, 14, 13, 16],
      color: "#2563eb",
    },
    {
      label: "Pending Comments",
      value: data?.comments?.pending || 0,
      sub: `${num(data?.comments?.total || 0)} total`,
      icon: MessageSquareMore,
      trend: [3, 2, 5, 4, 6, 3, 4],
      color: "#d97706",
    },
    {
      label: "Subscribers",
      value: data?.newsletter?.subscribed || 0,
      icon: Mail,
      trend: [1, 2, 3, 3, 4, 5, 6],
      color: "#7c3aed",
    },
    {
      label: "Media Assets",
      value: data?.media?.total || 0,
      icon: Image,
      trend: [5, 5, 4, 6, 6, 7, 8],
      color: "#0f766e",
    },
    {
      label: "Today Views",
      value: data?.todayViews || 0,
      icon: Eye,
      trend: [4, 6, 7, 12, 14, 13, 16],
      color: "#2563eb",
    },
  ];

  const rolePanel = rolePanels[role] || rolePanels.user;
  const cmsQuickLinks = [
    { to: "/admin/navigation", label: "NavCMS", text: "Edit public header navigation", icon: Navigation },
    { to: "/admin/home/cms", label: "HomeCMS", text: "Edit public homepage sections", icon: Home },
    { to: "/admin/reports/editor/create", label: "Report Editor", text: "Create report with rich editor", icon: FileText },
    { to: "/admin/news", label: "News Management", text: "Edit and publish news", icon: Newspaper },
    { to: "/admin/navigation", label: "CMS Activity", text: "Review audit and restore history", icon: Clock3 },
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-900 via-zinc-800 to-zinc-700 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-300">Dashboard Overview</p>
            <h1 className="mt-2 text-2xl font-bold md:text-3xl">Analytics Dashboard</h1>
            <p className="mt-2 text-sm text-slate-200">
              Real-time site statistics and content performance metrics.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-right">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-200">Active Role</p>
            <p className="text-lg font-semibold capitalize">{role}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metricCards.map((entry) => {
          const Icon = entry.icon;
          return (
            <div
              key={entry.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow"
            >
              <div className="flex items-start justify-between">
                <p className="text-xs uppercase tracking-wide text-slate-500">{entry.label}</p>
                <Icon size={16} className="text-slate-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {loading ? "..." : num(entry.value)}
              </p>
              {entry.sub && (
                <p className="text-xs text-slate-400 mt-0.5">{entry.sub}</p>
              )}
              <div className="mt-2">
                <Sparkline values={entry.trend} color={entry.color} />
              </div>
            </div>
          );
        })}
      </div>

      {data?.users && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                <Users size={18} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Admins</p>
                <p className="text-xl font-semibold text-slate-900">{num(data.users.admins)}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Users size={18} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Authors</p>
                <p className="text-xl font-semibold text-slate-900">{num(data.users.authors)}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Users size={18} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Readers</p>
                <p className="text-xl font-semibold text-slate-900">{num(data.users.readers)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">{rolePanel.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{rolePanel.text}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rolePanel.actions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-all hover:bg-slate-50"
              >
                <Icon size={15} />
                {action.label}
              </Link>
            );
          })}
        </div>
      </div>

      {role === "admin" && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">CMS Shortcuts</p>
                <h2 className="text-lg font-bold text-slate-950">Public Site Control Center</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Jump directly into CMS, editor, preview, and activity tools.
                </p>
              </div>
              <Link to="/" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                View Public Site
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {cmsQuickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="group rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white group-hover:bg-slate-700">
                      <Icon size={17} />
                    </div>
                    <p className="mt-3 text-sm font-black text-slate-950">{item.label}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{item.text}</p>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">AI Governance (7d)</h2>
              <Link to="/admin/reports/create" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                Open Editor
              </Link>
            </div>
            {!aiStats ? (
              <p className="text-sm text-slate-500">AI usage stats unavailable.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-slate-100 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Fallback Runs</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{num(aiStats.fallbackCount || 0)}</p>
                </div>
                <div className="rounded-lg border border-slate-100 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Top Task</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {aiStats.taskCounts?.[0]?._id || "N/A"} ({num(aiStats.taskCounts?.[0]?.count || 0)})
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Top User</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {aiStats.topUsers?.[0]?._id || "N/A"} ({num(aiStats.topUsers?.[0]?.count || 0)})
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Operational Monitoring</p>
                <h2 className="text-lg font-semibold text-slate-900">Editor Operations (7d)</h2>
              </div>
              <Link to="/admin/reports/create" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                Open Editor
              </Link>
            </div>
            {!opsStats ? (
              <p className="text-sm text-slate-500">Operational events unavailable.</p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                  {[
                    ["Errors", opsStats.counts?.errors || 0],
                    ["Warnings", opsStats.counts?.warnings || 0],
                    ["Workflow Blocks", opsStats.counts?.workflowFailures || 0],
                    ["AI Fallbacks", opsStats.counts?.aiFallbacks || 0],
                    ["Upload Failures", opsStats.counts?.uploadFailures || 0],
                    ["Slug Renames", opsStats.counts?.slugCollisions || 0],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
                      <p className="mt-1 text-2xl font-semibold text-slate-900">{num(value)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {(opsStats.recent || []).slice(0, 5).map((event) => (
                    <div key={event._id} className="rounded-lg border border-slate-100 px-3 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm text-slate-900">{event.type}</strong>
                        <span className={event.severity === "error" ? "text-xs font-bold text-rose-700" : event.severity === "warning" ? "text-xs font-bold text-amber-700" : "text-xs font-bold text-emerald-700"}>
                          {event.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{event.message || "Operational event recorded."}</p>
                      <p className="text-[11px] text-slate-400">{new Date(event.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Trending Reports</h2>
            <Link className="text-sm font-medium text-blue-600 hover:text-blue-700" to="/admin/reports">
              Open Reports
            </Link>
          </div>
          {(data?.reports?.trending || []).length ? (
            <ul className="space-y-3">
              {(data?.reports?.trending || []).map((item) => (
                <li key={item._id} className="rounded-lg border border-slate-100 px-3 py-2">
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  <div className="flex gap-3 text-xs text-slate-500 mt-0.5">
                    <span>Views: {num(item.views)}</span>
                    {item.category?.name && <span>{item.category.name}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No trending reports yet.</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Trending News</h2>
            <Link className="text-sm font-medium text-blue-600 hover:text-blue-700" to="/admin/news">
              Open News
            </Link>
          </div>
          {(data?.news?.trending || []).length ? (
            <ul className="space-y-3">
              {(data?.news?.trending || []).map((item) => (
                <li key={item._id} className="rounded-lg border border-slate-100 px-3 py-2">
                  <p className="text-sm font-medium text-slate-800">
                    {item.seo?.metaTitle || item.title}
                  </p>
                  <div className="flex gap-3 text-xs text-slate-500 mt-0.5">
                    <span>Views: {num(item.views)}</span>
                    {item.category?.name && <span>{item.category.name}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No trending news yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
