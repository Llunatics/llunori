'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CoverImage } from './cover-image';
import { Book, RecommendationItem } from '@/lib/types';
import { PriceSummary } from '@/lib/data/price-service';
import { formatRupiah, formatDateWIB } from '@/lib/formatters';
import { useCollection } from '@/hooks/use-collection';
import { cleanStorySynopsis } from '@/lib/data/synopsis-cleaner';
import { normalizeSeriesName } from '@/lib/series-consistency';
import {
  Check,
  Plus,
  Bookmark,
  Calendar,
  Layers,
  ExternalLink,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { ReleaseCard } from './release-card';
import { PriceChart } from '@/components/ui/price-chart';

interface BookDetailProps {
  book: Book;
  seriesSiblings: Book[];
  prevBook?: Book | null;
  nextBook?: Book | null;
  recommendations: RecommendationItem[];
  priceSummary: PriceSummary;
}

const SIBLING_INITIAL_COUNT = 12;

export const BookDetail = React.memo(function BookDetail({
  book,
  seriesSiblings,
  prevBook,
  nextBook,
  recommendations,
  priceSummary,
}: BookDetailProps) {
  const { isOwned, isWishlisted, toggleOwned, toggleWishlist, isLoaded } = useCollection();
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false);
  const [showAllSiblings, setShowAllSiblings] = useState(false);

  const owned = isLoaded && isOwned(book.id);
  const wishlisted = isLoaded && isWishlisted(book.id);

  const authorDisplay = (Array.isArray(book.authors) ? book.authors : []).join(', ') || '—';
  const gramediaProductUrl = book.gramediaUrl || `https://www.gramedia.com/products/${book.slug}`;

  const hasDistinctSeries = Boolean(
    book.seriesId &&
      book.seriesName &&
      book.seriesName.trim().toLowerCase() !== book.title.trim().toLowerCase(),
  );

  const showOriginalTitle = Boolean(
    book.originalTitle &&
      normalizeSeriesName(book.originalTitle) !== normalizeSeriesName(book.title) &&
      normalizeSeriesName(book.originalTitle) !==
        normalizeSeriesName(book.seriesName || book.title),
  );

  const cleanedSynopsis = useMemo(() => cleanStorySynopsis(book.synopsis), [book.synopsis]);
  const isSynopsisLong = (cleanedSynopsis?.length ?? 0) > 260;

  const discountPercent =
    book.originalPrice && book.originalPrice > book.currentPrice
      ? Math.round(((book.originalPrice - book.currentPrice) / book.originalPrice) * 100)
      : null;

  const hasPriceHistory =
    priceSummary.hasHistoricalFluctuation && priceSummary.snapshots.length >= 2;

  const visibleSiblings = useMemo(() => {
    if (showAllSiblings || seriesSiblings.length <= SIBLING_INITIAL_COUNT) {
      return seriesSiblings;
    }
    const currentPos = seriesSiblings.findIndex((s) => (s.volume ?? 0) > (book.volume ?? 0));
    const insertAt = currentPos === -1 ? seriesSiblings.length : currentPos;
    const start = Math.min(
      Math.max(0, insertAt - Math.floor(SIBLING_INITIAL_COUNT / 2)),
      seriesSiblings.length - SIBLING_INITIAL_COUNT,
    );
    return seriesSiblings.slice(start, start + SIBLING_INITIAL_COUNT);
  }, [seriesSiblings, showAllSiblings, book.volume]);

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* Zone 1 — Context bar with volume stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3 text-xs font-mono">
        {book.seriesId && book.seriesName ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0">
            <Link
              href="/"
              className="text-editorial-muted hover:text-editorial-title transition-colors shrink-0"
            >
              Katalog
            </Link>
            <span className="text-editorial-faint" aria-hidden="true">/</span>
            <Link
              href={`/series/${book.seriesId.replace(/^ser_/, '')}`}
              className="text-editorial-muted hover:text-editorial-title transition-colors truncate"
            >
              {book.seriesName}
            </Link>
          </nav>
        ) : (
          <Link
            href="/"
            className="text-editorial-muted hover:text-editorial-title transition-colors"
          >
            ← Kembali ke Katalog
          </Link>
        )}

        {(prevBook || nextBook) && (
          <div className="flex items-center gap-3 shrink-0 tabular-nums">
            {prevBook && (
              <Link
                href={`/books/${prevBook.slug}`}
                className="text-editorial-muted hover:text-editorial-title transition-colors"
              >
                ← Vol. {prevBook.volume}
              </Link>
            )}
            <span className="text-editorial-title font-semibold">
              Vol. {book.volume ?? '—'}
            </span>
            {nextBook && (
              <Link
                href={`/books/${nextBook.slug}`}
                className="text-editorial-muted hover:text-editorial-title transition-colors"
              >
                Vol. {nextBook.volume} →
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Zone 2 — Architectural Detail Surface */}
      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Cover & Actions */}
          <div className="w-full md:col-span-4 flex flex-col items-center md:items-start">
            <div className="relative aspect-[2/3] w-44 sm:w-56 md:w-full max-w-[248px] rounded-xl overflow-hidden book-cover-frame mx-auto md:mx-0">
              <CoverImage
                src={book.coverImage}
                alt={book.title}
                width={260}
                height={390}
                priority
                imgClassName="w-full h-full object-cover"
              />
              {book.volume != null && (
                <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md text-[10px] font-mono bg-black/80 text-zinc-100 border border-white/10 tabular-nums">
                  Vol. {book.volume}
                </span>
              )}
              {book.status === 'PREORDER' && (
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md text-[9px] font-mono font-semibold uppercase tracking-wide bg-zinc-100 text-zinc-950">
                  Pre-Order
                </span>
              )}
            </div>

            {/* Action bar */}
            <div className="flex items-center gap-2 w-full max-w-[248px] pt-4">
              <a
                href={gramediaProductUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 h-10 px-3 rounded-lg text-xs font-semibold bg-accent text-accent-fg hover:opacity-90 active:scale-[0.97] transition-[opacity,transform] duration-150"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Beli di Gramedia</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => toggleOwned(book.id, book.seriesId || undefined)}
                className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.92] ${
                  owned
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-surface-raised hover:bg-border-subtle text-editorial-muted hover:text-editorial-title border-border-medium'
                }`}
                aria-label={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
                title={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
              >
                {owned ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(book.id, book.seriesId || undefined)}
                className={`w-10 h-10 shrink-0 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.92] ${
                  wishlisted
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-surface-raised hover:bg-border-subtle text-editorial-muted hover:text-editorial-title border-border-medium'
                }`}
                aria-label={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
                title={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
              >
                <Bookmark className={`w-4 h-4 transition-transform duration-200 ${wishlisted ? 'fill-current scale-105' : ''}`} />
              </button>
            </div>
          </div>

          {/* Identity Column */}
          <div className="w-full md:col-span-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-editorial-muted">
                <span className="font-medium text-editorial-title">{book.publisherShortName}</span>
                <span className="text-editorial-faint">·</span>
                <span>{book.category}</span>
                <span className="text-editorial-faint">·</span>
                <span className="tabular-nums">
                  {book.volume != null ? `Vol. ${book.volume}` : 'Oneshot'}
                </span>
                {book.isBindUp && (
                  <Link
                    href="/bind-up"
                    className="px-2 py-0.5 rounded-md border border-border-medium text-editorial-title text-[10px] uppercase tracking-wider hover:bg-surface-raised transition-colors"
                    title={`Edisi ${book.bindUpLabel || 'bind-up'}`}
                  >
                    {book.bindUpLabel || 'Bind-Up'}
                  </Link>
                )}
                {book.status === 'PREORDER' && (
                  <span className="px-2 py-0.5 rounded-md bg-accent text-accent-fg text-[10px] font-semibold uppercase tracking-wider">
                    Pre-Order
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl sm:text-4xl font-semibold text-editorial-title tracking-[-0.025em] leading-[1.15]">
                {book.title}
              </h1>

              {showOriginalTitle && (
                <p className="mt-2 text-xs sm:text-sm text-editorial-muted">
                  Judul asli: {book.originalTitle}
                </p>
              )}
            </div>

            {/* Zone 3 — Unified 4-cell hairline data ledger */}
            <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-surface-sunken border border-border-subtle p-4 gap-4 font-mono">
              <div>
                <span className="text-[11px] text-editorial-muted block mb-1.5">
                  Harga
                </span>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
                  <span className="text-base sm:text-lg font-semibold text-editorial-title">
                    {formatRupiah(book.currentPrice)}
                  </span>
                  {discountPercent !== null && (
                    <>
                      <span className="text-xs text-editorial-faint line-through">
                        {formatRupiah(book.originalPrice!)}
                      </span>
                      <span className="text-xs font-semibold text-danger">
                        -{discountPercent}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[11px] text-editorial-muted block mb-1.5">
                  Tanggal rilis
                </span>
                <span className="text-xs text-editorial-title tabular-nums flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-editorial-muted shrink-0" />
                  {book.releaseDate ? formatDateWIB(book.releaseDate) : '—'}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-editorial-muted block mb-1.5">
                  Pengarang
                </span>
                <span
                  className="font-sans text-xs text-editorial-title block truncate"
                  title={authorDisplay}
                >
                  {authorDisplay}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-editorial-muted block mb-1.5">
                  ISBN-13
                </span>
                <span className="text-xs text-editorial-title tabular-nums block truncate">
                  {book.isbn13 || 'Belum ada'}
                </span>
              </div>
            </div>

            {/* Available Editions & Special Sets */}
            {book.availableEditions && book.availableEditions.length > 1 && (
              <div className="rounded-xl bg-surface-sunken border border-border-subtle p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono text-editorial-muted font-medium">
                    Edisi &amp; varian lain
                  </h3>
                  <span className="text-[11px] font-mono text-editorial-faint tabular-nums">
                    {book.availableEditions.length} pilihan
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {book.availableEditions.map((edition, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-surface border border-border-subtle flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-editorial-title block truncate">
                          {edition.name}
                        </span>
                        {edition.price ? (
                          <span className="text-xs font-mono font-semibold text-editorial-muted tabular-nums">
                            {formatRupiah(edition.price)}
                          </span>
                        ) : null}
                      </div>
                      {edition.gramediaUrl && (
                        <a
                          href={edition.gramediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 px-2.5 py-1 rounded-md border border-border-medium hover:bg-surface-raised text-editorial-title text-[11px] font-mono flex items-center gap-1 transition-colors"
                        >
                          <span>Beli</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Zone 4 — Smooth collapsible synopsis */}
            <div className="space-y-2">
              <h3 className="text-xs font-mono text-editorial-muted font-medium">
                Sinopsis
              </h3>
              {cleanedSynopsis ? (
                !isSynopsisLong ? (
                  <p className="max-w-[65ch] text-sm leading-[1.75] text-editorial-body whitespace-pre-line">
                    {cleanedSynopsis}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {!isSynopsisExpanded && (
                      <p className="max-w-[65ch] text-sm leading-[1.75] text-editorial-body whitespace-pre-line line-clamp-4">
                        {cleanedSynopsis}
                      </p>
                    )}
                    <div
                      className="lln-collapse"
                      data-open={isSynopsisExpanded ? 'true' : 'false'}
                    >
                      <div className="lln-collapse-inner">
                        <p className="max-w-[65ch] text-sm leading-[1.75] text-editorial-body whitespace-pre-line">
                          {cleanedSynopsis}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSynopsisExpanded((prev) => !prev)}
                      className="text-xs font-mono text-editorial-title hover:underline underline-offset-4 transition-colors"
                    >
                      {isSynopsisExpanded ? 'Sembunyikan' : 'Baca selengkapnya'}
                    </button>
                  </div>
                )
              ) : (
                <p className="text-sm text-editorial-muted">
                  Sinopsis untuk volume ini belum tersedia.
                </p>
              )}
            </div>

            {hasDistinctSeries && (
              <div className="pt-1">
                <Link
                  href={`/series/${book.seriesId!.replace('ser_', '')}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border-medium hover:border-border-bold bg-surface-raised text-editorial-title transition-colors text-xs font-medium"
                >
                  <Layers className="w-3.5 h-3.5 text-editorial-muted" />
                  <span>Lihat semua volume seri &quot;{book.seriesName}&quot;</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Zone 5 — Price history */}
      <div className="space-y-4">
        {hasPriceHistory && (
          <div className="border-b border-border-subtle pb-4">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
              Riwayat Harga
            </h2>
            <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
              {priceSummary.snapshots.length} catatan harga
            </p>
          </div>
        )}
        <PriceChart summary={priceSummary} />
      </div>

      {/* Zone 6 — Sibling volumes */}
      {seriesSiblings.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
                Volume Lain di Seri Ini
              </h2>
              <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
                {seriesSiblings.length} volume
              </p>
            </div>
            {book.seriesId && (
              <Link
                href={`/series/${book.seriesId.replace('ser_', '')}`}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-medium text-editorial-muted hover:text-editorial-title transition-colors py-1"
              >
                <span>Lihat Seri</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
            {visibleSiblings.map((sibling) => (
              <ReleaseCard key={sibling.id} book={sibling} />
            ))}
          </div>

          {seriesSiblings.length > SIBLING_INITIAL_COUNT && (
            <button
              type="button"
              onClick={() => setShowAllSiblings((prev) => !prev)}
              className="text-xs font-mono text-editorial-title hover:underline underline-offset-4 transition-colors"
            >
              {showAllSiblings
                ? 'Tampilkan lebih sedikit'
                : `Tampilkan semua (${seriesSiblings.length} volume)`}
            </button>
          )}
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="space-y-6">
          <div className="border-b border-border-subtle pb-4">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
              Judul Serupa
            </h2>
            <p className="mt-1 text-xs font-mono text-editorial-muted">
              Genre &amp; penerbit yang mirip
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
            {recommendations.map(({ book: recBook, explanation }) => (
              <div key={recBook.id} className="flex flex-col space-y-1.5">
                <ReleaseCard book={recBook} />
                <span
                  className="text-[10px] font-mono text-editorial-faint line-clamp-1"
                  title={explanation}
                >
                  {explanation}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
