'use client';

import React from 'react';
import { ReleaseCard } from './release-card';
import { Book } from '@/lib/types';

interface BookCardProps {
  book: Book;
  variant?: 'standard' | 'compact';
}

export const BookCard = React.memo(function BookCard({
  book,
  variant = 'standard',
}: BookCardProps) {
  return <ReleaseCard book={book} variant={variant} />;
});

export function ReleaseCardSkeleton({
  variant = 'standard',
}: {
  variant?: 'standard' | 'compact';
}) {
  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-3 p-2 rounded-xl bg-surface">
        <div className="aspect-[2/3] w-11 rounded-lg cover-skeleton-flat shrink-0" />
        <div className="flex-1 space-y-2 py-1">
          <div className="h-2.5 w-20 cover-skeleton-flat rounded" />
          <div className="h-3.5 w-36 cover-skeleton-flat rounded" />
          <div className="h-2.5 w-16 cover-skeleton-flat rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-3">
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden border border-border-subtle cover-skeleton-flat" />
      <div className="space-y-2">
        <div className="flex justify-between">
          <div className="h-2.5 w-16 cover-skeleton-flat rounded" />
          <div className="h-2.5 w-14 cover-skeleton-flat rounded" />
        </div>
        <div className="h-3.5 w-full cover-skeleton-flat rounded" />
        <div className="h-3.5 w-3/4 cover-skeleton-flat rounded" />
        <div className="h-3 w-16 cover-skeleton-flat rounded" />
      </div>
    </div>
  );
}

export const BookCardSkeleton = ReleaseCardSkeleton;

export function CatalogGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
      {Array.from({ length: count }).map((_, i) => (
        <ReleaseCardSkeleton key={i} />
      ))}
    </div>
  );
}
