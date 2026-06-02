import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  Home,
  Newspaper,
  Play,
  Settings,
  Square,
} from "lucide-react";

const demoImage = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80";

const steps = [
  {
    title: "Sign in and confirm role",
    icon: Settings,
    path: "/login",
    detail: "Use an admin account to unlock users, CMS, settings, media, comments, redirects, publisher profiles, and publishing controls.",
    result: "Admin workspace opens at /admin/dashboard with role-aware navigation.",
  },
  {
    title: "Create taxonomy first",
    icon: ClipboardList,
    path: "/admin/categories",
    detail: "Create categories, subcategories, and tags before creating reports or news so article forms can link content to public archive routes.",
    result: "Public routes populate /category/[slug], /subcategory/[slug], and /tags/[slug].",
  },
  {
    title: "Add media and SEO details",
    icon: Eye,
    path: "/admin/media",
    detail: "Upload or register image URLs with alt text, captions, credits, license, dimensions, focal point, and SEO metadata.",
    result: "Images appear in cards, article pages, social metadata, image sitemap fields, and homepage sections.",
  },
  {
    title: "Create reports and news",
    icon: FileText,
    path: "/admin/reports/editor/create",
    detail: "Enter title, summary, rich body, hero image, tags, author, status, published date, SEO title, meta description, canonical URL, and schema fields.",
    result: "Published reports appear on /reports, /contents, /reports/[slug], search, sitemap, and configured homepage feeds.",
  },
  {
    title: "Generate AI content",
    icon: Bot,
    path: "/admin/reports/editor/create",
    detail: "Use AI tools inside the editor to draft SEO title, meta description, tags, image alt text, summary, and structured article sections.",
    result: "Generated content can be edited before save; final values become normal form fields stored with the article.",
  },
  {
    title: "Configure CMS navigation",
    icon: Newspaper,
    path: "/admin/navigation",
    detail: "Build header navigation from manual links, categories, subcategories, and tags. Publish one active header configuration.",
    result: "The public header and category discovery paths reflect the published navigation structure.",
  },
  {
    title: "Configure homepage",
    icon: Home,
    path: "/admin/home/cms",
    detail: "Create hero, breaking, top stories, category feed, tag feed, editor picks, newsletter, and ad sections.",
    result: "The Next.js public homepage changes based on the published homepage CMS configuration.",
  },
];

const demoForms = [
  {
    name: "Admin user",
    route: "/admin/users/create",
    fields: [
      "name: Admin User",
      "email: admin@newsdemo.com",
      "password: Demo@12345",
      "role: admin",
      "image: https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
      "category: Editorial",
    ],
  },
  {
    name: "Category and subcategory",
    route: "/admin/categories/create",
    fields: [
      "category.name: Technology",
      "category.slug: technology",
      "subcategory.name: AI",
      "subcategory.slug: ai",
      "tag.name: Explainer",
      "tag.slug: explainer",
    ],
  },
  {
    name: "Report editor form",
    route: "/admin/reports/editor/create",
    fields: [
      "title: AI Safety Labs Publish Shared Testing Standard",
      "subtitle: The framework focuses on model evaluation, audit records, and incident disclosure.",
      "slug: ai-safety-labs-publish-shared-testing-standard",
      "summary: Major labs and universities released a common testing standard for high-impact AI systems.",
      "body: <p>Major AI safety labs have agreed to a shared testing framework...</p>",
      "status: published",
      "location: San Francisco, CA",
      "readingTime: 4",
      "heroImage.url: https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=1400&q=80",
      "heroImage.alt: Abstract AI neural network visualization",
      "seoTitle: AI Safety Labs Publish Shared Testing Standard",
      "metaDescription: A practical explainer on the new AI safety testing standard and public audit records.",
      "focusKeyword: ai safety testing",
      "schemaType: Report",
    ],
  },
  {
    name: "News form",
    route: "/admin/news/create",
    fields: [
      "title: Live: Coastal Storm Warning Extended Overnight",
      "subtitle: Emergency officials opened additional shelters.",
      "summary: Storm warnings remain active across coastal counties.",
      "status: published",
      "isLive: true",
      "liveUpdates[0].time: 2 hours ago",
      "liveUpdates[0].content: Shelters opened in Zones A and B.",
      "tags: Breaking, Live, Climate",
      "heroImage.url: https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1400&q=80",
    ],
  },
  {
    name: "Homepage CMS section",
    route: "/admin/home/cms",
    fields: [
      "name: Demo Homepage",
      "status: published",
      "section.title: Top Stories",
      "section.sectionType: topStories",
      "section.layout: grid-3",
      "section.limit: 6",
      "section.isActive: true",
    ],
  },
];

const copyBlock = demoForms
  .map((form) => `${form.name}\n${form.fields.join("\n")}`)
  .join("\n\n---\n\n");

export default function GuidanceCenter() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const current = steps[active];
  const Icon = current.icon;

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % steps.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const progress = useMemo(() => Math.round(((active + 1) / steps.length) * 100), [active]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Admin guidance</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">Admin Panel and Public Site Walkthrough</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Autoplay guidance for adding form data, generating AI-assisted content, publishing CMS configuration,
              and checking how the Next.js public routes change from admin data.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="http://localhost:3000/guidance" target="_blank" rel="noreferrer" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
              Public Guide
            </a>
            <Link to="/admin/reports/editor/create" className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              Create Report
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-slate-900 text-white">
                <Icon size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step {active + 1} of {steps.length}</p>
                <h2 className="text-xl font-bold text-slate-950">{current.title}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
            >
              {playing ? <Square size={14} /> : <Play size={14} />}
              {playing ? "Pause" : "Autoplay"}
            </button>
          </div>

          <div className="mt-5 overflow-hidden rounded-lg border border-slate-200">
            <img src={demoImage} alt="Editorial desk demo" className="h-64 w-full object-cover" />
          </div>

          <p className="mt-5 text-sm leading-6 text-slate-700">{current.detail}</p>
          <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
            <strong>Public result:</strong> {current.result}
          </div>

          <div className="mt-5 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-slate-900 transition-all" style={{ width: `${progress}%` }} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setActive((active - 1 + steps.length) % steps.length)} className="rounded-md border border-slate-300 p-2 text-slate-700">
                <ChevronLeft size={18} />
              </button>
              <button type="button" onClick={() => setActive((active + 1) % steps.length)} className="rounded-md border border-slate-300 p-2 text-slate-700">
                <ChevronRight size={18} />
              </button>
            </div>
            <Link to={current.path} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
              Open This Admin Form
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">How Admin Data Changes Public Routes</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <p><strong>Reports:</strong> Published reports appear on public report lists, content search, homepage CMS feeds, and `/reports/[slug]`.</p>
            <p><strong>News:</strong> Published news appears on news lists, live story pages, ticker candidates, and `/news/[slug]`.</p>
            <p><strong>Taxonomy:</strong> Category, subcategory, and tag forms drive archive routes and filtering.</p>
            <p><strong>CMS:</strong> Navigation and homepage config control what the public Next.js header and homepage sections show.</p>
            <p><strong>SEO:</strong> SEO title, meta description, canonical URL, schema type, image alt, and sitemap flags are consumed by public pages and discovery routes.</p>
          </div>
          <div className="mt-5 grid gap-2">
            <a href="http://localhost:3000" target="_blank" rel="noreferrer" className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Open Public Homepage</a>
            <a href="http://localhost:3000/reports" target="_blank" rel="noreferrer" className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Open Public Reports</a>
            <a href="http://localhost:3000/news" target="_blank" rel="noreferrer" className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Open Public News</a>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Copy-Paste Demo Form Data</h2>
            <p className="text-sm text-slate-600">Use these values in the admin forms after running `npm run seed:complete`.</p>
          </div>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(copyBlock)}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Copy All Demo Values
          </button>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {demoForms.map((form) => (
            <article key={form.name} className="rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-slate-950">{form.name}</h3>
                <Link to={form.route} className="text-sm font-semibold text-blue-700">Open</Link>
              </div>
              <pre className="mt-3 max-h-64 overflow-auto rounded-md bg-slate-950 p-3 text-xs leading-5 text-slate-100">{form.fields.join("\n")}</pre>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
