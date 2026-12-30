import type { Metadata } from 'next';
import {
  getActiveAnnouncements,
  getGraduatedAnnouncements,
  getStaleAnnouncements,
  toAnnouncementView,
} from '@/lib/announcement-service';
import { RadarList } from '@/components/radar/radar-list';

export const metadata: Metadata = {
  title: 'Radar Lisensi — Llunori',
  description:
    'Info pengumuman lisensi manga & light novel baru dari PGI, m&c!, dan Elex Media, lengkap dengan link sumbernya.',
};

export default function RadarPage() {
  const now = new Date();
  const active = getActiveAnnouncements(now).map((a) => toAnnouncementView(a, now));
  const stale = getStaleAnnouncements(now).map((a) => toAnnouncementView(a, now));
  const graduated = getGraduatedAnnouncements(now).map((a) =>
    toAnnouncementView(a, now),
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 pb-8 lln-view-enter">
      <header className="max-w-3xl space-y-3">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.1] text-editorial-title text-balance">
          Radar Lisensi
        </h1>
        <p className="text-sm sm:text-base text-editorial-body leading-relaxed max-w-2xl">
          Info lisensi manga &amp; light novel baru dari PGI, m&amp;c!, dan Elex Media — mulai dari pengumuman event, teaser resmi, sampai pendaftaran ISBN, lengkap dengan link sumbernya.
        </p>
      </header>

      <RadarList active={active} stale={stale} graduated={graduated} />
    </div>
  );
}
