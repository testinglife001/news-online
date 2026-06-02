"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { site } from "@/lib/site";
import { getWebmasterVerification } from "@/lib/webmasterVerification";
import { useAuth } from "@/context/AuthContext";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:5173";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="border border-line rounded-lg p-4 bg-paper">
      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">{label}</p>
      <p className={`font-serif text-3xl leading-none ${accent ? "text-accent" : "text-ink"}`}>{value ?? "-"}</p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </div>
  );
}

function StatusBadge({ ok, label }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${ok ? "bg-green-50 text-green-700" : "bg-rose-50 text-rose-700"}`}>
      {label || (ok ? "Healthy" : "Needs attention")}
    </span>
  );
}

function FileRow({ file, exists, lastModified, sizeBytes }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-line last:border-0">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${exists ? "bg-green-500" : "bg-rose-400"}`} />
        <span className="text-sm font-bold text-ink">{file}</span>
      </div>
      <div className="text-xs text-muted text-right">
        {exists ? (
          <>
            <span>{sizeBytes ? `${(sizeBytes / 1024).toFixed(1)} KB` : "-"}</span>
            {lastModified && <span className="ml-3">{new Date(lastModified).toLocaleDateString()}</span>}
          </>
        ) : (
          <span className="text-rose-500">Not found</span>
        )}
      </div>
    </div>
  );
}

function CrawlLink({ href, label }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center rounded-lg border border-line bg-paper px-3 py-2 text-sm font-bold text-ink hover:border-accent hover:text-accent transition-colors"
    >
      {label}
    </a>
  );
}

function VerificationRow({ label, configured, detail, href }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{label}</p>
        {detail && (
          href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-xs text-accent break-all hover:underline">
              {detail}
            </a>
          ) : (
            <p className="text-xs text-muted break-all">{detail}</p>
          )
        )}
      </div>
      <StatusBadge ok={configured} label={configured ? "Configured" : "Missing"} />
    </div>
  );
}

export default function SeoDashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [sitemaps, setSitemaps] = useState([]);
  const [seoHealth, setSeoHealth] = useState(null);
  const [auditHistory, setAuditHistory] = useState([]);
  const [indexNow, setIndexNow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningAudit, setRunningAudit] = useState(false);
  const [error, setError] = useState("");

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
  const crawlBase = site.url.replace(/\/$/, "");
  const latestAudit = seoHealth?.latest;
  const verification = getWebmasterVerification();

  async function loadDashboard() {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [statsData, sitemapData, healthData, historyData, indexNowData] = await Promise.all([
        fetch(`${API}/api/dashboard/stats`, { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API}/api/sitemap/status`, { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API}/api/seo/health`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API}/api/seo/health/history?limit=5`, { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API}/api/indexnow/status`, { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)),
      ]);

      if (statsData?.success) setStats(statsData.data);
      if (sitemapData?.success) setSitemaps(sitemapData.data);
      if (healthData?.success) setSeoHealth(healthData.data);
      if (historyData?.success) setAuditHistory(historyData.data || []);
      if (indexNowData) setIndexNow(indexNowData);
    } catch (err) {
      setError(err.message || "Could not load SEO dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [token]);

  async function runAudit() {
    if (!token) return;

    setRunningAudit(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/seo/health/run`, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: site.url,
          paths: ["/", "/news", "/reports", "/contents", "/sitemap.xml", "/feed.xml", "/robots.txt"],
        }),
      });
      const data = await response.json().catch(() => null);
      if (!data) throw new Error("SEO audit returned no data.");
      if (data.data) {
        setSeoHealth({
          configured: true,
          monitorEnabled: seoHealth?.monitorEnabled,
          baseUrl: data.data.baseUrl,
          status: data.data.status,
          ok: data.data.ok,
          latest: data.data,
          historyCount: (seoHealth?.historyCount || 0) + 1,
        });
      }
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Could not run SEO audit.");
    } finally {
      setRunningAudit(false);
    }
  }

  const d = stats || {};

  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb items={[{ name: "Home", url: site.url }, { name: "SEO Admin", url: `${site.url}/admin/seo` }]} />

        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-1">Admin</p>
            <h1 className="font-serif text-[28px] m-0">SEO Dashboard</h1>
          </div>
          <a
            href={`${ADMIN_URL}/admin/seo-discovery`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accent-dark transition-colors"
          >
            Full SEO CMS
          </a>
        </div>

        {loading ? (
          <p className="text-muted text-sm">Loading dashboard data...</p>
        ) : !token ? (
          <p className="text-muted text-sm">Sign in to view dashboard data.</p>
        ) : (
          <div className="space-y-8">
            {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

            <div>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
                <h2 className="font-bold text-sm uppercase tracking-widest text-ink">SEO Health</h2>
                <button
                  type="button"
                  onClick={runAudit}
                  disabled={runningAudit}
                  className="inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-accent transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {runningAudit ? "Running Audit..." : "Run SEO Audit"}
                </button>
              </div>
              <div className="grid md:grid-cols-[1.2fr_.8fr] gap-4">
                <div className="border border-line rounded-lg p-4 bg-paper">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Live Audit Status</p>
                      <p className="font-serif text-2xl text-ink">{seoHealth?.status || "unknown"}</p>
                      <p className="text-xs text-muted mt-1">Last checked: {formatDate(latestAudit?.endedAt)}</p>
                    </div>
                    <StatusBadge ok={Boolean(seoHealth?.ok)} label={seoHealth?.status === "unknown" ? "No audit yet" : undefined} />
                  </div>
                  {latestAudit?.failures?.length > 0 && (
                    <div className="mt-4 rounded-lg bg-rose-50 border border-rose-100 p-3">
                      <p className="text-xs font-bold text-rose-700 uppercase tracking-wider mb-2">Latest Failures</p>
                      <ul className="space-y-1 text-sm text-rose-700">
                        {latestAudit.failures.slice(0, 6).map((failure) => (
                          <li key={failure}>- {failure}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="border border-line rounded-lg p-4 bg-paper">
                  <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">IndexNow</p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-ink">Configuration</span>
                    <StatusBadge ok={Boolean(indexNow?.configured)} label={indexNow?.configured ? "Configured" : "Missing"} />
                  </div>
                  <p className="text-xs text-muted mt-3 break-all">Host: {indexNow?.host || "-"}</p>
                  <p className="text-xs text-muted mt-1 break-all">Key file: {indexNow?.keyLocation || "-"}</p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Crawler URLs</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <CrawlLink href={`${crawlBase}/robots.txt`} label="Robots" />
                <CrawlLink href={`${crawlBase}/sitemap.xml`} label="Sitemap" />
                <CrawlLink href={`${crawlBase}/feed.xml`} label="Feed" />
                <CrawlLink href={`${crawlBase}/news`} label="News" />
                <CrawlLink href={`${crawlBase}/reports`} label="Reports" />
              </div>
            </div>

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Webmaster Verification</h2>
              <div className="border border-line rounded-lg px-4 py-3 bg-paper">
                <VerificationRow
                  label="Google Search Console"
                  configured={verification.configured.google}
                  detail={verification.googleFile || (verification.google ? "Meta tag configured" : "")}
                  href={verification.googleFile ? `${crawlBase}/${verification.googleFile}` : undefined}
                />
                <VerificationRow
                  label="Bing Webmaster Tools"
                  configured={verification.configured.bing}
                  detail={verification.bing ? "Meta tag and BingSiteAuth.xml available" : ""}
                  href={verification.bing ? `${crawlBase}/BingSiteAuth.xml` : undefined}
                />
                <VerificationRow
                  label="Yandex Webmaster"
                  configured={verification.configured.yandex}
                  detail={verification.yandexFile || (verification.yandex ? "Meta tag configured" : "")}
                  href={verification.yandexFile ? `${crawlBase}/${verification.yandexFile}` : undefined}
                />
                <VerificationRow
                  label="Baidu Webmaster"
                  configured={verification.configured.baidu}
                  detail={verification.baidu ? "Meta tag configured" : ""}
                />
                <VerificationRow
                  label="Pinterest"
                  configured={verification.configured.pinterest}
                  detail={verification.pinterest ? "Meta tag configured" : ""}
                />
              </div>
            </div>

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Content Overview</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Reports" value={d.reports?.total} sub={`${d.reports?.views?.toLocaleString() || 0} views`} />
                <StatCard label="News" value={d.news?.total} sub={`${d.news?.views?.toLocaleString() || 0} views`} />
                <StatCard label="SEO Content" value={d.content?.total} />
                <StatCard label="Today Views" value={d.todayViews?.toLocaleString()} accent />
              </div>
            </div>

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Engagement</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Comments" value={d.comments?.total} sub={`${d.comments?.pending || 0} pending`} />
                <StatCard label="Newsletter" value={d.newsletter?.subscribed} sub="subscribers" />
                <StatCard label="Media Assets" value={d.media?.total} />
                <StatCard label="Users" value={(d.users?.admins || 0) + (d.users?.authors || 0) + (d.users?.readers || 0)} sub={`${d.users?.authors || 0} authors`} />
              </div>
            </div>

            {d.reports?.trending?.length > 0 && (
              <div>
                <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Top Reports</h2>
                <div className="border border-line rounded-lg divide-y divide-line">
                  {d.reports.trending.map((report, index) => (
                    <div key={report.slug || index} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-muted font-bold w-5 shrink-0">#{index + 1}</span>
                        <Link href={`/reports/${report.slug}`} className="font-bold text-ink hover:text-accent transition-colors truncate">
                          {report.title}
                        </Link>
                      </div>
                      <span className="text-muted shrink-0 ml-4">{report.views?.toLocaleString()} views</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Sitemap Files</h2>
              <div className="border border-line rounded-lg px-4 py-3 bg-paper">
                {sitemaps.length > 0 ? sitemaps.map((file) => <FileRow key={file.file} {...file} />) : <p className="text-sm text-muted">No sitemap data available.</p>}
              </div>
            </div>

            <div>
              <h2 className="font-bold text-sm uppercase tracking-widest text-ink mb-3">Audit History</h2>
              <div className="border border-line rounded-lg divide-y divide-line bg-paper">
                {auditHistory.length > 0 ? (
                  auditHistory.map((audit) => (
                    <div key={audit.id} className="grid md:grid-cols-[1fr_auto_auto] gap-2 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-bold text-ink truncate">{audit.baseUrl}</p>
                        <p className="text-xs text-muted">{formatDate(audit.endedAt)}</p>
                      </div>
                      <span className="text-muted">{audit.durationMs} ms</span>
                      <StatusBadge ok={audit.ok} label={`${audit.failureCount || 0} failures`} />
                    </div>
                  ))
                ) : (
                  <p className="px-4 py-3 text-sm text-muted">No audit history available.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
