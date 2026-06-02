import { Skeleton, CardSkeleton } from "./Skeleton";

export function HeroSkeleton() {
  return (
    <div className="rounded-xl h-[400px]">
      <Skeleton className="w-full h-full rounded-xl" />
    </div>
  );
}

export function ListingPageSkeleton() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Skeleton className="h-3 w-32 mb-8 rounded" />
        <Skeleton className="h-7 w-40 mb-6 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ArticlePageSkeleton() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Skeleton className="h-3 w-48 mb-8 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-8">
          <div className="space-y-4">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-10 w-full rounded" />
            <Skeleton className="h-10 w-4/5 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-2/3 rounded" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-[400px] w-full rounded-lg mt-6" />
            <div className="space-y-2 mt-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full rounded" />
              ))}
            </div>
          </div>
          <div className="hidden lg:block space-y-6">
            <Skeleton className="h-6 w-32 rounded" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="w-14 h-14 rounded shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-full rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
