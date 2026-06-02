import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { base_url } from "../config/config";
import {
  CMSPublicNavigation,
  CMSHomeSections,
  normalizeCmsContent,
} from "../components/cms/CMSPublicPreview";

const VIDEO_SOURCE = "https://www.w3schools.com/howto/rain.mp4";

const FALLBACK_CATEGORIES = [
  {
    _id: "cat-politics",
    name: "Politics",
    slug: "politics",
    subcategories: [
      { _id: "sub-policy", name: "Policy", slug: "policy" },
      { _id: "sub-election", name: "Election", slug: "election" },
      { _id: "sub-diplomacy", name: "Diplomacy", slug: "diplomacy" },
    ],
  },
  {
    _id: "cat-tech",
    name: "Tech",
    slug: "tech",
    subcategories: [
      { _id: "sub-ai", name: "AI", slug: "ai" },
      { _id: "sub-startup", name: "Startups", slug: "startups" },
      { _id: "sub-cyber", name: "Cybersecurity", slug: "cybersecurity" },
    ],
  },
  {
    _id: "cat-lifestyle",
    name: "Lifestyle",
    slug: "lifestyle",
    subcategories: [
      { _id: "sub-culture", name: "Culture", slug: "culture" },
      { _id: "sub-travel", name: "Travel", slug: "travel" },
      { _id: "sub-health", name: "Health", slug: "health" },
    ],
  },
];

const FALLBACK_TAGS = [
  { _id: "tag-1", name: "World Affairs", slug: "world-affairs" },
  { _id: "tag-2", name: "Economy", slug: "economy" },
  { _id: "tag-3", name: "Elections", slug: "elections" },
  { _id: "tag-4", name: "Innovation", slug: "innovation" },
  { _id: "tag-5", name: "Climate", slug: "climate" },
  { _id: "tag-6", name: "Public Policy", slug: "public-policy" },
];

const FALLBACK_ARTICLES = [
  {
    _id: "story-1",
    slug: "story-of-day-1",
    title: "Inside the New Era of Public Interest Journalism",
    summary:
      "Editorial teams are balancing speed and depth with data-led reporting models built for mobile-first readers.",
    category: "Politics",
    readingTime: 6,
    relatedStories: [
      { title: "How independent desks are scaling verification teams", slug: "desk-verification" },
    ],
    isBreaking: true,
    isTopStory: true,
    views: 18420,
    image:
      "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-20T10:30:00.000Z",
  },
  {
    _id: "story-2",
    slug: "city-tech",
    title: "City Labs Use AI Forecasting to Reduce Flood Risk",
    summary:
      "Municipal planners are combining satellite imagery and local sensor networks for faster response systems.",
    category: "Tech",
    readingTime: 5,
    relatedStories: [{ title: "Data trust frameworks for civic infrastructure", slug: "data-trust" }],
    isBreaking: false,
    isTopStory: true,
    views: 13020,
    image:
      "https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-19T09:10:00.000Z",
  },
  {
    _id: "story-3",
    slug: "culture-weekend",
    title: "Cultural Weekends Are Reviving Neighborhood Economies",
    summary: "Local festivals and micro-grants are driving growth for independent retailers and artists.",
    category: "Lifestyle",
    readingTime: 4,
    relatedStories: [{ title: "Food districts as urban anchors", slug: "food-districts" }],
    isBreaking: false,
    isTopStory: false,
    views: 9820,
    image:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-18T14:10:00.000Z",
  },
  {
    _id: "story-4",
    slug: "security-brief",
    title: "Cross-Border Cyber Rules Enter a New Compliance Phase",
    summary:
      "Regulators have issued updated deadlines and baseline controls for critical digital infrastructure.",
    category: "Tech",
    readingTime: 7,
    relatedStories: [{ title: "Enterprise SOC staffing in 2026", slug: "soc-staffing" }],
    isBreaking: true,
    isTopStory: false,
    views: 16100,
    image:
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-21T11:40:00.000Z",
  },
  {
    _id: "story-5",
    slug: "diplomacy-notebook",
    title: "Regional Diplomacy Talks Return With a Trade-First Agenda",
    summary: "Negotiators are prioritizing logistics corridors and customs interoperability to reduce bottlenecks.",
    category: "Politics",
    readingTime: 5,
    relatedStories: [{ title: "Shipping lane reforms explained", slug: "shipping-reforms" }],
    isBreaking: false,
    isTopStory: false,
    views: 11200,
    image:
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-17T16:00:00.000Z",
  },
  {
    _id: "story-6",
    slug: "health-signal",
    title: "Preventive Health Programs Report Strong Community Outcomes",
    summary:
      "Early screening adoption rose sharply where local clinics combined outreach with digital appointment support.",
    category: "Lifestyle",
    readingTime: 4,
    relatedStories: [{ title: "Community health data ethics", slug: "health-ethics" }],
    isBreaking: false,
    isTopStory: false,
    views: 9100,
    image:
      "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
    publishedAt: "2026-05-16T07:00:00.000Z",
  },
];

const FALLBACK_BREAKING = [
  { _id: "b-1", title: "Live: Election commission confirms final turnout data", slug: "turnout-data" },
  { _id: "b-2", title: "Markets react to regional trade corridor announcement", slug: "trade-corridor" },
  { _id: "b-3", title: "Emergency weather advisory issued for coastal districts", slug: "coastal-advisory" },
];

const normalizeReport = (report, index) => {
  if (!report) return null;

  const categoryName =
    typeof report.category === "object" && report.category?.name
      ? report.category.name
      : report.category || "General";

  const summaryText = report.summary || report.subtitle || "Full story available in the report details.";
  const relatedStories =
    Array.isArray(report.relatedStories) && report.relatedStories.length
      ? report.relatedStories
      : [{ title: "Editorial follow-up pending", slug: "editorial-follow-up" }];

  return {
    _id: report._id || `report-${index}`,
    refType: report.refType || report.kind || "Report",
    slug: report.slug || `report-${index}`,
    title: report.title || "Untitled Story",
    summary: summaryText,
    category: categoryName,
    categoryId: typeof report.category === "object" ? report.category?._id : report.category,
    subCategoryId: typeof report.subCategory === "object" ? report.subCategory?._id : report.subCategory,
    tags: Array.isArray(report.tags) ? report.tags.map((tag) => (typeof tag === "object" ? tag._id || tag.name : tag)) : [],
    readingTime: report.readingTime || 4,
    relatedStories,
    isBreaking: Boolean(report.isBreaking),
    isTopStory: Boolean(report.isTopStory || index < 3),
    views: Number(report.views || 0),
    image:
      report.heroImage?.url ||
      report.inlineImages?.[0]?.url ||
      "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80",
    publishedAt: report.publishedAt || report.createdAt || new Date().toISOString(),
  };
};

const Portal = () => {
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [articles, setArticles] = useState([]);
  const [breakingNews, setBreakingNews] = useState([]);
  const [navConfig, setNavConfig] = useState(null);
  const [homeConfig, setHomeConfig] = useState(null);
  const [siteState, setSiteState] = useState({ loading: true, warning: "" });
  const [heroIndex, setHeroIndex] = useState(0);
  const [quickIndex, setQuickIndex] = useState(0);
  const [belowHorizontalIndex, setBelowHorizontalIndex] = useState(0);
  const [belowVerticalIndex, setBelowVerticalIndex] = useState(0);

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        const [catRes, subRes, tagRes, reportRes, newsRes, breakingRes, navRes, homeRes] = await Promise.allSettled([
          axios.get(`${base_url}/api/categories/public`),
          axios.get(`${base_url}/api/subcategories/all`),
          axios.get(`${base_url}/api/tags/all`),
          axios.get(`${base_url}/api/reports/approved`),
          axios.get(`${base_url}/api/news/public`),
          axios.get(`${base_url}/api/breaking`),
          axios.get(`${base_url}/api/cms/navigation/public?location=header`),
          axios.get(`${base_url}/api/cms/home/public`),
        ]);

        const categoryList = catRes.status === "fulfilled" ? catRes.value.data || [] : [];
        const subCategoryList = subRes.status === "fulfilled" ? subRes.value.data || [] : [];
        const tagList = tagRes.status === "fulfilled" ? tagRes.value.data || [] : [];
        const reportList = reportRes.status === "fulfilled" ? reportRes.value.data || [] : [];
        const newsList = newsRes.status === "fulfilled" ? newsRes.value.data || [] : [];
        const breakingList = breakingRes.status === "fulfilled" ? breakingRes.value.data || [] : [];
        const publishedNav = navRes.status === "fulfilled" ? navRes.value.data || null : null;
        const publishedHome = homeRes.status === "fulfilled" ? homeRes.value.data || null : null;
        const failedCms = navRes.status === "rejected" || homeRes.status === "rejected";

        const subMap = subCategoryList.reduce((acc, sub) => {
          const key = String(sub?.category?._id || sub?.category || "");
          if (!key) return acc;
          if (!acc[key]) acc[key] = [];
          acc[key].push({
            _id: sub._id,
            name: sub.name,
            slug: sub.slug,
          });
          return acc;
        }, {});

        const mergedCategories = (categoryList.length ? categoryList : FALLBACK_CATEGORIES).map((cat) => ({
          _id: cat._id || cat.slug || cat.name,
          name: cat.name,
          slug: cat.slug,
          subcategories:
            subMap[String(cat._id)] && subMap[String(cat._id)].length
              ? subMap[String(cat._id)]
              : cat.subcategories || [],
        }));

        const mergedArticles = [
          ...reportList.map((item, index) => normalizeReport({ ...item, refType: "Report" }, index)),
          ...newsList.map((item, index) => normalizeReport({ ...item, refType: "News" }, reportList.length + index)),
        ].filter(Boolean);
        const articleData = mergedArticles.length ? mergedArticles : FALLBACK_ARTICLES;

        const mergedBreaking = breakingList.length
          ? breakingList.map((item, idx) => ({
              _id: item._id || `breaking-${idx}`,
              title: item.title || "Live update in progress",
              slug: item.slug || `live-${idx}`,
            }))
          : articleData.filter((item) => item.isBreaking).slice(0, 6).map((item) => ({
              _id: `derived-${item._id}`,
              title: item.title,
              slug: item.slug,
            }));

        if (!mounted) return;
        setCategories(mergedCategories.length ? mergedCategories : FALLBACK_CATEGORIES);
        setTags(tagList.length ? tagList : FALLBACK_TAGS);
        setArticles(articleData);
        setBreakingNews(mergedBreaking.length ? mergedBreaking : FALLBACK_BREAKING);
        setNavConfig(publishedNav);
        setHomeConfig(publishedHome);
        setSiteState({
          loading: false,
          warning: failedCms ? "Public CMS settings are temporarily unavailable. Fallback content is being shown." : "",
        });
      } catch {
        if (!mounted) return;
        setCategories(FALLBACK_CATEGORIES);
        setTags(FALLBACK_TAGS);
        setArticles(FALLBACK_ARTICLES);
        setBreakingNews(FALLBACK_BREAKING);
        setNavConfig(null);
        setHomeConfig(null);
        setSiteState({
          loading: false,
          warning: "Public content API is temporarily unavailable. Fallback homepage content is being shown.",
        });
      }
    };

    fetchData();

    return () => {
      mounted = false;
    };
  }, []);

  const topStories = useMemo(() => {
    const stories = articles.filter((item) => item.isTopStory);
    return (stories.length ? stories : articles).slice(0, 6);
  }, [articles]);

  const quickBites = useMemo(() => articles.slice(0, 8), [articles]);
  const galleryStories = useMemo(() => articles.slice(0, 5), [articles]);
  const trendingStories = useMemo(() => {
    return [...articles]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 6);
  }, [articles]);
  const editorsChoice = useMemo(() => articles.slice(2, 7), [articles]);

  useEffect(() => {
    if (!topStories.length) return undefined;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % topStories.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [topStories]);

  useEffect(() => {
    if (!quickBites.length) return undefined;
    const timer = setInterval(() => {
      setQuickIndex((prev) => (prev + 1) % quickBites.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [quickBites]);

  useEffect(() => {
    if (!galleryStories.length) return undefined;
    const timer = setInterval(() => {
      setBelowHorizontalIndex((prev) => (prev + 1) % galleryStories.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [galleryStories]);

  useEffect(() => {
    if (!quickBites.length) return undefined;
    const timer = setInterval(() => {
      setBelowVerticalIndex((prev) => (prev + 1) % quickBites.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [quickBites]);

  const marqueeItems = useMemo(() => [...breakingNews, ...breakingNews], [breakingNews]);
  const heroStory = topStories[heroIndex] || FALLBACK_ARTICLES[0];
  const belowStory = galleryStories[belowHorizontalIndex] || FALLBACK_ARTICLES[1];
  const navItems = useMemo(() => {
    const cmsItems = (navConfig?.items || []).filter((item) => item.visible !== false);
    if (cmsItems.length) return cmsItems.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    return categories.map((category, index) => ({
      _id: category._id,
      label: category.name,
      type: "category",
      category,
      order: index,
      visible: true,
      children: (category.subcategories || []).map((sub) => ({
        _id: sub._id,
        label: sub.name,
        type: "subcategory",
        subCategory: sub,
        visible: true,
      })),
    }));
  }, [categories, navConfig]);

  const cmsSections = useMemo(() => {
    const sections = (homeConfig?.sections || [])
      .filter((section) => section.isActive !== false)
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    return sections;
  }, [homeConfig]);
  const hasCmsHome = cmsSections.length > 0;
  const cmsContentPool = useMemo(
    () => ({
      articles: articles.map(normalizeCmsContent),
      breakingNews,
    }),
    [articles, breakingNews]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-news-sans">
      <CMSPublicNavigation config={{ ...(navConfig || {}), items: navItems }} />

      {(siteState.loading || siteState.warning) && (
        <div className="border-b border-white/10 bg-slate-900 px-4 py-3 text-center text-xs font-semibold text-slate-300">
          {siteState.loading ? "Loading live CMS layout and latest stories..." : siteState.warning}
        </div>
      )}

      <section className="sticky top-[73px] z-40 border-b border-t border-amber-300/40 bg-amber-500/95 text-slate-950">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 md:px-6">
          <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-amber-300">
            Breaking
          </span>
          <div className="relative overflow-hidden">
            <ul className="flex w-max items-center gap-8 whitespace-nowrap text-sm font-semibold animate-marquee">
              {marqueeItems.map((item, idx) => (
                <li key={`${item._id}-${idx}`} className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-700" />
                  <span>{item.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {!hasCmsHome && (
      <section className="relative overflow-hidden border-b border-white/10">
        <video
          className="absolute inset-0 h-full w-full object-cover opacity-40"
          autoPlay
          muted
          loop
          playsInline
        >
          <source src={VIDEO_SOURCE} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[12px]" />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 py-12 md:px-6 lg:grid-cols-12 lg:py-16">
          <article className="rounded-2xl border border-white/15 bg-slate-900/45 p-6 shadow-2xl lg:col-span-8">
            <p className="mb-3 text-xs uppercase tracking-[0.24em] text-amber-200">Story Of The Day</p>
            <span className="inline-flex rounded-full border border-amber-200/60 bg-amber-200/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-100">
              {heroStory.category}
            </span>
            <h1 className="mt-4 font-news-serif text-3xl leading-tight text-white md:text-5xl">{heroStory.title}</h1>
            <p className="mt-4 max-w-2xl text-sm text-slate-200 md:text-base">{heroStory.summary}</p>
            <div className="mt-6 flex items-center gap-3 text-xs uppercase tracking-widest text-slate-300">
              <span>{heroStory.readingTime} Min Read</span>
              <span className="h-1 w-1 rounded-full bg-slate-400" />
              <span>{new Date(heroStory.publishedAt).toLocaleDateString()}</span>
            </div>
            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHeroIndex((prev) => (prev - 1 + topStories.length) % topStories.length)}
                className="rounded-full border border-slate-300/40 px-3 py-2 text-xs text-slate-100 transition hover:border-amber-300 hover:text-amber-200"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setHeroIndex((prev) => (prev + 1) % topStories.length)}
                className="rounded-full border border-slate-300/40 px-3 py-2 text-xs text-slate-100 transition hover:border-amber-300 hover:text-amber-200"
              >
                Next
              </button>
            </div>
          </article>

          <aside className="rounded-2xl border border-white/15 bg-slate-900/65 p-4 shadow-xl lg:col-span-4">
            <p className="mb-3 text-xs uppercase tracking-[0.24em] text-amber-200">Quick Bites</p>
            <div className="relative h-[320px] overflow-hidden">
              <ul
                className="transition-transform duration-700"
                style={{ transform: `translateY(-${quickIndex * 80}px)` }}
              >
                {quickBites.map((item) => (
                  <li key={item._id} className="mb-3 rounded-xl border border-white/10 bg-slate-800/80 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-amber-200">{item.category}</p>
                    <p className="mt-1 line-clamp-2 text-sm font-medium text-white">{item.title}</p>
                    <p className="mt-2 text-[11px] text-slate-300">{item.readingTime} min read</p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
      )}

      {!hasCmsHome && (
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-10 md:px-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/15 bg-slate-900/60 p-4 shadow-xl">
          <p className="mb-2 text-xs uppercase tracking-[0.22em] text-amber-200">Featured Galleries</p>
          <div className="relative overflow-hidden rounded-xl border border-white/10">
            <img src={belowStory.image} alt={belowStory.title} className="h-56 w-full object-cover md:h-64" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-0 p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-amber-100">{belowStory.category}</p>
              <h2 className="mt-2 font-news-serif text-2xl text-white">{belowStory.title}</h2>
            </div>
            <div className="absolute right-3 top-3 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setBelowHorizontalIndex((prev) => (prev - 1 + galleryStories.length) % galleryStories.length)
                }
                className="rounded-full border border-white/40 bg-slate-900/70 px-2 py-1 text-xs"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setBelowHorizontalIndex((prev) => (prev + 1) % galleryStories.length)}
                className="rounded-full border border-white/40 bg-slate-900/70 px-2 py-1 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-2xl border border-white/15 bg-slate-900/60 p-4 shadow-xl">
          <p className="mb-2 text-xs uppercase tracking-[0.22em] text-amber-200">Vertical Slideshow</p>
          <div className="relative h-64 overflow-hidden rounded-xl border border-white/10 bg-slate-900/50">
            <ul
              className="space-y-2 p-3 transition-transform duration-700"
              style={{ transform: `translateY(-${belowVerticalIndex * 86}px)` }}
            >
              {quickBites.map((item) => (
                <li key={`below-${item._id}`} className="rounded-lg border border-white/10 bg-slate-800/90 p-3">
                  <p className="line-clamp-2 text-sm text-white">{item.title}</p>
                  <p className="mt-2 text-[11px] uppercase tracking-widest text-slate-300">{item.readingTime} Min</p>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>
      )}

      {cmsSections.length > 0 && (
        <CMSHomeSections config={homeConfig} contentPool={cmsContentPool} />
      )}

      {!hasCmsHome && (
      <>
      {/* === RELATED NEWS & REPORTS + CATEGORIES ROW === */}
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <h2 className="font-news-serif text-2xl text-white">More From Our Network</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Columns with rows - News focus */}
          <div className="lg:col-span-7">
            <p className="mb-3 text-xs uppercase tracking-[0.22em] text-amber-200">News · In-Depth</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {articles.filter((a) => a.refType !== "Report").slice(0, 4).map((item) => (
                <article key={item._id} className="rounded-xl border border-white/10 bg-slate-900/60 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <span className="inline-block rounded-full bg-amber-200/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-amber-100">News</span>
                  <h4 className="mt-2 line-clamp-2 text-sm font-semibold text-white">{item.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{item.summary}</p>
                </article>
              ))}
            </div>
          </div>
          {/* Rows with columns - Report focus */}
          <div className="lg:col-span-5">
            <p className="mb-3 text-xs uppercase tracking-[0.22em] text-amber-200">Reports · Analysis</p>
            <div className="flex flex-col gap-3">
              {articles.filter((a) => a.refType === "Report").slice(0, 3).map((item) => (
                <article key={item._id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-3 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <span className="shrink-0 rounded-full bg-amber-300/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">R</span>
                  <div className="min-w-0">
                    <h4 className="line-clamp-1 text-sm font-semibold text-white">{item.title}</h4>
                    <p className="line-clamp-1 text-xs text-slate-400">{item.category} · {item.readingTime} min</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === CATEGORIES GRID: Rows with columns === */}
      <section className="mx-auto max-w-7xl px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-sky-400" />
          <h2 className="font-news-serif text-2xl text-white">Categories</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <div key={cat._id} className="rounded-xl border border-white/10 bg-slate-900/50 p-4 transition hover:border-amber-300/40 hover:bg-slate-800/60">
              <p className="text-sm font-bold text-white">{cat.name}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(cat.subcategories || []).slice(0, 4).map((sub) => (
                  <span key={sub._id} className="rounded-full border border-slate-600/50 px-2 py-0.5 text-[10px] text-slate-300">{sub.name}</span>
                ))}
                {(cat.subcategories?.length || 0) > 4 && (
                  <span className="text-[10px] text-amber-300">+{cat.subcategories.length - 4} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* === MAIN FEED: 12-column grid === */}
      <main className="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-4 pb-16 md:px-6">
        <aside className="col-span-12 space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-white/10 bg-slate-900/50 p-4">
            <p className="mb-3 font-news-serif text-lg text-white">Editor&apos;s Choice</p>
            <ul className="space-y-3">
              {editorsChoice.slice(0, 4).map((item) => (
                <li key={`editor-${item._id}`} className="rounded-lg border border-white/10 bg-slate-800/70 p-2">
                  <p className="line-clamp-2 text-sm text-slate-100">{item.title}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-900/50 p-4">
            <p className="mb-2 text-xs uppercase tracking-[0.2em] text-slate-300">Social</p>
            <ul className="space-y-2 text-sm text-slate-200">
              <li>@newsdesk-live</li>
              <li>@globalbriefing</li>
              <li>@magpulse</li>
            </ul>
          </div>
        </aside>

        <section className="col-span-12 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-news-serif text-2xl text-white md:text-3xl">Main Feed</h2>
            <span className="rounded-full border border-amber-200/40 px-3 py-1 text-[11px] uppercase tracking-widest text-amber-100">
              12-Column 8/4 Layout
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {articles.map((item, index) => (
              <article
                key={item._id}
                className={`group relative overflow-hidden rounded-xl border border-white/10 bg-slate-900/65 p-4 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/60 ${
                  index === 0 ? "sm:col-span-2" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex rounded-full border border-amber-300/60 bg-amber-200/10 px-2 py-1 text-[10px] uppercase tracking-widest text-amber-100">
                    {item.category}
                  </span>
                  <span className={`text-[10px] uppercase tracking-wider ${item.refType === "Report" ? "text-amber-300" : "text-sky-300"}`}>
                    {item.refType || "News"}
                  </span>
                </div>
                <h3 className={`mt-3 text-white ${index === 0 ? "font-news-serif text-2xl" : "font-news-serif text-xl"}`}>
                  {item.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-slate-300">{item.summary}</p>
                <div className="mt-4 text-[11px] uppercase tracking-widest text-slate-400">
                  Time To Read: {item.readingTime} Min
                </div>
                <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-4 rounded-lg border border-amber-200/30 bg-slate-950/95 p-3 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-amber-200">Related Story</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-200">{item.relatedStories?.[0]?.title}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="col-span-12 lg:col-span-4">
          <div className="sticky top-32 space-y-5">
            {/* Categories & Subcategories */}
            <section className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h3 className="font-news-serif text-xl text-white border-b border-white/10 pb-2">Categories</h3>
              <ul className="mt-3 space-y-2">
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat._id}>
                    <div className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-800/60 transition">
                      <span className="text-sm text-slate-200">{cat.name}</span>
                      {cat.subcategories?.length > 0 && (
                        <span className="text-[10px] text-slate-500">{cat.subcategories.length}</span>
                      )}
                    </div>
                    {cat.subcategories?.length > 0 && (
                      <div className="ml-3 flex flex-wrap gap-1 pb-1">
                        {cat.subcategories.slice(0, 3).map((sub) => (
                          <span key={sub._id} className="text-[10px] text-slate-400 hover:text-amber-200 cursor-pointer">
                            {sub.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h3 className="font-news-serif text-xl text-white">Trending Now</h3>
              <ol className="mt-3 space-y-3">
                {trendingStories.map((item, idx) => (
                  <li key={`trend-${item._id}`} className="flex gap-3 border-b border-white/10 pb-3 last:border-b-0">
                    <span className="text-lg font-semibold text-amber-200">{String(idx + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="line-clamp-2 text-sm text-slate-100">{item.title}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">{item.views} Views</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Related News */}
            <section className="rounded-xl border border-sky-500/20 bg-sky-900/20 p-4">
              <h3 className="font-news-serif text-lg text-sky-200 border-b border-sky-500/20 pb-2">Related News</h3>
              <ul className="mt-3 space-y-2">
                {articles.filter((a) => a.refType !== "Report").slice(0, 4).map((item) => (
                  <li key={item._id} className="flex gap-2 items-start">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-400" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs text-slate-200">{item.title}</p>
                      <p className="text-[10px] text-sky-300">{item.category}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Related Reports */}
            <section className="rounded-xl border border-amber-500/20 bg-amber-900/20 p-4">
              <h3 className="font-news-serif text-lg text-amber-200 border-b border-amber-500/20 pb-2">Related Reports</h3>
              <ul className="mt-3 space-y-2">
                {articles.filter((a) => a.refType === "Report").slice(0, 4).map((item) => (
                  <li key={item._id} className="flex gap-2 items-start">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs text-slate-200">{item.title}</p>
                      <p className="text-[10px] text-amber-300">{item.readingTime} min read</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Popular Tags */}
            <section className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h3 className="font-news-serif text-xl text-white">Popular Tags</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li key={tag._id}>
                    <button
                      type="button"
                      className="rounded-full border border-slate-300/40 px-3 py-1 text-xs text-slate-200 transition hover:border-amber-300 hover:bg-amber-200/15 hover:text-amber-100"
                    >
                      {tag.name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h3 className="font-news-serif text-xl text-white">Newsletter</h3>
              <form className="mt-3 space-y-3">
                <input
                  type="email"
                  placeholder="Email address"
                  className="w-full rounded-lg border border-slate-300/30 bg-slate-950/50 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-400 focus:border-amber-300"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg border border-amber-300/60 bg-amber-300/90 px-3 py-2 text-sm font-semibold uppercase tracking-wider text-slate-950 transition hover:bg-amber-200"
                >
                  Join Daily Brief
                </button>
              </form>
            </section>
          </div>
        </aside>
      </main>
      </>
      )}

      <div className="pointer-events-none fixed bottom-7 right-5 z-40 h-24 w-24 animate-spin-slow rounded-full border border-amber-300/70 bg-slate-900/70 shadow-[0_0_40px_rgba(251,191,36,0.35)]">
        <div className="absolute inset-3 animate-float rounded-full border border-amber-200/50 bg-amber-200/10" />
        <div className="absolute inset-0 flex items-center justify-center font-news-serif text-xs uppercase tracking-[0.2em] text-amber-100">
          Live
        </div>
      </div>
    </div>
  );
};

export default Portal;
