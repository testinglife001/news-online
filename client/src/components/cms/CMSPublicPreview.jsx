import { useState } from "react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80";

const formatDate = (value) => {
  try {
    return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
};

const badgeToneClass = (tone = "none") => {
  const tones = {
    hot: "border-rose-300/40 bg-rose-400/15 text-rose-100",
    live: "border-emerald-300/40 bg-emerald-400/15 text-emerald-100",
    new: "border-sky-300/40 bg-sky-400/15 text-sky-100",
    sponsored: "border-amber-300/40 bg-amber-300/15 text-amber-100",
    none: "border-white/10 bg-white/5 text-slate-300",
  };
  return tones[tone] || tones.none;
};

export const resolveCmsHref = (item = {}) => {
  if (item.type === "page") return `/${item.pageKey === "home" ? "" : item.pageKey || ""}`;
  if (item.type === "category") return `/category/${item.category?.slug || item.category || item.url || ""}`;
  if (item.type === "subcategory") return `/subcategory/${item.subCategory?.slug || item.subCategory || item.url || ""}`;
  if (item.type === "tag") return `/tag/${item.tag?.slug || item.tag || ""}`;
  return item.url || "/";
};

export const normalizeCmsContent = (item = {}, index = 0) => {
  const content = item.refId && typeof item.refId === "object" ? item.refId : item;
  const category =
    content.category?.name ||
    content.category ||
    item.refType ||
    "CMS";

  return {
    _id: content._id || `preview-${index}`,
    title: item.labelOverride || content.title || "Preview Story",
    summary: item.summaryOverride || content.summary || content.subtitle || "Story summary preview.",
    category,
    categoryId: content.category?._id || content.category || "",
    categorySlug: content.category?.slug || "",
    subCategoryId: content.subCategory?._id || content.subCategory || "",
    subCategory: content.subCategory?.name || "",
    source: item.refType || content.refType || content.kind || (content.body ? "Report" : "News"),
    tags: Array.isArray(content.tags)
      ? content.tags.flatMap((tag) => (typeof tag === "object" ? [tag._id, tag.name, tag.slug].filter(Boolean) : [tag]))
      : [],
    isBreaking: Boolean(content.isBreaking),
    isTopStory: Boolean(content.isTopStory),
    isLive: Boolean(content.isLive),
    readingTime: Number(content.readingTime || 3),
    views: Number(content.views || 0),
    slug: content.slug || "",
    image: item.imageOverride || content.heroImage?.url || content.inlineImages?.[0]?.url || FALLBACK_IMAGE,
    publishedAt: content.publishedAt || content.createdAt || new Date().toISOString(),
  };
};

const gridClassForLayout = (layout = "") => {
  if (layout === "list" || layout === "compact-strip") return "space-y-3";
  if (layout === "grid-2" || layout === "two-column") return "grid gap-4 md:grid-cols-2";
  if (layout === "grid-4") return "grid gap-4 sm:grid-cols-2 xl:grid-cols-4";
  if (layout === "sidebar") return "grid gap-4 lg:grid-cols-[1.4fr_0.8fr]";
  if (layout === "carousel") return "flex gap-4 overflow-x-auto pb-3";
  return "grid gap-4 md:grid-cols-3";
};

const gridClassForDevice = (layout = "", deviceMode = "desktop") => {
  if (deviceMode === "mobile") return "space-y-3";
  if (deviceMode === "tablet") {
    if (layout === "list" || layout === "compact-strip") return "space-y-3";
    if (layout === "carousel") return "flex gap-4 overflow-x-auto pb-3";
    return "grid gap-4 grid-cols-2";
  }
  return gridClassForLayout(layout);
};

const makePlaceholderItems = (count = 6, title = "Preview Story") =>
  Array.from({ length: Math.max(1, Math.min(Number(count || 6), 8)) }).map((_, index) => ({
    _id: `placeholder-${index}`,
    title: `${title} ${index + 1}`,
    summary: "This placeholder shows how content will appear when published stories match this section.",
    category: "Preview",
    image: FALLBACK_IMAGE,
    publishedAt: new Date().toISOString(),
  }));

export const resolveCmsSectionItems = (section = {}, contentPool = {}) => {
  const articles = (contentPool.articles || contentPool.reports || []).map(normalizeCmsContent).filter(Boolean);
  const breaking = contentPool.breakingNews || contentPool.breaking || [];
  const topStories = articles.filter((item) => item.isTopStory);
  const limit = Number(section.limit || 6);

  if (["manualReports", "manualNews", "mixedManual"].includes(section.sectionType)) {
    return (section.items || []).map(normalizeCmsContent).filter(Boolean).slice(0, limit);
  }

  if (section.sectionType === "breaking") {
    const fromBreaking = breaking.map((item, index) => normalizeCmsContent(item, index)).filter(Boolean);
    return (fromBreaking.length ? fromBreaking : articles.filter((item) => item.isBreaking)).slice(0, limit);
  }

  if (section.sectionType === "topStories" || section.sectionType === "hero") {
    return (topStories.length ? topStories : articles).slice(0, limit);
  }

  if (section.sectionType === "categoryFeed" && section.category) {
    const categoryId = section.category?._id || section.category;
    const categoryName = section.category?.name || section.category;
    return articles
      .filter((item) => item.categoryId === categoryId || item.category === categoryName)
      .slice(0, limit);
  }

  if (section.sectionType === "subCategoryFeed" && section.subCategory) {
    const subCategoryId = section.subCategory?._id || section.subCategory;
    return articles.filter((item) => item.subCategoryId === subCategoryId).slice(0, limit);
  }

  if (section.sectionType === "tagFeed" && section.tag) {
    const tagId = section.tag?._id || section.tag;
    const tagName = section.tag?.name || section.tag;
    return articles
      .filter((item) => item.tags.includes(tagId) || item.tags.includes(tagName))
      .slice(0, limit);
  }

  return articles.slice(0, limit);
};

export function CMSPublicNavigation({ config, deviceMode = "desktop", preview = false }) {
  const items = (config?.items || [])
    .filter((item) => item.visible !== false)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const submitSearch = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;
    window.location.assign(`/search?q=${encodeURIComponent(query)}`);
  };

  const navItems = items.length
    ? items
    : [
        { label: "Home", type: "page", pageKey: "home", visible: true },
        { label: "Latest", type: "custom", url: "/portal", visible: true },
        { label: "Magazine", type: "custom", url: "/magazine", visible: true },
      ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/15 bg-slate-950/85 text-slate-100 shadow-[0_18px_60px_rgba(2,6,23,0.35)] backdrop-blur-2xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <a href="/" className="group flex items-center gap-3">
          <span className="relative inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-amber-200/50 bg-gradient-to-br from-amber-200/25 to-white/5 font-news-serif text-xl font-black text-amber-100 shadow-lg shadow-amber-950/30">
            N
            <span className="absolute -right-5 -top-5 h-10 w-10 rounded-full bg-amber-200/20 blur-xl" />
          </span>
          <div>
            <p className="font-news-serif text-xl font-black tracking-wide text-white group-hover:text-amber-100">News Portal</p>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400">
              {preview ? "Draft CMS Preview" : "Live Magazine Desk"}
            </p>
          </div>
        </a>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-100 transition hover:border-amber-200/60 hover:text-amber-100 md:hidden"
        >
          Menu
        </button>

        <ul className={deviceMode === "mobile" ? "hidden" : "hidden items-center gap-1 md:flex"}>
          {navItems.map((item, index) => (
            <li key={item._id || `${item.label}-${index}`} className="group relative">
              <a
                href={resolveCmsHref(item)}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noreferrer" : undefined}
                className="inline-flex items-center gap-2 rounded-full border border-transparent px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-amber-200/40 hover:bg-white/5 hover:text-amber-100"
              >
                {item.label || "Untitled"}
                {item.badgeText && (
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${badgeToneClass(item.badgeTone)}`}>
                    {item.badgeText}
                  </span>
                )}
              </a>
              {!!item.children?.filter((child) => child.visible !== false).length && (
                <div className="invisible absolute left-0 top-full z-50 mt-3 w-72 translate-y-2 rounded-2xl border border-white/15 bg-slate-950/95 p-2 opacity-0 shadow-2xl shadow-slate-950/60 backdrop-blur-2xl transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="mb-1 px-3 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">
                    {item.label}
                  </div>
                  {item.children.filter((child) => child.visible !== false).map((child, childIndex) => (
                    <a
                      key={child._id || childIndex}
                      href={resolveCmsHref(child)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <span>{child.label || "Child item"}</span>
                      <span className="text-slate-500">/</span>
                    </a>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>

        <form onSubmit={submitSearch} className={deviceMode === "mobile" ? "hidden" : "hidden min-w-[210px] items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 md:flex"}>
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search stories"
            className="w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-slate-500"
          />
          <button type="submit" className="rounded-full bg-amber-200 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-950">
            Search
          </button>
        </form>
      </nav>

      {(mobileOpen || deviceMode === "mobile") && (
        <div className={`border-t border-white/10 bg-slate-950/95 px-4 py-4 ${deviceMode === "mobile" ? "" : "md:hidden"}`}>
          <ul className="space-y-2">
            {navItems.map((item, index) => {
              const groupKey = String(index);
              const children = (item.children || []).filter((child) => child.visible !== false);
              return (
                <li key={item._id || groupKey} className="rounded-2xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="flex items-center justify-between gap-2">
                    <a href={resolveCmsHref(item)} className="flex-1 rounded-xl px-3 py-2 font-news-serif text-base text-white">
                      {item.label || "Untitled"}
                    </a>
                    {!!children.length && (
                      <button
                        type="button"
                        onClick={() => setOpenGroup((prev) => (prev === groupKey ? "" : groupKey))}
                        className="rounded-lg border border-white/10 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-300"
                      >
                        {openGroup === groupKey ? "Close" : "Open"}
                      </button>
                    )}
                  </div>
                  {openGroup === groupKey && !!children.length && (
                    <div className="mt-2 border-t border-white/10 pt-2">
                      {children.map((child, childIndex) => (
                        <a key={child._id || childIndex} href={resolveCmsHref(child)} className="block rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/10">
                          {child.label || "Child item"}
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <form onSubmit={submitSearch} className="mt-3 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search stories"
              className="min-w-0 flex-1 bg-transparent px-2 text-sm font-semibold text-white outline-none placeholder:text-slate-500"
            />
            <button type="submit" className="rounded-xl bg-amber-200 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-950">
              Search
            </button>
          </form>
          {!items.length && (
            <p className="mt-3 rounded-xl border border-amber-200/20 bg-amber-200/10 px-3 py-2 text-xs font-semibold text-amber-100">
              Fallback navigation is shown because no published CMS navigation is available.
            </p>
          )}
        </div>
      )}
    </header>
  );
}

function PreviewStoryCard({ item, section, index, deviceMode = "desktop" }) {
  const layout = section.layout || "";
  const listMode = layout === "list" || layout === "compact-strip";
  const featured = deviceMode === "desktop" && index === 0 && ["hero-split", "sidebar", "two-column"].includes(layout);
  const href = item.slug ? `/${item.source === "News" ? "news" : "reports"}/${item.slug}` : "/portal";
  const imageClass = [
    listMode ? "h-24 w-32 rounded-xl" : featured ? "h-80 w-full" : "h-44 w-full",
    "bg-slate-800 object-cover transition duration-500 group-hover:scale-[1.03]",
  ].join(" ");

  return (
    <a
      href={href}
      className={[
        "group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 text-left shadow-xl shadow-slate-950/20 transition duration-300 hover:-translate-y-1 hover:border-amber-200/40 hover:bg-slate-900",
        listMode ? "flex gap-3 p-3" : "p-0",
        featured ? "lg:row-span-2" : "",
        layout === "carousel" ? "min-w-[280px]" : "",
      ].join(" ")}
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition duration-300 group-hover:opacity-100">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" />
        <div className="absolute -right-12 -top-12 h-28 w-28 rounded-full bg-amber-200/10 blur-3xl" />
      </div>
      {section.showImages !== false && (
        <div className={listMode ? "relative shrink-0 overflow-hidden rounded-xl" : "relative overflow-hidden"}>
          <img src={item.image || FALLBACK_IMAGE} alt={item.title} onError={(event) => { event.currentTarget.src = FALLBACK_IMAGE; }} className={imageClass} />
          {!listMode && <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 to-transparent" />}
          <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-slate-950/75 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-slate-200 backdrop-blur">
            {item.source}
          </span>
        </div>
      )}
      <div className={listMode ? "flex-1" : "p-4"}>
        {section.showCategoryLabel !== false && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex rounded-full border border-amber-200/30 bg-amber-200/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-100">{item.category}</p>
            {item.isLive && <p className="inline-flex rounded-full border border-rose-200/40 bg-rose-400/15 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-rose-100">Live</p>}
          </div>
        )}
        <h3 className={["mt-2 font-news-serif text-white", featured ? "text-3xl" : "text-xl"].join(" ")}>
          {item.title}
        </h3>
        {section.showSummary !== false && <p className="mt-2 line-clamp-3 text-sm text-slate-300">{item.summary}</p>}
        {section.showPublishDate !== false && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest text-slate-400">
            <span>{formatDate(item.publishedAt)}</span>
            <span className="h-1 w-1 rounded-full bg-slate-600" />
            <span>{item.readingTime} min</span>
            {!!item.views && (
              <>
                <span className="h-1 w-1 rounded-full bg-slate-600" />
                <span>{item.views.toLocaleString()} views</span>
              </>
            )}
          </div>
        )}
      </div>
    </a>
  );
}

export function CMSHomeSection({ section, deviceMode = "desktop", contentPool = {}, compact = false }) {
  const resolvedItems = resolveCmsSectionItems(section, contentPool);
  const items = resolvedItems.length ? resolvedItems : makePlaceholderItems(section.limit, section.title);
  const hasResolvedContent = resolvedItems.length > 0;

  if (section.sectionType === "adBanner") {
    return (
      <section className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-6 md:px-6`}>
        <a href={section.ad?.linkUrl || "#"} className="group relative block overflow-hidden rounded-3xl border border-amber-300/30 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950/50 shadow-2xl shadow-slate-950/30">
          <span className="absolute left-5 top-5 z-10 rounded-full border border-amber-100/40 bg-slate-950/70 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-amber-100 backdrop-blur">
            {section.ad?.sponsorName || "Sponsored"}
          </span>
          {section.ad?.imageUrl ? (
            <img src={section.ad.imageUrl} alt={section.ad.alt || section.title} className="h-48 w-full object-cover opacity-90 transition duration-500 group-hover:scale-[1.02]" />
          ) : (
            <div className="p-8 text-center">
              <p className="text-xs font-black uppercase tracking-[0.28em] text-amber-200">{section.ad?.sponsorName || "Sponsored"}</p>
              <p className="mt-2 font-news-serif text-3xl text-white">{section.title || "Ad Banner"}</p>
            </div>
          )}
        </a>
      </section>
    );
  }

  if (section.sectionType === "newsletter") {
    return (
      <section className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-6 md:px-6`}>
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 p-6 shadow-2xl shadow-slate-950/30">
          <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-sky-300/10 blur-3xl" />
          <div className="absolute -left-10 bottom-0 h-24 w-24 rounded-full bg-amber-200/10 blur-3xl" />
          <p className="text-xs font-black uppercase tracking-[0.26em] text-sky-200">Newsletter</p>
          <h2 className="relative mt-2 font-news-serif text-3xl text-white">{section.newsletter?.heading || section.title}</h2>
          <p className="relative mt-2 max-w-2xl text-slate-300">{section.newsletter?.description || "Newsletter preview description."}</p>
          <button className="relative mt-4 rounded-xl bg-amber-300 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/20">
            {section.newsletter?.buttonLabel || "Subscribe"}
          </button>
        </div>
      </section>
    );
  }

  if (section.sectionType === "htmlBlock") {
    return (
      <section className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-6 md:px-6`}>
        <div className="prose prose-invert max-w-none rounded-3xl border border-white/10 bg-slate-900/75 p-6 text-slate-100 shadow-xl" dangerouslySetInnerHTML={{ __html: section.customHtml || "<p>Custom HTML preview.</p>" }} />
      </section>
    );
  }

  if (section.sectionType === "breaking" || section.layout === "compact-strip") {
    return (
      <section data-slug={section.key} className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-5 md:px-6`}>
        <div className="overflow-hidden rounded-3xl border border-amber-300/30 bg-amber-400 text-slate-950 shadow-xl shadow-amber-950/20">
          <div className="flex items-center gap-4 px-4 py-3">
            <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-amber-200">
              {section.title || "Breaking"}
            </span>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex w-max animate-marquee gap-8 whitespace-nowrap text-sm font-black">
                {[...items, ...items].map((item, index) => (
                  <span key={`${item._id}-${index}`} className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-700" />
                    {item.title}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.sectionType === "hero" || section.layout === "hero-large") {
    const main = items[0];
    return (
      <section data-slug={section.key} className="relative overflow-hidden border-b border-white/10">
        <img src={main.image} alt={main.title} className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950/78 to-slate-900/45 backdrop-blur-[8px]" />
        <div className={`relative z-10 mx-auto grid ${compact ? "" : "max-w-7xl"} gap-6 px-4 py-12 md:px-6 ${deviceMode === "desktop" ? "lg:grid-cols-12" : ""}`}>
          <article className={`rounded-3xl border border-white/15 bg-slate-950/35 p-6 shadow-2xl ${deviceMode === "desktop" ? "lg:col-span-8" : ""}`}>
            <p className="mb-3 text-xs font-black uppercase tracking-[0.24em] text-amber-200">{section.title}</p>
            <h1 className="font-news-serif text-4xl leading-tight text-white md:text-6xl">{main.title}</h1>
            {section.showSummary !== false && <p className="mt-4 max-w-2xl text-slate-200">{main.summary}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] font-black uppercase tracking-widest text-slate-300">
              <span className="rounded-full border border-white/15 bg-white/10 px-2 py-1">{main.source}</span>
              <span>{main.category}</span>
              <span className="h-1 w-1 rounded-full bg-amber-200" />
              <span>{main.readingTime} min read</span>
              <span className="h-1 w-1 rounded-full bg-amber-200" />
              <span>{formatDate(main.publishedAt)}</span>
            </div>
          </article>
          <aside className={`space-y-3 ${deviceMode === "desktop" ? "lg:col-span-4" : ""}`}>
            {items.slice(1, 4).map((item, index) => (
              <PreviewStoryCard key={item._id} item={item} section={{ ...section, layout: "list", showImages: true }} index={index} deviceMode={deviceMode} />
            ))}
          </aside>
        </div>
      </section>
    );
  }

  return (
    <section data-slug={section.key} className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-8 md:px-6`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">{section.sectionType}</p>
          <h2 className="mt-1 font-news-serif text-2xl text-white md:text-4xl">{section.title || "Untitled Section"}</h2>
          {!hasResolvedContent && (
            <p className="mt-2 max-w-2xl text-sm text-amber-100/90">
              No matching published content yet. The cards below are best-effort placeholders so layout can still be reviewed.
            </p>
          )}
        </div>
        <span className="rounded-full border border-amber-200/40 bg-amber-200/10 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-100">{section.layout}</span>
      </div>
      <div className={gridClassForDevice(section.layout, deviceMode)}>
        {items.map((item, index) => (
          <PreviewStoryCard key={`${item._id}-${index}`} item={item} section={section} index={index} deviceMode={deviceMode} />
        ))}
      </div>
    </section>
  );
}

export function CMSHomeSections({ config, deviceMode = "desktop", contentPool = {}, compact = false }) {
  const sections = (config?.sections || [])
    .filter((section) => section.isActive !== false)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  if (!sections.length) {
    return (
      <div className={`${compact ? "" : "mx-auto max-w-7xl"} px-4 py-12 md:px-6`}>
        <div className="rounded-3xl border border-white/10 bg-slate-900 p-8 text-slate-300">
          No active sections in this draft yet.
        </div>
      </div>
    );
  }

  return sections.map((section) => (
    <CMSHomeSection
      key={section._id || section.key}
      section={section}
      deviceMode={deviceMode}
      contentPool={contentPool}
      compact={compact}
    />
  ));
}

export function CMSNavigationPublicPreview({ config, deviceMode = "desktop", compact = false }) {
  return (
    <div className={`${compact ? "min-h-[220px]" : "min-h-[520px]"} overflow-hidden rounded-3xl bg-slate-950 text-slate-100 shadow-2xl`}>
      <CMSPublicNavigation config={config} deviceMode={deviceMode} preview />
      <main className={`mx-auto max-w-7xl px-4 ${compact ? "py-5" : "py-12"} md:px-6`}>
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-200">Navigation Draft Preview</p>
          <h1 className={`mt-4 font-news-serif text-white ${compact ? "text-2xl" : "text-5xl"}`}>Preview your public navigation</h1>
          <p className={`${compact ? "hidden" : "mt-4"} max-w-2xl text-slate-300`}>
            Hover menu items to test dropdowns. Publishing this config will replace the active public navigation for this location.
          </p>
        </div>
      </main>
    </div>
  );
}

export function CMSHomePublicPreview({ config, deviceMode = "desktop", contentPool = {} }) {
  return (
    <div className="min-h-[720px] overflow-hidden rounded-3xl bg-slate-950 text-slate-100 shadow-2xl">
      <CMSPublicNavigation config={{ items: [] }} deviceMode={deviceMode} preview />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-5 md:px-6">
        <div>
          <span className="rounded-full border border-amber-200/40 bg-amber-200/10 px-3 py-1 text-xs font-bold uppercase text-amber-100">
            {config?.theme || "magazine"}
          </span>
          <h1 className="mt-3 font-news-serif text-3xl text-white">{config?.name || "Homepage Preview"}</h1>
        </div>
        <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-semibold uppercase tracking-widest text-slate-300">
          {(config?.sections || []).filter((section) => section.isActive !== false).length} active sections
        </p>
      </div>
      <CMSHomeSections config={config} deviceMode={deviceMode} contentPool={contentPool} />
    </div>
  );
}
