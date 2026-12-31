export default function CalendarLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-7">
        <div className="h-9 w-56 cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-96 max-w-full cover-skeleton-flat rounded" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-border-subtle bg-surface p-4 space-y-3">
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg cover-skeleton-flat" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-border-subtle bg-surface p-4 space-y-3">
          <div className="h-5 w-40 cover-skeleton-flat rounded" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl cover-skeleton-flat" />
          ))}
        </div>
      </div>
    </div>
  );
}
