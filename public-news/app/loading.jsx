import { HeroSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <HeroSkeleton />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse space-y-3">
              <div className="bg-soft rounded-lg h-48 animate-shimmer bg-gradient-to-r from-soft via-line/40 to-soft bg-[length:200%_100%]" />
              <div className="h-3 bg-soft rounded w-16 animate-shimmer bg-gradient-to-r from-soft via-line/40 to-soft bg-[length:200%_100%]" />
              <div className="h-5 bg-soft rounded w-3/4 animate-shimmer bg-gradient-to-r from-soft via-line/40 to-soft bg-[length:200%_100%]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
