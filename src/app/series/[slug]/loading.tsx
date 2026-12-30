import { SeriesDetailSkeleton } from '@/components/series/series-detail';

export default function SeriesSlugLoading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8">
      <SeriesDetailSkeleton />
    </div>
  );
}
