'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Plus } from 'lucide-react';
import { CoverImage } from './cover-image';
import { Book } from '@/lib/types';
import { formatRupiah, formatDateWIB } from '@/lib/formatters';
import { useCollection } from '@/hooks/use-collection';
import { EASE_OUT } from '@/lib/ease';

interface ReleaseCardProps {
  book: Book;
  variant?: 'standard' | 'compact';
}

export const ReleaseCard = React.memo(function ReleaseCard({
  book,
  variant = 'standard',
}: ReleaseCardProps) {
  const { isOwned, isWishlisted, toggleOwned, toggleWishlist, isLoaded } = useCollection();
  const owned = isLoaded && isOwned(book.id);
  const wishlisted = isLoaded && isWishlisted(book.id);
  const hasDiscount = Boolean(book.originalPrice && book.originalPrice > book.currentPrice);
  const discountPct = hasDiscount
    ? Math.round(((book.originalPrice! - book.currentPrice) / book.originalPrice!) * 100)
    : null;

  if (variant === 'compact') {
    return (
      <div className="group flex items-center gap-3 p-2 rounded-xl hover:bg-surface-raised transition-colors duration-150">
        <Link
          href={`/books/${book.slug}`}
          className="relative aspect-[2/3] w-11 rounded-lg overflow-hidden shrink-0 book-cover-frame"
        >
          <CoverImage
            src={book.coverImage}
            alt={book.title}
            width={44}
            height={66}
            imgClassName="w-full h-full object-cover"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-editorial-muted mb-0.5">
            <span>{book.publisherShortName}</span>
            <span className="text-editorial-faint">·</span>
            <span>{book.category === 'Light Novel' ? 'LN' : 'Manga'}</span>
            {book.volume != null && (
              <>
                <span className="text-editorial-faint">·</span>
                <span>Vol. {book.volume}</span>
              </>
            )}
          </div>
          <Link href={`/books/${book.slug}`}>
            <h4 className="text-xs font-medium text-editorial-title group-hover:underline underline-offset-4 truncate">
              {book.title}
            </h4>
          </Link>
          <div className="flex items-baseline gap-1.5 mt-0.5 font-mono tabular-nums">
            <span className="text-[11px] font-semibold text-editorial-title">
              {formatRupiah(book.currentPrice)}
            </span>
            {hasDiscount && (
              <span className="text-[10px] text-editorial-faint line-through">
                {formatRupiah(book.originalPrice!)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleWishlist(book.id, book.seriesId || undefined)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.9] ${
              wishlisted
                ? 'bg-accent text-accent-fg border-accent'
                : 'border-transparent text-editorial-muted hover:text-editorial-title hover:bg-surface'
            }`}
            aria-label={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
            title={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
          >
            <Bookmark className={`w-3.5 h-3.5 transition-transform duration-200 ${wishlisted ? 'fill-current scale-105' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleOwned(book.id, book.seriesId || undefined)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.9] ${
              owned
                ? 'bg-accent text-accent-fg border-accent'
                : 'border-transparent text-editorial-muted hover:text-editorial-title hover:bg-surface'
            }`}
            aria-label={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
            title={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={owned ? 'owned' : 'add'}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                transition={{ duration: 0.14, ease: EASE_OUT }}
                className="inline-flex"
              >
                {owned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col">
      {/* Cover Frame — child carries hover lift so pointer target stays stationary */}
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden book-cover-frame group-hover:-translate-y-0.5">
        <Link
          href={`/books/${book.slug}`}
          className="block w-full h-full"
          tabIndex={-1}
          aria-hidden="true"
        >
          <CoverImage
            src={book.coverImage}
            alt={book.title}
            width={184}
            height={276}
            sizes="(max-width: 640px) 160px, (max-width: 1024px) 190px, 220px"
            imgClassName="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
          />
        </Link>

        {/* Top-right volume tag (minimal, monochrome) */}
        {book.volume != null && (
          <span className="pointer-events-none absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-medium bg-black/80 text-zinc-100 border border-white/10 tabular-nums">
            Vol. {book.volume}
          </span>
        )}

        {/* Bottom-left status: Pre-order or Out of stock */}
        {(book.status === 'PREORDER' || book.availability === 'OUT_OF_STOCK') && (
          <span
            className={`pointer-events-none absolute bottom-2 left-2 z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
              book.status === 'PREORDER'
                ? 'bg-zinc-100 text-zinc-950'
                : 'bg-black/85 text-zinc-300 border border-white/10'
            }`}
          >
            {book.status === 'PREORDER' ? 'Pre-Order' : 'Habis'}
          </span>
        )}

        {/* Quick actions: accessible on mobile when active or subtle tap, smooth rise+fade reveal on desktop */}
        <div
          className={`absolute bottom-2 right-2 z-20 flex items-center gap-1 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            owned || wishlisted
              ? 'opacity-100 translate-y-0'
              : 'opacity-90 translate-y-0 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(book.id, book.seriesId || undefined);
            }}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.9] ${
              wishlisted
                ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                : 'bg-black/75 hover:bg-black text-zinc-200 border-white/15'
            }`}
            aria-label={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
            title={wishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
          >
            <Bookmark className={`w-3.5 h-3.5 transition-transform duration-200 ${wishlisted ? 'fill-current scale-105' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleOwned(book.id, book.seriesId || undefined);
            }}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.9] ${
              owned
                ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                : 'bg-black/75 hover:bg-black text-zinc-200 border-white/15'
            }`}
            aria-label={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
            title={owned ? 'Hapus dari Koleksi' : 'Tambah ke Koleksi'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={owned ? 'owned' : 'add'}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                transition={{ duration: 0.14, ease: EASE_OUT }}
                className="inline-flex"
              >
                {owned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Metadata */}
      <div className="pt-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-editorial-muted mb-1">
            <span className="truncate">
              {book.publisherShortName} · {book.category === 'Light Novel' ? 'LN' : 'Manga'}
            </span>
            {book.releaseDate && (
              <span className="shrink-0 text-editorial-faint tabular-nums">
                {formatDateWIB(book.releaseDate)}
              </span>
            )}
          </div>

          <Link href={`/books/${book.slug}`} className="block">
            <h3 className="text-[13px] font-medium text-editorial-title group-hover:underline underline-offset-4 decoration-border-bold line-clamp-2 leading-[1.35] tracking-[-0.01em]">
              {book.title}
            </h3>
          </Link>
        </div>

        <div className="mt-2 flex items-baseline gap-1.5 font-mono tabular-nums">
          <span className="text-xs font-semibold text-editorial-title">
            {formatRupiah(book.currentPrice)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-[10px] text-editorial-faint line-through">
                {formatRupiah(book.originalPrice!)}
              </span>
              {discountPct && (
                <span className="text-[10px] font-semibold text-danger">
                  -{discountPct}%
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
});
