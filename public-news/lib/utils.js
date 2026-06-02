export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function formatRelativeDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffWeek < 5) return `${diffWeek}w ago`;
  if (diffMonth < 12) return `${diffMonth}mo ago`;

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function truncate(text, maxLength = 120) {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "…";
}

export function slugify(text) {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

const PLACEHOLDER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='225' viewBox='0 0 400 225'%3E%3Crect fill='%23f3f6fc' width='400' height='225'/%3E%3Ctext x='200' y='112' text-anchor='middle' fill='%2394a3b8' font-size='14' font-family='system-ui'%3EImage%3C/text%3E%3C/svg%3E";

export { PLACEHOLDER_SVG };

export function getImageUrl(item = {}) {
  return (
    item.og_image ||
    item.heroImage?.cloudinary_secure_url ||
    item.heroImage?.image_url ||
    item.heroImage?.url ||
    item.inlineImages?.[0]?.cloudinary_secure_url ||
    item.inlineImages?.[0]?.image_url ||
    item.inlineImages?.[0]?.url ||
    PLACEHOLDER_SVG
  );
}

export function getItemHref(item) {
  if (item.kind === "news") return `/news/${item.slug}`;
  if (item.kind === "reports" || item.kind === "report") return `/reports/${item.slug}`;
  return `/contents/${item.slug}`;
}

export function getFollowedAuthors() {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem("news-followed-authors") || "[]"); }
  catch { return []; }
}

export function toggleFollowAuthor(authorName) {
  const list = getFollowedAuthors();
  const idx = list.indexOf(authorName);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(authorName);
  try { localStorage.setItem("news-followed-authors", JSON.stringify(list)); } catch {}
  return list;
}

export function isAuthorFollowed(authorName) {
  return getFollowedAuthors().includes(authorName);
}
