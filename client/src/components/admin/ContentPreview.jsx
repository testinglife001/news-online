import { ArrowLeft, CalendarDays, Eye, Newspaper } from "lucide-react";
import { Link } from "react-router-dom";
import { blocksToHtml } from "../../utils/blocksToHtml";

const formatDate = (value) => {
  if (!value) return "Not published yet";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

const statusClass = {
  draft: "border-amber-200 bg-amber-50 text-amber-700",
  pending: "border-orange-200 bg-orange-50 text-orange-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  published: "border-blue-200 bg-blue-50 text-blue-700",
};

export default function ContentPreview({ item, type = "report", backTo = "/admin/reports" }) {
  const html = item.body || item.richText || blocksToHtml(item.blocks || []);
  const category = item.category?.name || "Uncategorized";
  const subCategory = item.subCategory?.name;
  const imageUrl = item.heroImage?.url;
  const imageAlt = item.heroImage?.alt || item.title || "";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Public Preview
          </p>
          <h2 className="text-2xl font-bold text-slate-950">
            {type === "news" ? "News Preview" : "Report Preview"}
          </h2>
        </div>
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back
        </Link>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        This is an authenticated preview. Only content with status <strong>published</strong> appears on the public home page.
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Home Card</span>
              <span
                className={[
                  "rounded-full border px-2.5 py-1 text-xs font-semibold capitalize",
                  statusClass[item.status] || "border-slate-200 bg-slate-50 text-slate-600",
                ].join(" ")}
              >
                {item.status || "draft"}
              </span>
            </div>
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={imageAlt}
                className="h-48 w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-48 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Newspaper size={32} />
              </div>
            )}
            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">
              {category}
            </p>
            <h3 className="mt-2 text-xl font-black leading-tight text-slate-950">
              {item.title}
            </h3>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
              {item.summary || item.subtitle || "No summary available."}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={13} />
                {formatDate(item.publishedAt || item.publishDate || item.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye size={13} />
                {Number(item.views || 0).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-slate-950">Placement Check</h3>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <p>Category: <strong>{category}</strong></p>
              <p>Subcategory: <strong>{subCategory || "None"}</strong></p>
              <p>Slug: <strong>{item.slug || "Not generated"}</strong></p>
              <p>Reading time: <strong>{item.readingTime || 1} min</strong></p>
            </div>
          </div>
        </aside>

        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {imageUrl && (
            <img src={imageUrl} alt={imageAlt} className="h-[360px] w-full object-cover" />
          )}
          <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                {category}
              </span>
              {subCategory && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-600">
                  {subCategory}
                </span>
              )}
            </div>
            <h1 className="text-4xl font-black tracking-tight text-slate-950 md:text-5xl">
              {item.title}
            </h1>
            {item.subtitle && (
              <p className="mt-4 text-xl font-semibold leading-8 text-slate-700">{item.subtitle}</p>
            )}
            {item.summary && (
              <p className="mt-4 border-l-4 border-slate-900 pl-4 text-lg leading-8 text-slate-600">
                {item.summary}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3 border-y border-slate-200 py-4 text-sm text-slate-500">
              <span>{type === "news" ? "News Desk" : "Report Desk"}</span>
              <span>{formatDate(item.publishedAt || item.publishDate || item.createdAt)}</span>
              <span>{item.location || "Global"}</span>
            </div>
            <div
              className="prose prose-slate mt-8 max-w-none prose-img:rounded-2xl prose-figure:my-8 prose-figcaption:text-center prose-blockquote:border-slate-900 prose-blockquote:text-slate-700"
              dangerouslySetInnerHTML={{ __html: html || "<p>No body content yet.</p>" }}
            />
          </div>
        </article>
      </div>
    </section>
  );
}
