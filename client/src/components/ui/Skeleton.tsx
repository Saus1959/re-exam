type SkeletonProps = {
  className?: string;
};

const ROW_ITEMS = [
  { id: "row-1", labelWidth: "w-40" },
  { id: "row-2", labelWidth: "w-52" },
  { id: "row-3", labelWidth: "w-36" },
  { id: "row-4", labelWidth: "w-44" },
];

const CARD_IDS = ["card-1", "card-2", "card-3"];

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800 ${className}`.trim()}
    />
  );
}

export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {CARD_IDS.map((id) => (
          <Skeleton key={id} className="h-24 w-full rounded-xl" />
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
        <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {ROW_ITEMS.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-4 py-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className={`h-4 ${item.labelWidth}`} />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading...</span>
    </div>
  );
}
