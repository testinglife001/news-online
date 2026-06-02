import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, CalendarDays, FileSearch, Newspaper, Search } from "lucide-react";
import { base_url } from "../config/config";
import { CMSPublicNavigation } from "../components/cms/CMSPublicPreview";

const fallbackImage =
  "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80";

const formatDate = (value) => {
  if (!value) return "Recent";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
};

const articleHref = (item) => `/${item.source === "News" ? "news" : "reports"}/${item.slug}`;

function ArchiveCard({ item, featured = false }) {
  const image = item.heroImage?.url || item.inlineImages?.[0]?.url || fallbackImage;
  const category = item.category?.name || "General";

  return (
    <Link
      to={articleHref(item)}
      className={[
        "group overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-xl shadow-slate-950/20 transition duration-300 hover:-translate-y-1 hover:border-amber-200/40 hover:bg-slate-900",
        featured ? "md:grid md:grid-cols-[1.1fr_0.9fr]" : "",
      ].join(" ")}
    >
      <div className="relative overflow-hidden">
        <img src={image} alt={item.heroImage?.alt || item.title} className={featured ? "h-80 w-full object-cover" : "h-48 w-full object-cover"} />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-200 backdrop-blur">
          {item.source || "Story"}
        </span>
      </div>
      <div className={featured ? "p-6 md:p-8" : "p-5"}>
        <p className="inline-flex rounded-full border border-amber-200/30 bg-amber-200/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-100">
          {category}
        </p>
        <h2 className={featured ? "mt-4 font-news-serif text-3xl text-white md:text-5xl" : "mt-3 font-news-serif text-2xl text-white"}>
          {item.title}
        </h2>
        <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-300">{item.summary || item.subtitle || "Read the full story."}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
          <CalendarDays size={14} />
          <span>{formatDate(item.publishedAt || item.createdAt)}</span>
          <span className="h-1 w-1 rounded-full bg-slate-600" />
          <span>{item.readingTime || 3} min</span>
          {!!item.views && (
            <>
              <span className="h-1 w-1 rounded-full bg-slate-600" />
              <span>{Number(item.views).toLocaleString()} views</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function PublicArchivePage({ mode = "category" }) {
  const { slug } = useParams();
  const location = useLocation();
  const query = new URLSearchParams(location.search).get("q") || "";
  const [data, setData] = useState(null);
  const [navConfig, setNavConfig] = useState(null);
  const [searchTerm, setSearchTerm] = useState(query);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const endpoint = useMemo(() => {
    if (mode === "search") return `${base_url}/api/public/search?q=${encodeURIComponent(query)}`;
    return `${base_url}/api/public/${mode}/${slug}`;
  }, [mode, query, slug]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");

    Promise.allSettled([
      axios.get(endpoint),
      axios.get(`${base_url}/api/cms/navigation/public?location=header`),
    ])
      .then(([archiveRes, navRes]) => {
        if (!mounted) return;
        if (archiveRes.status !== "fulfilled") {
          setError(archiveRes.reason?.response?.data?.message || "Archive not found.");
          setData(null);
          return;
        }
        setData(archiveRes.value.data);
        setNavConfig(navRes.status === "fulfilled" ? navRes.value.data : null);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.response?.data?.message || "Failed to load public archive.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [endpoint]);

  useEffect(() => {
    setSearchTerm(query);
  }, [query]);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = searchTerm.trim();
    if (!value) return;
    window.location.assign(`/search?q=${encodeURIComponent(value)}`);
  };

  const items = data?.items || [];
  const title = mode === "search" ? (query ? `Search results for "${query}"` : "Search") : data?.title || slug;
  const reportCount = items.filter((item) => item.source === "Report").length;
  const newsCount = items.filter((item) => item.source === "News").length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-news-sans">
      <CMSPublicNavigation config={navConfig} />

      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(56,189,248,0.12),transparent_30%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 md:px-6 lg:py-16">
          <Link to="/portal" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-200 hover:border-amber-200/50 hover:text-amber-100">
            <ArrowLeft size={14} />
            Back to Portal
          </Link>
          <p className="mt-8 text-xs font-black uppercase tracking-[0.3em] text-amber-200">
            {mode === "search" ? "Public Search" : `${mode} archive`}
          </p>
          <h1 className="mt-3 max-w-5xl font-news-serif text-4xl font-black leading-tight text-white md:text-6xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            Browse published reports and news connected to this public CMS route.
          </p>

          <form onSubmit={submitSearch} className="mt-8 flex max-w-2xl flex-col gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-3 shadow-2xl shadow-slate-950/20 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-slate-950/60 px-4 py-3">
              <Search size={18} className="text-slate-500" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search reports and news"
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-white outline-none placeholder:text-slate-500"
              />
            </div>
            <button type="submit" className="rounded-2xl bg-amber-200 px-5 py-3 text-xs font-black uppercase tracking-widest text-slate-950">
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">Total Results</p>
            <p className="mt-2 text-3xl font-black text-white">{items.length}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">Reports</p>
            <p className="mt-2 text-3xl font-black text-white">{reportCount}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">News</p>
            <p className="mt-2 text-3xl font-black text-white">{newsCount}</p>
          </div>
        </div>

        {loading && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-sm font-semibold text-slate-300">
            Loading public archive...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl border border-rose-200/20 bg-rose-400/10 p-8 text-rose-100">
            <p className="font-news-serif text-3xl">Archive unavailable</p>
            <p className="mt-2 text-sm text-rose-100/80">{error}</p>
          </div>
        )}

        {!loading && !error && !items.length && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <FileSearch className="mx-auto text-slate-500" size={42} />
            <h2 className="mt-4 font-news-serif text-3xl text-white">No published content found</h2>
            <p className="mt-2 text-slate-400">Try another search term or publish matching reports/news from the dashboard.</p>
          </div>
        )}

        {!loading && !error && !!items.length && (
          <div className="space-y-6">
            <ArchiveCard item={items[0]} featured />
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {items.slice(1).map((item) => (
                <ArchiveCard key={`${item.source}-${item._id}`} item={item} />
              ))}
            </div>
          </div>
        )}

        {!loading && !error && !!items.length && (
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.26em] text-slate-500">
              <Newspaper size={16} />
              Public Browsing Flow
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              These cards link to public report/news detail pages by slug. CMS navigation, homepage sections, archive pages, search pages, and article detail pages now share the same browsing path.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
