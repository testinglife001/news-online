import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { base_url } from "../config/config";

const FALLBACK_CATEGORIES = [
  { _id: "cat-pol", name: "Politics", slug: "politics", subcategories: [{ _id: "sub-pol-1", name: "Policy" }, { _id: "sub-pol-2", name: "Election" }] },
  { _id: "cat-tech", name: "Technology", slug: "tech", subcategories: [{ _id: "sub-tech-1", name: "AI" }, { _id: "sub-tech-2", name: "Startups" }] },
  { _id: "cat-life", name: "Lifestyle", slug: "lifestyle", subcategories: [{ _id: "sub-life-1", name: "Culture" }, { _id: "sub-life-2", name: "Travel" }] },
  { _id: "cat-biz", name: "Business", slug: "business", subcategories: [{ _id: "sub-biz-1", name: "Markets" }, { _id: "sub-biz-2", name: "Economy" }] },
];

const FALLBACK_TAGS = [
  { _id: "t1", name: "Innovation" }, { _id: "t2", name: "Climate" }, { _id: "t3", name: "World Affairs" },
  { _id: "t4", name: "Public Policy" }, { _id: "t5", name: "Economy" }, { _id: "t6", name: "Elections" },
];

const FALLBACK_STORIES = [
  { _id: "s1", title: "The New Frontier of Investigative Reporting", summary: "Deep-dive methodology reshaping modern journalism.", category: "Politics", readingTime: 8, views: 15200, publishedAt: "2026-05-20T10:00:00Z", refType: "Report" },
  { _id: "s2", title: "How AI Is Transforming Newsroom Operations", summary: "From transcription to fact-checking, AI tools are becoming indispensable.", category: "Technology", readingTime: 6, views: 12100, publishedAt: "2026-05-19T09:00:00Z", refType: "News" },
  { _id: "s3", title: "Cultural Preservation in the Digital Age", summary: "Archivists use new media to safeguard heritage.", category: "Lifestyle", readingTime: 5, views: 9800, publishedAt: "2026-05-18T14:00:00Z", refType: "Report" },
  { _id: "s4", title: "Global Markets Brace for Policy Shifts", summary: "Investors eye central bank signals amid trade realignment.", category: "Business", readingTime: 7, views: 18400, publishedAt: "2026-05-21T11:00:00Z", refType: "News" },
  { _id: "s5", title: "Cybersecurity Threats Evolve With Remote Work", summary: "New attack vectors target hybrid infrastructures.", category: "Technology", readingTime: 5, views: 13400, publishedAt: "2026-05-17T16:00:00Z", refType: "Report" },
  { _id: "s6", title: "Community Health Initiatives Show Promising Results", summary: "Local outreach programs reduce emergency visits.", category: "Lifestyle", readingTime: 4, views: 8700, publishedAt: "2026-05-16T07:00:00Z", refType: "News" },
  { _id: "s7", title: "Diplomatic Roundtable Addresses Trade Corridors", summary: "Regional leaders agree on new logistics framework.", category: "Politics", readingTime: 6, views: 11100, publishedAt: "2026-05-15T12:00:00Z", refType: "News" },
  { _id: "s8", title: "Startup Ecosystem Sees Record Early-Stage Funding", summary: "Venture capital flows into deep tech and green solutions.", category: "Business", readingTime: 5, views: 10200, publishedAt: "2026-05-14T10:00:00Z", refType: "Report" },
];

export default function Magazine() {
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [tags, setTags] = useState(FALLBACK_TAGS);
  const [stories, setStories] = useState(FALLBACK_STORIES);
  const [heroIdx, setHeroIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, tagRes, newsRes, reportRes] = await Promise.allSettled([
          axios.get(`${base_url}/api/categories/public`),
          axios.get(`${base_url}/api/tags/all`),
          axios.get(`${base_url}/api/news/public`),
          axios.get(`${base_url}/api/reports/approved`),
        ]);
        if (catRes.status === "fulfilled" && catRes.value.data?.length) setCategories(catRes.value.data);
        if (tagRes.status === "fulfilled" && tagRes.value.data?.length) setTags(tagRes.value.data);
        const news = (newsRes.status === "fulfilled" ? newsRes.value.data || [] : []).map((n) => ({ ...n, refType: "News" }));
        const reports = (reportRes.status === "fulfilled" ? reportRes.value.data || [] : []).map((r) => ({ ...r, refType: "Report" }));
        const merged = [...reports, ...news];
        if (merged.length) setStories(merged);
      } catch { /* use fallback */ }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const h = setInterval(() => setHeroIdx((p) => (p + 1) % stories.length), 5000);
    const s = setInterval(() => setSlideIdx((p) => (p + 1) % stories.length), 3500);
    return () => { clearInterval(h); clearInterval(s); };
  }, [stories.length]);

  const hero = stories[heroIdx] || FALLBACK_STORIES[0];
  const slide = stories[slideIdx] || FALLBACK_STORIES[1];
  const trending = useMemo(() => [...stories].sort((a, b) => b.views - a.views).slice(0, 5), [stories]);
  const editorsPicks = useMemo(() => stories.slice(1, 6), [stories]);
  const newsItems = stories.filter((s) => s.refType === "News");
  const reportItems = stories.filter((s) => s.refType === "Report");

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* === STICKY NAVBAR === */}
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-6">
          <h1 className="font-serif text-2xl font-bold italic tracking-tighter">E-MAGAZINE</h1>
          <div className="hidden items-center gap-6 md:flex">
            {categories.slice(0, 5).map((cat) => (
              <div key={cat._id} className="group relative">
                <button className="text-xs font-semibold uppercase tracking-widest transition hover:text-amber-600">{cat.name}</button>
                <div className="absolute left-0 top-full hidden pt-2 group-hover:block">
                  <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-xl min-w-[160px]">
                    {(cat.subcategories || []).map((sub) => (
                      <div key={sub._id} className="rounded px-3 py-1.5 text-xs text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer">{sub.name}</div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </nav>

      {/* === BREAKING NEWS MARQUEE === */}
      <div className="fixed top-[60px] z-40 w-full overflow-hidden border-b border-amber-200 bg-amber-50 py-2">
        <div className="flex animate-marquee whitespace-nowrap text-sm font-bold text-amber-900">
          <span className="mx-4 rounded bg-amber-600 px-2 py-0.5 text-[10px] uppercase tracking-widest text-white">Breaking</span>
          {stories.map((s) => (<span key={s._id} className="mx-6">{s.title}</span>))}
          {stories.map((s) => (<span key={`dup-${s._id}`} className="mx-6">{s.title}</span>))}
        </div>
      </div>

      {/* === HERO SECTION (Horizontal Slider) === */}
      <section className="relative mt-[100px] h-[70vh] min-h-[420px] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-4 md:px-6">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full border border-amber-300/60 bg-amber-200/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-amber-100">
              {hero.category} · {hero.refType || "Story"}
            </span>
            <h2 className="mt-4 font-serif text-4xl leading-tight text-white md:text-6xl">{hero.title}</h2>
            <p className="mt-4 text-sm text-slate-300 md:text-base">{hero.summary}</p>
            <div className="mt-6 flex items-center gap-4">
              <button onClick={() => setHeroIdx((p) => (p - 1 + stories.length) % stories.length)} className="rounded-full border border-white/30 px-4 py-2 text-xs text-white transition hover:border-amber-300 hover:text-amber-200">&larr; Prev</button>
              <button onClick={() => setHeroIdx((p) => (p + 1) % stories.length)} className="rounded-full border border-white/30 px-4 py-2 text-xs text-white transition hover:border-amber-300 hover:text-amber-200">Next &rarr;</button>
              <span className="text-xs text-slate-400">{hero.readingTime} min read</span>
            </div>
          </div>
        </div>
        {/* Slide indicators */}
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          {stories.slice(0, 6).map((_, i) => (
            <button key={i} onClick={() => setHeroIdx(i)} className={`h-1.5 rounded-full transition-all ${i === heroIdx ? "w-8 bg-amber-400" : "w-1.5 bg-white/40"}`} />
          ))}
        </div>
      </section>

      {/* === DUAL SLIDER ROW: Horizontal + Vertical === */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-10 md:px-6 lg:grid-cols-2">
        {/* Horizontal Slider */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-amber-600">Featured Story</p>
          <div className="relative overflow-hidden rounded-xl border border-slate-100">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6">
              <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">{slide.category}</span>
              <h3 className="mt-2 font-serif text-2xl text-white">{slide.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm text-slate-300">{slide.summary}</p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => setSlideIdx((p) => (p - 1 + stories.length) % stories.length)} className="rounded-full border border-white/30 px-3 py-1 text-xs text-white hover:border-amber-300">&larr;</button>
                <button onClick={() => setSlideIdx((p) => (p + 1) % stories.length)} className="rounded-full border border-white/30 px-3 py-1 text-xs text-white hover:border-amber-300">&rarr;</button>
              </div>
            </div>
          </div>
        </div>
        {/* Vertical Slideshow */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-amber-600">Quick Reads</p>
          <div className="relative h-[200px] overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
            <ul className="space-y-2 p-3 transition-transform duration-500" style={{ transform: `translateY(-${(slideIdx % 3) * 68}px)` }}>
              {stories.slice(0, 6).map((item) => (
                <li key={item._id} className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <p className="line-clamp-1 text-sm font-medium text-slate-800">{item.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-400">{item.readingTime}m</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{item.category}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* === RELATED NEWS + RELATED REPORTS ROW (columns with rows) === */}
      <section className="mx-auto max-w-7xl px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
          <h2 className="font-serif text-2xl">Related Coverage</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          {/* News - columns in this section (2-column grid) */}
          <div className="lg:col-span-7">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-sky-600">News</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {newsItems.slice(0, 4).map((item) => (
                <div key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-sky-500">News</span>
                  <h4 className="mt-1 line-clamp-2 text-sm font-bold text-slate-800">{item.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.summary}</p>
                  <p className="mt-2 text-[10px] text-slate-400">{item.readingTime} min</p>
                </div>
              ))}
            </div>
          </div>
          {/* Reports - rows in this section (vertical list) */}
          <div className="lg:col-span-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-600">Reports</p>
            <div className="flex flex-col gap-3">
              {reportItems.slice(0, 4).map((item) => (
                <div key={item._id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md">
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700">R</span>
                  <div className="min-w-0">
                    <h4 className="line-clamp-1 text-sm font-bold text-slate-800">{item.title}</h4>
                    <p className="line-clamp-1 text-xs text-slate-500">{item.category}</p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">{item.readingTime}m</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === ROWS WITH COLUMNS: Categories Grid === */}
      <section className="mx-auto max-w-7xl px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
          <h2 className="font-serif text-2xl">Explore Topics</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <div key={cat._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-amber-300 hover:shadow-md">
              <p className="text-sm font-bold text-slate-800">{cat.name}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(cat.subcategories || []).slice(0, 3).map((sub) => (
                  <span key={sub._id} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">{sub.name}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* === MAIN GRID: Sidebar + Content + Sidebar === */}
      <main className="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-4 pb-16 md:px-6">
        {/* Left Sidebar */}
        <aside className="col-span-12 space-y-6 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h4 className="font-serif text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Editor&apos;s Picks</h4>
            <ul className="mt-3 space-y-3">
              {editorsPicks.map((item) => (
                <li key={item._id} className="border-b border-slate-50 pb-2 last:border-b-0 last:pb-0">
                  <p className="line-clamp-2 text-sm font-medium text-slate-700 hover:text-amber-600 cursor-pointer">{item.title}</p>
                  <span className="text-[10px] text-slate-400">{item.category}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h4 className="font-serif text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Categories</h4>
            <ul className="mt-3 space-y-1">
              {categories.map((cat) => (
                <li key={cat._id}>
                  <div className="flex items-center justify-between rounded px-2 py-1.5 text-sm text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer transition">
                    <span>{cat.name}</span>
                    <span className="text-[10px] text-slate-400">{cat.subcategories?.length || 0}</span>
                  </div>
                  {cat.subcategories?.length > 0 && (
                    <div className="ml-4 flex flex-wrap gap-1 pb-1">
                      {cat.subcategories.slice(0, 2).map((sub) => (
                        <span key={sub._id} className="text-[10px] text-slate-400 hover:text-amber-600 cursor-pointer">{sub.name}</span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h4 className="font-serif text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">News Tags</h4>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span key={tag._id} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer transition">{tag.name}</span>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Feed: columns with rows */}
        <section className="col-span-12 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold">Latest Stories</h2>
            <span className="text-xs text-slate-400">{stories.length} articles</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {stories.map((item, i) => (
              <div key={item._id} className={`group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md ${i === 0 ? "sm:col-span-2" : ""}`}>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${item.refType === "Report" ? "text-amber-500" : "text-sky-500"}`}>{item.refType}</span>
                  <span className="text-[10px] text-slate-400">{item.category}</span>
                </div>
                <h3 className={`mt-2 text-slate-800 ${i === 0 ? "font-serif text-2xl" : "font-bold text-base"}`}>{item.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{item.summary}</p>
                <div className="mt-3 flex items-center gap-3 text-[10px] text-slate-400">
                  <span>{item.readingTime} min read</span>
                  <span>{item.views.toLocaleString()} views</span>
                </div>
                {/* Related inline */}
                <div className="mt-3 hidden rounded-lg border border-slate-100 bg-slate-50 p-2 group-hover:block">
                  <p className="text-[10px] uppercase tracking-wider text-amber-600">Related</p>
                  <p className="text-xs text-slate-600">Related coverage in {item.category}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Sidebar: rows with content */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="sticky top-28 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="font-serif text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Trending</h4>
              <ol className="mt-3 space-y-3">
                {trending.map((item, i) => (
                  <li key={item._id} className="flex gap-3 border-b border-slate-50 pb-2 last:border-b-0 last:pb-0">
                    <span className="text-lg font-bold text-amber-500">{String(i + 1).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-medium text-slate-700">{item.title}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{item.views.toLocaleString()} views</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Related News */}
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
              <h4 className="text-sm font-bold text-sky-800 border-b border-sky-200 pb-2">Related News</h4>
              <ul className="mt-3 space-y-2">
                {newsItems.slice(0, 4).map((item) => (
                  <li key={item._id} className="flex gap-2 items-start">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-400" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-medium text-slate-700">{item.title}</p>
                      <p className="text-[10px] text-sky-600">{item.category}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Related Reports */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <h4 className="text-sm font-bold text-amber-800 border-b border-amber-200 pb-2">Related Reports</h4>
              <ul className="mt-3 space-y-2">
                {reportItems.slice(0, 4).map((item) => (
                  <li key={item._id} className="flex gap-2 items-start">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-medium text-slate-700">{item.title}</p>
                      <p className="text-[10px] text-amber-600">{item.readingTime} min read</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="font-serif text-lg font-bold text-slate-800">Newsletter</h4>
              <form className="mt-3 space-y-2">
                <input type="email" placeholder="your@email.com" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-400" />
                <button type="submit" className="w-full rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-white hover:bg-amber-600 transition">Subscribe</button>
              </form>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
