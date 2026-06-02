import { notFound } from "next/navigation";
import StoryPage from "@/components/StoryPage";
import { getContent, getContentList } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const items = await getContentList();
  return Array.isArray(items) ? items.filter((item) => item.slug).map((item) => ({ slug: item.slug })) : [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = await getContent(slug);
  if (!item) return {};
  return buildPageMetadata({ ...item, kind: "contents" }, "contents");
}

export default async function ContentDetailPage({ params }) {
  const { slug } = await params;
  const item = await getContent(slug);
  if (!item) notFound();
  return <StoryPage item={{ ...item, kind: "contents" }} kind="contents" />;
}
