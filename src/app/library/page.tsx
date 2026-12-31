import { Suspense } from 'react';
import { getAllBooks, getAllSeries } from '@/lib/catalog-service';
import { LibraryView, LibraryViewSkeleton } from '@/components/library/library-view';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Koleksi & Wishlist — Llunori',
  description: 'Catat koleksi manga dan light novel pribadimu, simpan Wishlist, dan cek volume mana yang belum punya.',
};

export default function LibraryPage() {
  const allBooks = getAllBooks();
  const allSeries = getAllSeries();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 lln-view-enter">
      <Suspense fallback={<LibraryViewSkeleton />}>
        <LibraryView allBooks={allBooks} allSeries={allSeries} />
      </Suspense>
    </div>
  );
}
