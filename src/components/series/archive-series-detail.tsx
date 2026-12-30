'use client';

import React from 'react';
import Link from 'next/link';
import { CoverImage } from '../books/cover-image';
import type { Series } from '@/lib/types';
import { Archive, ArrowLeft, ExternalLink, Languages, ShoppingBag } from 'lucide-react';

interface ArchiveSeriesDetailProps {
  series: Series;
}

/**
 * Detail view for KKI archive entries inside the unified /series/[slug] route.
 * The "Beli di Gramedia" button is intentionally DISABLED — archive titles
 * are not listed on gramedia.com.
 */
export function ArchiveSeriesDetail({ series }: ArchiveSeriesDetailProps) {
  const entry = series.archiveEntry;
  const cover = series.coverImage;
  const synopsisId = entry?.mu?.descriptionId;
  const synopsisEn = entry?.mu?.descriptionEn;

  const facts: Array<[string, string | null | undefined]> = [
    ['Pengarang', series.author],
    ['Ilustrator', series.illustrator],
    ['Penerbit Indonesia', series.publisherName],
    ['Demografi', entry?.demographic],
    ['Volume (INA)', entry?.volumesId ? `${entry.volumesId} vol` : null],
    ['Status (INA)', entry?.statusId],
    ['Vol. 1 Terbit', entry?.yearFirstVol],
    ['Jenis Kertas', entry?.paperType],
    [
      'Rentang Harga',
      entry?.priceMin && entry?.priceMax
        ? `${entry.priceMin} – ${entry.priceMax}`
        : entry?.priceMax || entry?.priceMin,
    ],
    ['Penerbit Jepang', entry?.publisherJp],
    ['Volume (Jepang)', entry?.volumesJp],
    ['Status (Jepang)', entry?.statusJp],
  ];

  return (
    <div className="space-y-8 pb-16">
      <div className="border-b border-border-subtle pb-3">
        <Link
          href="/series"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-editorial-muted hover:text-editorial-title transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Direktori Seri</span>
        </Link>
      </div>

      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col sm:flex-row gap-7 sm:gap-8">
          {/* Cover */}
          <div className="shrink-0 mx-auto sm:mx-0">
            <div className="relative w-44 sm:w-52 aspect-[2/3] rounded-xl overflow-hidden book-cover-frame">
              {cover ? (
                <CoverImage
                  src={cover}
                  fallbackSrc={entry?.pranalaCover}
                  alt={series.name}
                  width={208}
                  height={312}
                  imgClassName="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-surface-sunken">
                  <span className="block h-px w-8 bg-border-bold mb-4" aria-hidden="true" />
                  <span className="font-mono text-4xl font-semibold text-editorial-title leading-none">
                    {series.name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                  <span className="text-[11px] text-editorial-muted line-clamp-3 mt-3 leading-snug">
                    {series.name}
                  </span>
                  {series.author && (
                    <span className="text-[10px] text-editorial-faint truncate mt-1 max-w-full">
                      {series.author}
                    </span>
                  )}
                </div>
              )}
              <span className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-black/80 text-zinc-100 border border-white/10">
                Arsip
              </span>
            </div>

            <div className="mt-4 w-full max-w-[208px]">
              <button
                type="button"
                disabled
                title="Judul arsip ini tidak tersedia di Gramedia.com"
                aria-disabled="true"
                className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-lg text-xs font-medium bg-surface-sunken text-editorial-faint border border-border-subtle cursor-not-allowed opacity-70 select-none"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>Beli di Gramedia</span>
              </button>
              <p className="mt-2 text-[11px] font-mono text-editorial-faint text-center">
                Tidak tersedia di Gramedia
              </p>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 space-y-5 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-editorial-muted">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-raised border border-border-medium text-editorial-title text-[11px]">
                  <Archive className="w-3 h-3 text-editorial-muted" />
                  <span>Arsip — tidak tersedia di Gramedia</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-surface-sunken border border-border-subtle text-editorial-muted text-[11px]">
                  {series.type === 'LIGHT_NOVEL' ? 'Light Novel' : 'Manga'}
                </span>
              </div>

              <h1 className="mt-3 text-2xl sm:text-4xl font-semibold text-editorial-title tracking-[-0.025em] leading-[1.15]">
                {series.name}
              </h1>

              {series.author && (
                <p className="text-xs text-editorial-muted mt-2">
                  Pengarang: <span className="text-editorial-title font-medium">{series.author}</span>
                </p>
              )}

              {(synopsisId || synopsisEn) && (
                <div className="mt-4 max-w-2xl">
                  {synopsisId ? (
                    <>
                      <p className="text-xs sm:text-sm text-editorial-body leading-[1.7] whitespace-pre-line">
                        {synopsisId}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono text-editorial-faint">
                        <Languages className="w-3 h-3" />
                        Diterjemahkan otomatis dari MangaUpdates
                      </p>
                    </>
                  ) : (
                    <p className="text-xs sm:text-sm text-editorial-body leading-[1.7] whitespace-pre-line">
                      {synopsisEn}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Facts */}
            <div className="rounded-xl border border-border-subtle bg-surface-sunken p-4 max-w-2xl">
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
                {facts
                  .filter(([, v]) => v)
                  .map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-[11px] font-mono text-editorial-faint">{label}</dt>
                      <dd
                        className="text-xs text-editorial-title font-medium truncate mt-0.5 tabular-nums"
                        title={value as string}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
              <div className="mt-3 pt-3 border-t border-border-subtle flex flex-wrap items-center gap-x-4 gap-y-1">
                {entry?.mangaupdatesUrl && (
                  <a
                    href={entry.mangaupdatesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono text-editorial-title hover:underline underline-offset-4"
                  >
                    <span>MangaUpdates</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <span className="text-[11px] text-editorial-faint font-mono">
                  Sumber: Database Komunitas Kolektor Komik Indonesia
                </span>
              </div>
            </div>

            {entry?.notes && (
              <p className="text-xs text-editorial-muted max-w-2xl">
                <span className="font-mono text-editorial-faint">Catatan: </span>
                {entry.notes}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
