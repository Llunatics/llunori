import { ReleaseFeedSkeleton } from '@/components/feed/release-feed';

export default function Loading() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8">
      <ReleaseFeedSkeleton />
    </div>
  );
}
