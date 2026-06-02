const base = "animate-pulse rounded bg-slate-200";

export const Skeleton = ({ className = "", ...props }) => (
  <div className={`${base} ${className}`} {...props} />
);

export const TextSkeleton = ({ lines = 3, className = "" }) => (
  <div className={`space-y-2 ${className}`}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={`h-3 ${i === lines - 1 ? "w-3/4" : "w-full"}`}
      />
    ))}
  </div>
);

export const CardSkeleton = ({ className = "" }) => (
  <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
    <Skeleton className="mb-3 h-4 w-1/3" />
    <TextSkeleton lines={2} />
    <Skeleton className="mt-4 h-8 w-1/4 rounded-lg" />
  </div>
);

export const TableSkeleton = ({ rows = 5, cols = 4, className = "" }) => (
  <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>
    <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
      <div className="flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-4 border-b border-slate-100 px-4 py-4 last:border-b-0">
        {Array.from({ length: cols }).map((_, j) => (
          <Skeleton key={j} className={`h-3 flex-1 ${j === 0 ? "w-2/5" : ""}`} />
        ))}
      </div>
    ))}
  </div>
);

export const DashboardSkeleton = ({ className = "" }) => (
  <div className={`space-y-6 ${className}`}>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Skeleton className="mb-2 h-3 w-1/2" />
          <Skeleton className="h-8 w-1/3" />
        </div>
      ))}
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <Skeleton className="mb-4 h-4 w-1/4" />
      <Skeleton className="mb-2 h-3 w-full" />
      <Skeleton className="mb-2 h-3 w-5/6" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  </div>
);

export const FormSkeleton = ({ fields = 4, className = "" }) => (
  <div className={`space-y-5 ${className}`}>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="mb-5">
          <Skeleton className="mb-1.5 h-3 w-1/6" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="mt-6 h-10 w-1/4 rounded-lg" />
    </div>
  </div>
);

export const SettingsSkeleton = ({ className = "" }) => (
  <div className={`space-y-6 ${className}`}>
    <div>
      <Skeleton className="mb-2 h-5 w-1/4" />
      <Skeleton className="h-3 w-2/3" />
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="mb-5">
          <Skeleton className="mb-1.5 h-3 w-1/5" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="mt-6 h-10 w-1/4 rounded-lg" />
    </div>
  </div>
);

export const NavCMSSkeleton = ({ className = "" }) => (
  <div className={`space-y-6 ${className}`}>
    <div className="flex items-center justify-between">
      <div>
        <Skeleton className="mb-2 h-5 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-10 w-28 rounded-lg" />
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="mb-4 flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-lg" />
          <div className="flex-1">
            <Skeleton className="mb-1.5 h-3 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);
