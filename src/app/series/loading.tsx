export default function SeriesLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-7">
        <div className="h-9 w-56 cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-96 max-w-full cover-skeleton-flat rounded" />
      </div>
      <div className="flex gap-2.5">
        <div className="h-10 flex-1 cover-skeleton-flat rounded-lg" />
        <div className="h-10 w-24 cover-skeleton-flat rounded-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-xl border border-border-subtle cover-skeleton-flat"
          />
        ))}
      </div>
    </div>
  );
}
