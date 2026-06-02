import SitemapStatus from "../components/SitemapStatus";

export default function SitemapDashboard({ files = [] }) {
  return (
    <main className="p-6">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Sitemap Dashboard</h1>
      <SitemapStatus files={files} />
    </main>
  );
}
