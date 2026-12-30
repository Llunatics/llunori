import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RadarCard, type AnnouncementView } from './announcement-card';

/**
 * Homepage shelf: 4-card grid above the catalog,
 * corroborated-or-stronger records only, with a link to the full /radar.
 */
export function RadarShelf({ views }: { views: AnnouncementView[] }) {
  if (views.length === 0) return null;

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
            Radar Lisensi Terbaru
          </h2>
          <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
            {views.length} pengumuman penerbit terkini
          </p>
        </div>

        <Link
          href="/radar"
          className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-medium text-editorial-muted hover:text-editorial-title transition-colors py-1"
        >
          <span>Semua Pengumuman</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {views.slice(0, 4).map((v) => (
          <RadarCard key={v.announcement.id} item={v.announcement} view={v} />
        ))}
      </div>
    </section>
  );
}
