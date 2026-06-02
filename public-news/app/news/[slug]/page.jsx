import { notFound } from "next/navigation";
import StoryPage from "@/components/StoryPage";
import { getNews, getNewsList } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const items = await getNewsList();
  return Array.isArray(items) ? items.filter((item) => item.slug).map((item) => ({ slug: item.slug })) : [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = await getNews(slug);
  if (!item) return {};
  return buildPageMetadata({ ...item, kind: "news" }, "news");
}

export default async function NewsDetailPage({ params }) {
  const { slug } = await params;
  const item = await getNews(slug);
  if (!item) notFound();
  return <StoryPage item={{ ...item, kind: "news" }} kind="news" />;
}
