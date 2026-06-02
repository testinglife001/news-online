import { notFound } from "next/navigation";
import StoryPage from "@/components/StoryPage";
import { getReport, getReportsList } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const items = await getReportsList();
  return Array.isArray(items) ? items.filter((item) => item.slug).map((item) => ({ slug: item.slug })) : [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = await getReport(slug);
  if (!item) return {};
  return buildPageMetadata({ ...item, kind: "reports" }, "reports");
}

export default async function ReportDetailPage({ params }) {
  const { slug } = await params;
  const item = await getReport(slug);
  if (!item) notFound();
  return <StoryPage item={{ ...item, kind: "reports" }} kind="reports" />;
}
