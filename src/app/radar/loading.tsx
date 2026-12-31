export default function RadarLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-7">
        <div className="h-9 w-72 max-w-full cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-96 max-w-full cover-skeleton-flat rounded" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl border border-border-subtle cover-skeleton-flat"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-border-subtle bg-surface p-5 flex gap-4"
          >
            <div className="w-20 sm:w-24 aspect-[2/3] shrink-0 rounded-xl cover-skeleton-flat" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-24 rounded cover-skeleton-flat" />
              <div className="h-5 w-3/4 rounded cover-skeleton-flat" />
              <div className="h-3.5 w-1/2 rounded cover-skeleton-flat" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
