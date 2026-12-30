export default function SearchLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-8">
      <div className="h-36 w-full rounded-2xl border border-border-subtle cover-skeleton-flat" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[2/3] w-full cover-skeleton-flat rounded-xl border border-border-subtle" />
            <div className="space-y-2">
              <div className="h-3 w-full cover-skeleton-flat rounded" />
              <div className="h-3 w-2/3 cover-skeleton-flat rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
