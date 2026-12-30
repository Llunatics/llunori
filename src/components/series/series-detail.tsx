'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CoverImage } from '../books/cover-image';
import { Series, Book, KkiEnrichment } from '@/lib/types';
import { KkiDataBlock } from './kki-data-block';
import { useCollection } from '@/hooks/use-collection';
import { ReleaseCard } from '@/components/books/release-card';
import { SegmentedTabs, type SegmentedTabOption } from '@/components/motion/segmented-tabs';
import { formatRupiah, formatDateWIB } from '@/lib/formatters';
import { cleanStorySynopsis, isBoilerplateSynopsis } from '@/lib/data/synopsis-cleaner';
import { EASE_OUT } from '@/lib/ease';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Check,
  Plus,
  BookOpen,
  X,
} from 'lucide-react';

interface SeriesDetailProps {
  series: Series;
  books: Book[];
  kkiEnrichment?: KkiEnrichment;
  crossLink?: { href: string; label: string } | null;
}

type VolumeState = 'OWNED' | 'RELEASED' | 'UPCOMING' | 'UNKNOWN_GAP';

interface VolumeSlot {
  volNum: number;
  state: VolumeState;
  book?: Book;
}

export const SeriesDetail = React.memo(function SeriesDetail({
  series,
  books,
  kkiEnrichment,
  crossLink,
}: SeriesDetailProps) {
  const { isOwned, toggleOwned, isLoaded } = useCollection();
  const reduce = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'ALL' | 'MISSING' | 'SPECIAL'>('ALL');
  const [selectedSlot, setSelectedSlot] = useState<VolumeSlot | null>(null);
  const [expandedGapRuns, setExpandedGapRuns] = useState<Set<string>>(new Set());

  const sortedBooks = useMemo(() => {
    return [...books].sort((a, b) => (a.volume ?? 0) - (b.volume ?? 0));
  }, [books]);

  const ownedBookIds = useMemo(() => {
    if (!isLoaded) return new Set<string>();
    return new Set(sortedBooks.filter((b) => isOwned(b.id)).map((b) => b.id));
  }, [sortedBooks, isOwned, isLoaded]);

  const missingFromCollection = useMemo(() => {
    if (!isLoaded || sortedBooks.length === 0) return [];
    return sortedBooks.filter((b) => !isOwned(b.id));
  }, [sortedBooks, isOwned, isLoaded]);

  const specialEditions = useMemo(() => {
    return sortedBooks.filter(
      (b) => b.isSetVariant || (b.editionType && b.editionType !== 'REGULAR'),
    );
  }, [sortedBooks]);

  const displayedBooks = useMemo(() => {
    if (activeTab === 'MISSING') return missingFromCollection;
    if (activeTab === 'SPECIAL') return specialEditions;
    return sortedBooks;
  }, [activeTab, sortedBooks, missingFromCollection, specialEditions]);

  const progressPercent = Math.min(
    100,
    sortedBooks.length > 0 ? Math.round((ownedBookIds.size / sortedBooks.length) * 100) : 0,
  );

  // Gap Recovery Matrix: Calculate sequence from 1 to max volume
  const volumeMatrix = useMemo<VolumeSlot[]>(() => {
    const volMap = new Map<number, Book>();
    let maxVol = 0;

    const isVariant = (b: Book) =>
      b.isSetVariant ||
      (b.editionType && b.editionType !== 'REGULAR') ||
      !Number.isInteger(b.volume ?? 0);
    for (const b of sortedBooks) {
      if (typeof b.volume === 'number' && b.volume > 0) {
        const existing = volMap.get(b.volume);
        if (
          !existing ||
          (isLoaded && isOwned(b.id)) ||
          (isVariant(existing) && !isVariant(b))
        ) {
          volMap.set(b.volume, b);
        }
        if (b.volume > maxVol) maxVol = b.volume;
      }
    }

    if (maxVol === 0) return [];

    const slots: VolumeSlot[] = [];
    for (let v = 1; v <= maxVol; v++) {
      const book = volMap.get(v);
      if (book) {
        let state: VolumeState = 'RELEASED';
        if (isLoaded && isOwned(book.id)) {
          state = 'OWNED';
        } else if (book.status === 'PREORDER') {
          state = 'UPCOMING';
        }
        slots.push({ volNum: v, state, book });
      } else {
        slots.push({ volNum: v, state: 'UNKNOWN_GAP' });
      }
    }
    return slots;
  }, [sortedBooks, isOwned, isLoaded]);

  const gapSlots = useMemo(() => {
    return volumeMatrix.filter((s) => s.state === 'UNKNOWN_GAP');
  }, [volumeMatrix]);

  type MatrixItem =
    | { kind: 'slot'; slot: VolumeSlot }
    | { kind: 'gaprun'; start: number; end: number; count: number };

  const matrixItems = useMemo<MatrixItem[]>(() => {
    if (gapSlots.length <= 12) {
      return volumeMatrix.map((slot) => ({ kind: 'slot' as const, slot }));
    }
    const items: MatrixItem[] = [];
    let i = 0;
    while (i < volumeMatrix.length) {
      const slot = volumeMatrix[i];
      if (slot.state === 'UNKNOWN_GAP') {
        let j = i;
        while (j + 1 < volumeMatrix.length && volumeMatrix[j + 1].state === 'UNKNOWN_GAP') j++;
        const runLength = j - i + 1;
        if (runLength >= 5) {
          items.push({
            kind: 'gaprun',
            start: slot.volNum,
            end: volumeMatrix[j].volNum,
            count: runLength,
          });
        } else {
          for (let k = i; k <= j; k++) items.push({ kind: 'slot', slot: volumeMatrix[k] });
        }
        i = j + 1;
      } else {
        items.push({ kind: 'slot', slot });
        i++;
      }
    }
    return items;
  }, [volumeMatrix, gapSlots.length]);

  const toggleGapRun = (key: string) => {
    setExpandedGapRuns((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const activeSlot = useMemo(() => {
    if (!selectedSlot) return null;
    return volumeMatrix.find((s) => s.volNum === selectedSlot.volNum) ?? selectedSlot;
  }, [selectedSlot, volumeMatrix]);

  return (
    <div className="space-y-10 sm:space-y-14 pb-16">
      {/* 1. Back Navigation */}
      <div className="border-b border-border-subtle pb-3">
        <Link
          href="/series"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-editorial-muted hover:text-editorial-title transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Direktori Seri</span>
        </Link>
      </div>

      {/* 2. Series Architectural Header */}
      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col md:flex-row gap-7 lg:gap-10 items-start">
          {/* Cover */}
          <div className="relative aspect-[2/3] w-40 sm:w-48 shrink-0 rounded-xl overflow-hidden book-cover-frame mx-auto md:mx-0">
            <CoverImage
              src={series.coverImage || kkiEnrichment?.muCover}
              fallbackSrc={kkiEnrichment?.muCover}
              alt={series.name}
              width={192}
              height={288}
              imgClassName="w-full h-full object-cover"
            />
            <span className="pointer-events-none absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-black/80 text-zinc-100 border border-white/10">
              {series.type === 'LIGHT_NOVEL' ? 'Light Novel' : 'Manga'}
            </span>
          </div>

          {/* Series Info */}
          <div className="flex-1 min-w-0 space-y-5 w-full">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-editorial-muted">
                <span className="font-medium text-editorial-title">{series.publisherName}</span>
                <span className="text-editorial-faint">·</span>
                <span>{series.type === 'LIGHT_NOVEL' ? 'Light Novel' : 'Manga'}</span>
                <span className="text-editorial-faint">·</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-surface-raised border border-border-medium text-editorial-title">
                  {series.status === 'COMPLETED' ? 'Tamat' : 'Berjalan'}
                </span>
                <span className="text-editorial-faint">·</span>
                <span className="tabular-nums">{sortedBooks.length} Volume Terdata</span>
              </div>

              <h1 className="mt-3 text-2xl sm:text-4xl font-semibold text-editorial-title tracking-[-0.025em] leading-[1.15]">
                {series.name}
              </h1>

              {series.originalTitle && series.originalTitle !== series.name && (
                <p className="text-xs sm:text-sm text-editorial-muted mt-1.5">
                  {series.originalTitle}
                </p>
              )}

              {series.author && (
                <p className="text-xs text-editorial-muted mt-2.5">
                  Pengarang: <span className="text-editorial-title font-medium">{series.author}</span>
                </p>
              )}

              {(() => {
                const rawDesc = cleanStorySynopsis(series.description);
                const muDesc = (
                  kkiEnrichment?.muDescriptionId ||
                  kkiEnrichment?.muDescriptionEn ||
                  ''
                ).trim();
                const effectiveDesc =
                  rawDesc && !isBoilerplateSynopsis(rawDesc)
                    ? rawDesc
                    : muDesc || rawDesc;
                if (!effectiveDesc) return null;
                return (
                  <p className="text-xs sm:text-sm text-editorial-body mt-4 line-clamp-3 leading-[1.7] max-w-2xl">
                    {effectiveDesc}
                  </p>
                );
              })()}

              {kkiEnrichment && <KkiDataBlock enrichment={kkiEnrichment} />}

              {crossLink && (
                <div className="mt-4">
                  <Link
                    href={crossLink.href}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-surface-raised hover:bg-border-subtle border border-border-medium text-editorial-title transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-editorial-muted" />
                    <span>{crossLink.label}</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Collection Progress & Gap Recovery Matrix */}
            <div className="pt-5 border-t border-border-subtle space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-mono text-editorial-title font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-editorial-muted" />
                  <span>Koleksi Seri Ini</span>
                </span>
                <span className="font-mono text-xs text-editorial-muted tabular-nums">
                  <strong className="text-editorial-title font-semibold">
                    {ownedBookIds.size}
                  </strong>{' '}
                  dari {sortedBooks.length} volume ({progressPercent}%)
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-surface-sunken overflow-hidden">
                <motion.div
                  className="h-full bg-accent rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                />
              </div>

              {/* Volume Sequence Matrix */}
              {volumeMatrix.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-editorial-muted">
                    <span>Urutan volume</span>
                    <div className="flex flex-wrap items-center gap-3 text-[10px]">
                      <span className="flex items-center gap-1">
                        <span className="text-editorial-title font-bold">●</span> Dimiliki
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="text-editorial-muted">○</span> Terbit
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="text-editorial-title">◌</span> Pre-order
                      </span>
                      {gapSlots.length > 0 && (
                        <span className="flex items-center gap-1">
                          <span className="text-danger font-bold">—</span> Belum terdata
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {matrixItems.map((item) => {
                      if (item.kind === 'gaprun') {
                        const runKey = `${item.start}-${item.end}`;
                        const isExpanded = expandedGapRuns.has(runKey);
                        if (isExpanded) {
                          return (
                            <React.Fragment key={runKey}>
                              {volumeMatrix
                                .filter((s) => s.volNum >= item.start && s.volNum <= item.end)
                                .map((slot) => {
                                  const isSelected = selectedSlot?.volNum === slot.volNum;
                                  return (
                                    <button
                                      key={slot.volNum}
                                      type="button"
                                      onClick={() => setSelectedSlot(slot)}
                                      className={`min-w-7 h-7 px-1.5 rounded-md text-xs font-mono tabular-nums transition-colors flex items-center justify-center gap-1 ${
                                        isSelected
                                          ? 'ring-1 ring-accent bg-surface-raised text-editorial-title'
                                          : 'bg-danger/10 text-danger border border-danger/25 hover:bg-danger/15'
                                      }`}
                                      title={`Vol. ${slot.volNum} (${slot.state})`}
                                    >
                                      <span className="text-[10px]">—</span>
                                      <span className="font-semibold">{slot.volNum}</span>
                                    </button>
                                  );
                                })}
                              <button
                                type="button"
                                onClick={() => toggleGapRun(runKey)}
                                className="h-7 px-2 rounded-md text-[10px] font-mono bg-surface-raised text-editorial-muted border border-border-subtle hover:text-editorial-title transition-colors"
                              >
                                Ringkas ↑
                              </button>
                            </React.Fragment>
                          );
                        }
                        return (
                          <button
                            key={runKey}
                            type="button"
                            onClick={() => toggleGapRun(runKey)}
                            className="h-7 px-2.5 rounded-md text-[11px] font-mono tabular-nums bg-danger/10 text-danger border border-danger/25 border-dashed hover:bg-danger/15 transition-colors flex items-center gap-1.5"
                            title={`${item.count} volume belum ada di katalog`}
                          >
                            <span>—</span>
                            <span className="font-semibold">
                              Vol. {item.start}–{item.end}
                            </span>
                            <span className="opacity-75">(Belum terdata · Lihat)</span>
                          </button>
                        );
                      }

                      const slot = item.slot;
                      const isSelected = selectedSlot?.volNum === slot.volNum;
                      return (
                        <button
                          key={slot.volNum}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`min-w-7 h-7 px-1.5 rounded-md text-xs font-mono tabular-nums transition-colors flex items-center justify-center gap-1 ${
                            isSelected
                              ? 'ring-1 ring-accent bg-surface-raised text-editorial-title'
                              : slot.state === 'OWNED'
                                ? 'bg-accent text-accent-fg font-semibold'
                                : slot.state === 'UPCOMING'
                                  ? 'bg-surface-raised text-editorial-title border border-dashed border-border-bold'
                                  : slot.state === 'UNKNOWN_GAP'
                                    ? 'bg-danger/10 text-danger border border-danger/25 hover:bg-danger/15'
                                    : 'bg-surface-sunken text-editorial-body border border-border-subtle hover:border-border-medium'
                          }`}
                          title={`Vol. ${slot.volNum} (${slot.state})`}
                        >
                          <span className="text-[10px]">
                            {slot.state === 'OWNED' && '●'}
                            {slot.state === 'RELEASED' && '○'}
                            {slot.state === 'UPCOMING' && '◌'}
                            {slot.state === 'UNKNOWN_GAP' && '—'}
                          </span>
                          <span className="font-semibold">{slot.volNum}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Contextual Panel for Selected Volume */}
              <AnimatePresence mode="wait">
                {activeSlot && (
                  <motion.div
                    key={activeSlot.volNum}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="mt-3 p-4 rounded-xl bg-surface-sunken border border-border-medium flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-editorial-title tabular-nums">
                          Volume {activeSlot.volNum}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${
                            activeSlot.state === 'OWNED'
                              ? 'bg-accent text-accent-fg font-medium'
                              : activeSlot.state === 'UNKNOWN_GAP'
                                ? 'bg-danger/15 text-danger'
                                : 'bg-surface-raised text-editorial-muted border border-border-subtle'
                          }`}
                        >
                          {activeSlot.state === 'OWNED' && 'Sudah dimiliki'}
                          {activeSlot.state === 'RELEASED' && 'Sudah rilis (belum dimiliki)'}
                          {activeSlot.state === 'UPCOMING' && 'Pre-order'}
                          {activeSlot.state === 'UNKNOWN_GAP' && 'Belum terdata di katalog'}
                        </span>
                      </div>

                      {activeSlot.book ? (
                        <div className="text-xs text-editorial-muted space-y-0.5">
                          <p className="text-editorial-title font-medium">{activeSlot.book.title}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-editorial-faint tabular-nums">
                            <span>{formatRupiah(activeSlot.book.currentPrice)}</span>
                            {activeSlot.book.releaseDate && (
                              <>
                                <span>·</span>
                                <span>{formatDateWIB(activeSlot.book.releaseDate)}</span>
                              </>
                            )}
                            <span>·</span>
                            <span>{activeSlot.book.publisherShortName}</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-editorial-muted">
                          Volume ini belum tercatat di katalog Gramedia.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activeSlot.book && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleOwned(activeSlot.book!.id, series.id)}
                            className={`h-8 px-3 rounded-lg text-xs font-medium transition-[background-color,color,border-color,transform] active:scale-[0.96] flex items-center gap-1.5 border ${
                              isLoaded && isOwned(activeSlot.book.id)
                                ? 'bg-accent text-accent-fg border-accent'
                                : 'bg-surface-raised hover:bg-border-subtle text-editorial-title border-border-medium'
                            }`}
                          >
                            {isLoaded && isOwned(activeSlot.book.id) ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Dimiliki</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tandai Milik</span>
                              </>
                            )}
                          </button>

                          <Link
                            href={`/books/${activeSlot.book.slug}`}
                            className="h-8 px-3 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 active:scale-[0.96] transition-[opacity,transform] flex items-center gap-1"
                          >
                            <span>Detail</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedSlot(null)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
                        aria-label="Tutup info"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Segmented Tabs */}
      {(() => {
        const seriesTabs: SegmentedTabOption<'ALL' | 'MISSING' | 'SPECIAL'>[] = [
          {
            value: 'ALL',
            label: <span className="font-mono tabular-nums">Semua Volume ({sortedBooks.length})</span>,
          },
        ];
        if (isLoaded && ownedBookIds.size > 0) {
          seriesTabs.push({
            value: 'MISSING',
            label: (
              <span className="font-mono tabular-nums">
                Belum Dimiliki ({missingFromCollection.length})
              </span>
            ),
          });
        }
        if (specialEditions.length > 0) {
          seriesTabs.push({
            value: 'SPECIAL',
            label: (
              <span className="font-mono tabular-nums">
                Edisi Khusus / Set ({specialEditions.length})
              </span>
            ),
          });
        }
        return (
          <SegmentedTabs
            ariaLabel="Filter volume seri"
            layout="inline"
            value={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            className="gap-1"
            buttonClassName="px-3.5 py-1.5"
            options={seriesTabs}
          />
        );
      })()}

      {/* 5. Volume Grid */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0.12 : 0.2, ease: EASE_OUT }}
        >
          {displayedBooks.length === 0 ? (
            <div className="py-16 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2">
              <CheckCircle2 className="w-7 h-7 text-editorial-title mx-auto stroke-[1.5]" />
              <h3 className="text-sm font-medium text-editorial-title">
                Semua volume di tab ini sudah terkumpul
              </h3>
              <p className="text-xs text-editorial-muted">Koleksi untuk seri ini sudah lengkap.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
              {displayedBooks.map((book) => (
                <ReleaseCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
});

export function SeriesDetailSkeleton() {
  return (
    <div className="space-y-10 pb-16">
      <div className="h-4 w-28 cover-skeleton-flat rounded" />
      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="aspect-[2/3] w-40 sm:w-48 shrink-0 mx-auto md:mx-0 rounded-xl border border-border-subtle cover-skeleton-flat" />
          <div className="flex-1 space-y-4 w-full">
            <div className="h-4 w-36 cover-skeleton-flat rounded" />
            <div className="h-9 w-64 max-w-full cover-skeleton-flat rounded-lg" />
            <div className="h-4 w-48 cover-skeleton-flat rounded" />
            <div className="h-20 w-full cover-skeleton-flat rounded-xl mt-4" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[2/3] rounded-xl border border-border-subtle cover-skeleton-flat"
          />
        ))}
      </div>
    </div>
  );
}
