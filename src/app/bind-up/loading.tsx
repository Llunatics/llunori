export default function BindUpLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-8">
      <div className="space-y-3 border-b border-border-subtle pb-7">
        <div className="h-9 w-72 max-w-full cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-96 max-w-full cover-skeleton-flat rounded" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-6 h-10 cover-skeleton-flat rounded-lg" />
        <div className="sm:col-span-3 h-10 cover-skeleton-flat rounded-lg" />
        <div className="sm:col-span-3 h-10 cover-skeleton-flat rounded-lg" />
      </div>
      <div className="rounded-2xl border border-border-subtle bg-surface divide-y divide-border-subtle overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4 sm:p-5">
            <div className="w-12 aspect-[2/3] cover-skeleton-flat rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-32 cover-skeleton-flat rounded" />
              <div className="h-4 w-56 max-w-full cover-skeleton-flat rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
