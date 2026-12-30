export default function BookDetailLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 space-y-10">
      <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-3">
        <div className="h-4 w-40 cover-skeleton-flat rounded" />
        <div className="h-4 w-28 cover-skeleton-flat rounded" />
      </div>

      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-8 lg:p-10">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4 flex flex-col items-center md:items-start">
            <div className="aspect-[2/3] w-44 sm:w-56 md:w-full max-w-[248px] rounded-xl cover-skeleton-flat border border-border-subtle" />
            <div className="flex items-center gap-2 mt-4 w-full max-w-[248px]">
              <div className="h-10 flex-1 rounded-lg cover-skeleton-flat" />
              <div className="h-10 w-10 rounded-lg cover-skeleton-flat" />
              <div className="h-10 w-10 rounded-lg cover-skeleton-flat" />
            </div>
          </div>
          <div className="md:col-span-8 space-y-4 w-full">
            <div className="h-3.5 w-52 cover-skeleton-flat rounded" />
            <div className="h-9 w-2/3 cover-skeleton-flat rounded-lg" />
            <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-surface-sunken border border-border-subtle p-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-16 cover-skeleton-flat rounded" />
                  <div className="h-5 w-24 cover-skeleton-flat rounded" />
                </div>
              ))}
            </div>
            <div className="space-y-2.5 pt-2 max-w-[65ch]">
              <div className="h-3.5 w-full cover-skeleton-flat rounded" />
              <div className="h-3.5 w-full cover-skeleton-flat rounded" />
              <div className="h-3.5 w-4/5 cover-skeleton-flat rounded" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[2/3] cover-skeleton-flat rounded-xl border border-border-subtle"
          />
        ))}
      </div>
    </div>
  );
}
