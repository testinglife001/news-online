"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:5173";

const walkthrough = [
  {
    title: "Admin creates taxonomy",
    admin: "/admin/categories",
    publicRoute: "/category/technology",
    detail: "Categories, subcategories, and tags are created in the admin panel before articles are assigned to them.",
    visibleChange: "Public archive pages and navigation filters become available for each published slug.",
  },
  {
    title: "Admin adds media",
    admin: "/admin/media",
    publicRoute: "/news",
    detail: "Media assets store image URL, alt text, caption, credit, focal point, dimensions, and SEO metadata.",
    visibleChange: "Article cards, hero images, Open Graph image fields, and image sitemap fields use this data.",
  },
  {
    title: "Admin writes report or news",
    admin: "/admin/reports/editor/create",
    publicRoute: "/reports/ai-safety-labs-publish-shared-testing-standard",
    detail: "Editors fill title, subtitle, summary, rich body, status, author, topic, tags, hero image, and SEO fields.",
    visibleChange: "Published content appears on list pages, detail pages, search, feeds, and homepage CMS sections.",
  },
  {
    title: "Admin generates AI content",
    admin: "/admin/reports/editor/create",
    publicRoute: "/contents",
    detail: "AI assists with SEO titles, descriptions, keyword lists, summaries, article structure, and image alt text.",
    visibleChange: "Final approved values are saved as normal content fields and rendered by public routes.",
  },
  {
    title: "Admin publishes CMS homepage",
    admin: "/admin/home/cms",
    publicRoute: "/",
    detail: "Homepage sections select hero, top stories, category feeds, tag feeds, editor picks, newsletter, and ads.",
    visibleChange: "The public homepage changes layout and content order based on the active published CMS config.",
  },
  {
    title: "Admin publishes navigation",
    admin: "/admin/navigation",
    publicRoute: "/home",
    detail: "Navigation config builds the public header using manual links, categories, subcategories, and tags.",
    visibleChange: "Readers see updated header destinations and can browse public routes created from admin slugs.",
  },
];

const demoData = [
  {
    label: "Report form",
    values: [
      "title: AI Safety Labs Publish Shared Testing Standard",
      "slug: ai-safety-labs-publish-shared-testing-standard",
      "status: published",
      "category: Technology",
      "subcategory: AI",
      "tags: AI, Explainer, Analysis",
      "heroImage.url: https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=1400&q=80",
      "seoTitle: AI Safety Labs Publish Shared Testing Standard",
      "metaDescription: New AI testing standard explained for public audit and safety teams.",
    ],
  },
  {
    label: "News form",
    values: [
      "title: Live: Coastal Storm Warning Extended Overnight",
      "slug: live-coastal-storm-warning-extended-overnight",
      "status: published",
      "isLive: true",
      "liveUpdates[0].time: 2 hours ago",
      "liveUpdates[0].content: Emergency shelters opened in Zones A and B.",
      "heroImage.url: https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1400&q=80",
    ],
  },
  {
    label: "CMS homepage section",
    values: [
      "name: Demo Homepage",
      "status: published",
      "sectionType: topStories",
      "layout: grid-3",
      "limit: 6",
      "isActive: true",
      "public route: http://localhost:3000/",
    ],
  },
];

export default function GuidancePage() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const step = walkthrough[active];

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % walkthrough.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const progress = useMemo(() => Math.round(((active + 1) / walkthrough.length) * 100), [active]);

  return (
    <div className="bg-paper">
      <section className="border-b border-line bg-soft">
        <div className="max-w-container mx-auto w-[calc(100%-32px)] py-10">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">Guidance</p>
          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="max-w-3xl text-3xl font-black text-ink md:text-4xl">
                How the Admin Panel Controls the Public Next.js Site
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
                Autoplay walkthrough for creating admin data, generating AI-assisted content, publishing CMS
                configuration, and checking what changes appear on public routes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`${ADMIN_URL}/admin/guidance`} className="rounded-md bg-accent px-4 py-2 text-sm font-black text-white">
                Open Admin Guide
              </a>
              <Link href="/" className="rounded-md border border-line px-4 py-2 text-sm font-black text-ink">
                View Homepage
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-container mx-auto grid w-[calc(100%-32px)] gap-6 py-8 lg:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-lg border border-line bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-muted">Step {active + 1} of {walkthrough.length}</p>
              <h2 className="mt-1 text-2xl font-black text-ink">{step.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              className="rounded-md border border-line px-3 py-2 text-sm font-black text-ink"
            >
              {playing ? "Pause" : "Autoplay"}
            </button>
          </div>

          <div className="mt-5 overflow-hidden rounded-lg border border-line">
            <img
              src="https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1400&q=80"
              alt="Editorial workflow dashboard"
              className="h-72 w-full object-cover"
            />
          </div>

          <p className="mt-5 text-sm leading-6 text-muted">{step.detail}</p>
          <div className="mt-4 rounded-lg bg-soft p-4 text-sm text-ink">
            <strong>What changes publicly:</strong> {step.visibleChange}
          </div>

          <div className="mt-5 h-2 rounded-full bg-soft">
            <div className="h-2 rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActive((active - 1 + walkthrough.length) % walkthrough.length)}
              className="rounded-md border border-line px-4 py-2 text-sm font-black text-ink"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setActive((active + 1) % walkthrough.length)}
              className="rounded-md border border-line px-4 py-2 text-sm font-black text-ink"
            >
              Next
            </button>
            <a href={`${ADMIN_URL}${step.admin}`} className="rounded-md bg-ink px-4 py-2 text-sm font-black text-white">
              Open Admin Form
            </a>
            <Link href={step.publicRoute} className="rounded-md bg-accent px-4 py-2 text-sm font-black text-white">
              View Public Route
            </Link>
          </div>
        </article>

        <aside className="space-y-5">
          <div className="rounded-lg border border-line bg-white p-5 shadow-sm">
            <h2 className="text-lg font-black text-ink">Route Map</h2>
            <div className="mt-4 space-y-3 text-sm text-muted">
              <p><strong className="text-ink">/news</strong> lists published News documents.</p>
              <p><strong className="text-ink">/reports</strong> lists published Report documents.</p>
              <p><strong className="text-ink">/contents</strong> combines public content for search and browsing.</p>
              <p><strong className="text-ink">/category/[slug]</strong> uses Category slugs from admin forms.</p>
              <p><strong className="text-ink">/tags/[slug]</strong> uses Tag slugs from admin forms.</p>
              <p><strong className="text-ink">/</strong> reflects active published homepage CMS configuration.</p>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-white p-5 shadow-sm">
            <h2 className="text-lg font-black text-ink">AI Content Flow</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
              <li>Open report or news editor in the admin panel.</li>
              <li>Enter topic, draft notes, source context, image, and category.</li>
              <li>Generate title, summary, SEO fields, keywords, and image alt text.</li>
              <li>Edit the generated text before saving.</li>
              <li>Set status to approved or published when ready.</li>
            </ol>
          </div>
        </aside>
      </section>

      <section className="max-w-container mx-auto w-[calc(100%-32px)] pb-12">
        <div className="rounded-lg border border-line bg-white p-5 shadow-sm">
          <h2 className="text-xl font-black text-ink">Copy-Paste Demo Form Data</h2>
          <p className="mt-2 text-sm text-muted">Use these values after seeding the project with `npm run seed:complete`.</p>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {demoData.map((item) => (
              <article key={item.label} className="rounded-lg border border-line p-4">
                <h3 className="font-black text-ink">{item.label}</h3>
                <pre className="mt-3 max-h-72 overflow-auto rounded-md bg-slate-950 p-3 text-xs leading-5 text-slate-100">
                  {item.values.join("\n")}
                </pre>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
