'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { CoverImage } from './cover-image';
import { Book, Series } from '@/lib/types';
import { formatRupiah, formatDateWIB } from '@/lib/formatters';
import { useCollection } from '@/hooks/use-collection';
import { cleanStorySynopsis } from '@/lib/data/synopsis-cleaner';
import { EASE_OUT } from '@/lib/ease';
import { Bookmark, Check, Plus, ArrowRight } from 'lucide-react';

interface FeaturedReleaseCardProps {
  book: Book;
}

export const FeaturedReleaseCard = React.memo(function FeaturedReleaseCard({
  book,
}: FeaturedReleaseCardProps) {
  const { isOwned, isWishlisted, toggleOwned, toggleWishlist, isLoaded } = useCollection();
  const owned = isLoaded && isOwned(book.id);
  const wishlisted = isLoaded && isWishlisted(book.id);
  const hasDiscount = Boolean(book.originalPrice && book.originalPrice > book.currentPrice);
  const discountPct = hasDiscount
    ? Math.round(((book.originalPrice! - book.currentPrice) / book.originalPrice!) * 100)
    : null;

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-7">
      <div className="grid grid-cols-1 md:grid-cols-[196px_1fr] lg:grid-cols-[216px_1fr] gap-6 lg:gap-8 items-center">
        {/* Cover */}
        <div className="mx-auto md:mx-0 w-[168px] sm:w-[196px] lg:w-[216px] shrink-0">
          <Link
            href={`/books/${book.slug}`}
            className="group/cover relative block aspect-[2/3] w-full rounded-xl overflow-hidden book-cover-frame"
          >
            <CoverImage
              src={book.coverImage}
              alt={book.title}
              width={216}
              height={324}
              sizes="(max-width: 640px) 168px, (max-width: 1024px) 196px, 216px"
              priority
              imgClassName="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cover:scale-[1.03]"
            />
            {book.volume != null && (
              <span className="pointer-events-none absolute top-2 right-2 z-10 px-2 py-0.5 rounded-md bg-black/80 text-zinc-100 border border-white/10 text-[10px] font-mono tabular-nums">
                Vol. {book.volume}
              </span>
            )}
            {book.status === 'PREORDER' && (
              <span className="pointer-events-none absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-950 text-[10px] font-mono font-semibold">
                Pre-Order
              </span>
            )}
          </Link>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div
            data-testid="featured-meta-line"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-editorial-muted"
          >
            <span className="font-medium text-editorial-title">{book.publisherName}</span>
            <span className="text-editorial-faint" aria-hidden="true">·</span>
            <span>{book.category}</span>
            {book.releaseDate && (
              <>
                <span className="text-editorial-faint" aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDateWIB(book.releaseDate)}</span>
              </>
            )}
          </div>

          <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold text-editorial-title tracking-[-0.025em] leading-[1.18]">
            <Link
              href={`/books/${book.slug}`}
              className="hover:underline underline-offset-4 decoration-border-bold"
            >
              {book.title}
            </Link>
          </h2>

          {book.authors?.length > 0 && (
            <p className="mt-2 text-xs sm:text-sm text-editorial-muted">
              Karya <span className="text-editorial-title">{book.authors.join(', ')}</span>
            </p>
          )}

          {book.synopsis && (
            <p className="mt-3.5 text-xs sm:text-sm text-editorial-body line-clamp-3 leading-relaxed max-w-[65ch]">
              {cleanStorySynopsis(book.synopsis)}
            </p>
          )}

          {/* Price + Actions */}
          <div className="mt-6 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-4">
            <div className="font-mono tabular-nums">
              <span className="text-[11px] text-editorial-muted block">
                {hasDiscount ? 'Harga promo' : 'Harga resmi'}
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-xl sm:text-2xl font-semibold text-editorial-title tracking-tight">
                  {formatRupiah(book.currentPrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-xs text-editorial-faint line-through">
                      {formatRupiah(book.originalPrice!)}
                    </span>
                    {discountPct && (
                      <span className="text-xs font-semibold text-danger">
                        -{discountPct}%
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleOwned(book.id, book.seriesId || undefined)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 h-9 text-xs font-medium border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.96] ${
                  owned
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-surface-raised hover:bg-border-subtle text-editorial-title border-border-medium'
                }`}
              >
                {owned ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Dimiliki</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>Koleksi</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(book.id, book.seriesId || undefined)}
                className={`h-9 w-9 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.94] ${
                  wishlisted
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-surface-raised hover:bg-border-subtle text-editorial-muted hover:text-editorial-title border-border-medium'
                }`}
                aria-label={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
                title={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
              >
                <Bookmark className={`w-3.5 h-3.5 transition-transform duration-200 ${wishlisted ? 'fill-current scale-105' : ''}`} />
              </button>

              <Link
                href={`/books/${book.slug}`}
                className="group/detail inline-flex items-center gap-1.5 rounded-lg px-3.5 h-9 text-xs font-medium text-editorial-muted hover:text-editorial-title border border-border-subtle hover:border-border-medium transition-[color,border-color,transform] duration-150 active:scale-[0.97]"
              >
                <span>Detail</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/detail:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

interface SeriesProgressionCardProps {
  series: Series;
  ownedCount: number;
}

export const SeriesProgressionCard = React.memo(function SeriesProgressionCard({
  series,
  ownedCount,
}: SeriesProgressionCardProps) {
  const percent =
    series.totalVolumes > 0
      ? Math.min(100, Math.round((ownedCount / series.totalVolumes) * 100))
      : 0;

  return (
    <Link
      href={`/series/${series.slug}`}
      className="group p-4 rounded-xl bg-surface hover:bg-surface-raised border border-border-subtle hover:border-border-medium transition-colors block space-y-3"
    >
      <div className="flex items-center gap-3">
        <div className="relative aspect-[2/3] w-12 rounded-lg overflow-hidden shrink-0 book-cover-frame">
          <CoverImage
            src={series.coverImage}
            alt={series.name}
            width={48}
            height={72}
            imgClassName="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-editorial-muted mb-0.5">
            <span className="truncate">{series.publisherName}</span>
            <span className="text-editorial-faint">·</span>
            <span className="shrink-0">
              {series.type === 'LIGHT_NOVEL' ? 'Light Novel' : 'Manga'}
            </span>
          </div>
          <h4 className="text-sm font-medium text-editorial-title group-hover:underline underline-offset-4 truncate">
            {series.name}
          </h4>
          <span className="text-[11px] font-mono text-editorial-muted block mt-0.5 tabular-nums">
            {ownedCount} / {series.totalVolumes} vol ({percent}%)
          </span>
        </div>
      </div>

      <div className="w-full h-1 rounded-full bg-surface-sunken overflow-hidden">
        <motion.div
          className="h-full bg-accent rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        />
      </div>
    </Link>
  );
});
