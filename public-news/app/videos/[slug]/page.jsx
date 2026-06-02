import { notFound } from "next/navigation";
import VideoDetailClient from "@/components/VideoDetailClient";
import { getVideoItem } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function VideoDetailPage({ params }) {
  const data = await getVideoItem(params.slug);
  if (!data) notFound();

  return <VideoDetailClient video={data.video} related={data.related} slug={params.slug} />;
}
