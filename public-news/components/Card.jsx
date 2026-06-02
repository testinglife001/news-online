import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Badge from "@/components/ui/Badge";
import ImageWithBlur from "@/components/ui/ImageWithBlur";
import { getItemHref as itemHref, getImageUrl } from "@/lib/utils";
import { buildImageObjectSchema } from "@/lib/schema";
import { formatRelativeDate } from "@/lib/utils";

export function itemImage(item) {
  if (item.heroImage?.cloudinary_secure_url) return item.heroImage.cloudinary_secure_url;
  if (item.heroImage?.url) return item.heroImage.url;
  if (item.og_image) return item.og_image;
  return getImageUrl(item);
}

export default function Card({ item, large = false }) {
  if (!item) return null;
  const image = itemImage(item);
  const imageSchema = buildImageObjectSchema({ ...(item.heroImage || {}), image_url: image, title: item.title });
  const isTrending = item.editorsPick || item.featured;
  const publishDate = item.published_at || item.publishedAt || item.publishDate || item.createdAt;
  const isNew = publishDate && (Date.now() - new Date(publishDate).getTime()) < 86400000;
  const kindClass =
    item.kind === "news" ? "bg-accent" :
    item.kind === "reports" ? "bg-blue" :
    item.kind === "contents" ? "bg-green" :
    "bg-muted";

  return (
    <article className="group border border-transparent pb-[18px] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl rounded-lg hover:border-line/50 dark:hover:border-line/30">
      <JsonLd data={imageSchema} />
      <Link href={itemHref(item)} className="block">
        <div className="relative overflow-hidden rounded mb-3">
          <ImageWithBlur
            src={image}
            alt={item.heroImage?.alt_text || item.heroImage?.alt || item.title || ""}
            className="transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/20 to-transparent pointer-events-none" />
          <div className="absolute top-2 left-2 flex gap-1.5">
            {isNew && <Badge variant="breaking">New</Badge>}
            {isTrending && <Badge variant="trending">Trending</Badge>}
          </div>
        </div>
        <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-[10px] flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${kindClass} transition-transform duration-300 group-hover:scale-150`} />
          {item.kind || item.category?.name || "Story"}
        </p>
        {large ? (
          <h2 className="font-serif text-[30px] leading-[1.12] mb-2 transition-colors group-hover:text-accent">
            {item.title}
          </h2>
        ) : (
          <h3 className="font-serif text-[22px] leading-[1.12] mb-2 transition-colors group-hover:text-accent">
            {item.title}
          </h3>
        )}
        <p className="text-muted leading-relaxed m-0 line-clamp-2">
          {item.summary || item.excerpt || item.meta_description || ""}
        </p>
        <div className="flex items-center gap-3 mt-2 text-muted text-xs font-bold">
          {item.readingTime && (
            <span className="flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {item.readingTime} min read
            </span>
          )}
          {publishDate && (
            <>
              {item.readingTime && <span className="w-1 h-1 rounded-full bg-line" />}
              <span title={new Date(publishDate).toLocaleString()}>
                {formatRelativeDate(publishDate)}
              </span>
            </>
          )}
        </div>
      </Link>
    </article>
  );
}
