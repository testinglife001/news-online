import Breadcrumb from "@/components/ui/Breadcrumb";
import VideoGallery from "@/components/ui/VideoGallery";
import { getVideos } from "@/lib/api";
import { site } from "@/lib/site";

export const metadata = { title: "Videos" };

export default async function VideosPage() {
  const videos = await getVideos();

  return (
    <section className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb
          items={[
            { name: "Home", url: site.url },
            { name: "Videos", url: `${site.url}/videos` },
          ]}
        />
        <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-6">
          <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
          <h1 className="font-serif text-[28px] m-0">
            Videos
          </h1>
        </div>

        {videos.length > 0 ? (
          <VideoGallery videos={videos} title="" />
        ) : (
          <div className="border border-line bg-soft text-muted p-6 rounded mt-6 text-center">
            No videos available.
          </div>
        )}
      </div>
    </section>
  );
}
