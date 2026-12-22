export default function BookCardSkeleton() {
  return (
    <div className="hh-surface-card overflow-hidden flex flex-col h-full" aria-hidden="true">
      <div className="skeleton aspect-[2/3] w-full rounded-none" />
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="skeleton h-4 w-20 rounded-md" />
          <div className="skeleton h-5 w-full rounded-md" />
          <div className="skeleton h-5 w-4/5 rounded-md" />
          <div className="skeleton h-3.5 w-1/2 rounded-md" />
        </div>
        <div className="space-y-2.5 pt-2.5 border-t border-base-300/70">
          <div className="skeleton h-3.5 w-28 rounded-md" />
          <div className="flex items-center justify-between gap-2">
            <div className="skeleton h-6 w-24 rounded-md" />
            <div className="skeleton h-8 w-22 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
