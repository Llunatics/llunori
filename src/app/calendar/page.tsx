import { getAllBooks, getPublishers } from '@/lib/catalog-service';
import { CalendarView } from '@/components/calendar/calendar-view';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kalender Rilis — Llunori',
  description: 'Jadwal terbit manga dan light novel resmi Indonesia dari Elex Media Komputindo, m&c!, dan Phoenix Gramedia Indonesia.',
};

export default function CalendarPage() {
  const books = getAllBooks();
  const publishers = getPublishers();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 lln-view-enter">
      <CalendarView books={books} publishers={publishers} />
    </div>
  );
}
