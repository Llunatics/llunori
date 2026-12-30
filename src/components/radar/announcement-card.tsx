'use client';

import React, { useState } from 'react';
import { CoverImage } from '@/components/books/cover-image';
import type { AnnouncementVerificationState, PublisherAnnouncement } from '@/lib/types';

export interface AnnouncementView {
  announcement: PublisherAnnouncement;
  state: AnnouncementVerificationState;
  badgeLabel: string;
  badgeClassName: string;
}

const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatDateId(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatSourceShortLabel(source: { sourceLabel: string; isProfileFallbackUrl?: boolean }): string {
  let label = source.sourceLabel || 'Sumber';
  label = label.replace(/\s*\(Profil Resmi.*?\)/i, '').trim();

  if (/kaori/i.test(label)) return 'KAORI Nusantara';
  if (/nippon club/i.test(label)) return 'Nippon Club';
  if (/comifuro.*(?:slide|panel)/i.test(label)) return 'Panel Comifuro 23';
  if (/rekap.*comifuro/i.test(label)) return 'Rekap Komunitas CF23';
  if (/m&c!.*pdkt/i.test(label)) return 'm&c! PDKT (@mncgramedia)';
  if (/pgi.*situs|pgi.*official|phoenixgramedia/i.test(label)) return 'PGI Official';
  if (/gramedia blog/i.test(label)) return 'Gramedia Blog';
  if (/elex media.*teaser|carousel teaser/i.test(label)) return 'Elex Media Teaser';
  if (/perpusnas/i.test(label)) return 'Perpusnas ISBN';

  if (label.length > 28) {
    const parts = label.split(/—|-|\|/);
    if (parts[0].trim().length >= 4) return parts[0].trim();
    return label.slice(0, 26) + '…';
  }
  return label;
}

export function cleanExpectedDate(raw?: string): string {
  if (!raw) return 'Segera';
  let cleaned = raw.replace(/^Pre-order\s+(?:Special\s+Set\s+)?(?:\d+[–\-]\d+\s+)?/i, '').trim();
  cleaned = cleaned.replace(/^Pre-order\s+/i, '').trim();
  cleaned = cleaned
    .replace(/Desember/i, 'Des')
    .replace(/November/i, 'Nov')
    .replace(/Oktober/i, 'Okt')
    .replace(/September/i, 'Sep')
    .replace(/Agustus/i, 'Agu')
    .replace(/Juli/i, 'Jul')
    .replace(/Juni/i, 'Jun')
    .replace(/Maret/i, 'Mar')
    .replace(/Januari/i, 'Jan');
  return cleaned || 'Segera';
}

export function getStatusBadgeStyle(state: AnnouncementVerificationState) {
  switch (state) {
    case 'OFFICIALLY_CONFIRMED':
      return {
        label: 'Resmi Penerbit',
        className: 'bg-accent text-accent-fg border border-accent',
        dotClassName: 'bg-accent-fg',
      };
    case 'DATED_ISBN':
      return {
        label: 'Terdaftar ISBN',
        className: 'bg-accent text-accent-fg border border-accent',
        dotClassName: 'bg-accent-fg',
      };
    case 'CORROBORATED':
      return {
        label: 'Terkonfirmasi',
        className: 'bg-surface-raised text-editorial-title border border-border-medium',
        dotClassName: 'bg-editorial-title',
      };
    case 'SPOTTED':
      return {
        label: 'Pantauan Awal',
        className: 'bg-surface-sunken text-editorial-muted border border-dashed border-border-medium',
        dotClassName: 'bg-editorial-muted',
      };
    case 'RELEASED_GRADUATED':
      return {
        label: 'Sudah Terbit',
        className: 'bg-surface-raised text-editorial-body border border-border-subtle',
        dotClassName: 'bg-editorial-body',
      };
    case 'STALE_HOLD':
    default:
      return {
        label: 'Belum Ada Kabar',
        className: 'bg-surface-sunken text-editorial-faint border border-border-subtle',
        dotClassName: 'bg-editorial-faint',
      };
  }
}

/**
 * Cover-led Radar Card with 5 clean elements:
 * 1. State label
 * 2. Title
 * 3. Original title (if distinct)
 * 4. Meta line: publisher · format · expected date
 * 5. Pinned Source (N): attribution
 */
export function RadarCard({
  item: itemProp,
  view,
}: {
  item?: PublisherAnnouncement;
  view?: AnnouncementView;
  compact?: boolean;
}) {
  const [sourcesExpanded, setSourcesExpanded] = useState(false);
  const item = itemProp || view?.announcement;

  if (!item) return null;

  const state = view?.state || item.state;
  const statusBadgeStyle = getStatusBadgeStyle(state);

  const publisherLabel =
    item.publisherShortName ||
    (item.publisherId === 'pub_pgi'
      ? 'PGI'
      : item.publisherId === 'pub_mnc'
        ? 'm&c!'
        : 'Elex Media');
  const formatLabel = item.category;
  const expectedDateLabel = cleanExpectedDate(item.expectedReleaseWindow);

  const showOriginalTitle = Boolean(
    item.originalTitle &&
      item.originalTitle.toLowerCase() !== item.title.toLowerCase(),
  );

  const visibleSources = sourcesExpanded ? item.sources : item.sources.slice(0, 2);
  const hiddenSourceCount = Math.max(0, item.sources.length - 2);

  return (
    <article
      data-testid="radar-card"
      className="group relative flex items-start gap-4 sm:gap-5 rounded-2xl border border-border-subtle bg-surface hover:border-border-medium hover:bg-surface-raised/40 p-4 sm:p-5 transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
    >
      {/* Left: Cover Thumbnail */}
      <div
        data-testid="radar-card-cover"
        className="relative aspect-[2/3] w-20 sm:w-24 shrink-0 rounded-xl overflow-hidden book-cover-frame group-hover:-translate-y-0.5"
      >
        <CoverImage
          src={item.coverUrl || item.coverImage || undefined}
          alt={item.title}
          width={96}
          height={144}
          sizes="(max-width: 640px) 80px, 96px"
          imgClassName="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </div>

      {/* Right: 5-Element Stack */}
      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-0.5">
        <div>
          <div className="flex items-center">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${statusBadgeStyle.className}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadgeStyle.dotClassName}`} />
              <span>{statusBadgeStyle.label}</span>
            </span>
          </div>

          <h3 className="mt-2 text-base sm:text-lg font-semibold text-editorial-title leading-[1.28] tracking-[-0.015em] line-clamp-2">
            {item.title}
          </h3>

          {showOriginalTitle && (
            <p className="mt-1 text-xs text-editorial-muted line-clamp-1">
              {item.originalTitle}
            </p>
          )}

          <p
            data-testid="radar-card-meta"
            className="mt-2 text-xs font-mono text-editorial-body line-clamp-1 tabular-nums"
          >
            {[publisherLabel, formatLabel, expectedDateLabel].filter(Boolean).join(' · ')}
          </p>
        </div>

        {/* Source (N): Attribution */}
        <div
          data-testid="radar-card-sources"
          className="mt-3 pt-2.5 border-t border-border-subtle flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-editorial-muted"
        >
          <span className="font-mono text-[10px] text-editorial-faint tabular-nums">
            Source ({item.sources.length}):
          </span>
          {visibleSources.map((src, idx) => (
            <React.Fragment key={`${src.url}-${idx}`}>
              {idx > 0 && <span aria-hidden="true" className="text-editorial-faint">·</span>}
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                title={src.evidenceNote || src.sourceLabel}
                className="inline-flex items-center gap-0.5 text-[11px] text-editorial-body hover:text-editorial-title underline decoration-border-bold hover:decoration-editorial-title underline-offset-4 transition-colors"
              >
                <span>{formatSourceShortLabel(src)}</span>
                <span aria-hidden="true" className="text-[9px] text-editorial-muted">↗</span>
              </a>
            </React.Fragment>
          ))}
          {hiddenSourceCount > 0 && !sourcesExpanded && (
            <button
              type="button"
              onClick={() => setSourcesExpanded(true)}
              className="rounded-md bg-surface-raised hover:bg-border-subtle px-1.5 py-0.5 font-mono text-[10px] text-editorial-body transition-colors tabular-nums"
            >
              +{hiddenSourceCount}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export const AnnouncementCard = RadarCard;
