'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Book, Series } from '@/lib/types';
import { useCollection } from '@/hooks/use-collection';
import { useProfile } from '@/hooks/use-profile';
import { ReleaseCard } from '@/components/books/release-card';
import { SeriesProgressionCard } from '@/components/books/card-variants';
import {
  Bookmark,
  Layers,
  Download,
  Upload,
  Trash2,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Table as TableIcon,
  LayoutGrid,
  ArrowUpDown,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

interface LibraryViewProps {
  allBooks: Book[];
  allSeries: Series[];
}

type LibrarySortKey = 'title' | 'publisher' | 'category' | 'volume' | 'price';

function LibraryEmpty({
  icon,
  title,
  description,
  ctaHref,
  ctaLabel,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <div className="py-20 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-3">
      <div className="w-10 h-10 rounded-xl bg-surface-raised border border-border-subtle flex items-center justify-center mx-auto text-editorial-muted">
        {icon}
      </div>
      <h3 className="text-sm font-medium text-editorial-title">{title}</h3>
      <p className="text-xs text-editorial-muted max-w-sm mx-auto leading-relaxed">
        {description}
      </p>
      <div className="pt-2">
        <Link
          href={ctaHref}
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}

export const LibraryView = React.memo(function LibraryView({
  allBooks,
  allSeries,
}: LibraryViewProps) {
  const { items, ownedItems, wishlistItems, isLoaded, exportJSON, importJSON, clearAll } =
    useCollection();
  const { profile } = useProfile();

  const [activeTab, setActiveTab] = useState<'OWNED' | 'WISHLIST' | 'SERIES' | 'MISSING'>('OWNED');
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Manga' | 'Light Novel'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sortKey, setSortKey] = useState<LibrarySortKey>('title');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (key: LibrarySortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortBooks = (books: Book[]) => {
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...books].sort((a, b) => {
      if (sortKey === 'price') return (a.currentPrice - b.currentPrice) * mul;
      if (sortKey === 'volume') return ((a.volume ?? 0) - (b.volume ?? 0)) * mul;
      if (sortKey === 'publisher')
        return (a.publisherShortName || '').localeCompare(b.publisherShortName || '') * mul;
      if (sortKey === 'category') return a.category.localeCompare(b.category) * mul;
      return a.title.localeCompare(b.title) * mul;
    });
  };

  // Map book IDs to Book objects
  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of allBooks) {
      map.set(b.id, b);
    }
    return map;
  }, [allBooks]);

  const ownedBooks = useMemo(() => {
    return ownedItems
      .map((i) => bookMap.get(i.bookId))
      .filter((b): b is Book => Boolean(b))
      .filter((b) => (formatFilter === 'ALL' ? true : b.category === formatFilter));
  }, [ownedItems, bookMap, formatFilter]);

  const wishlistBooks = useMemo(() => {
    return wishlistItems
      .map((i) => bookMap.get(i.bookId))
      .filter((b): b is Book => Boolean(b))
      .filter((b) => (formatFilter === 'ALL' ? true : b.category === formatFilter));
  }, [wishlistItems, bookMap, formatFilter]);

  const trackedSeries = useMemo(() => {
    const ownedSeriesIds = new Set(
      ownedItems.map((i) => i.seriesId).filter((s): s is string => Boolean(s)),
    );
    return allSeries
      .filter((s) => ownedSeriesIds.has(s.id))
      .filter((s) =>
        formatFilter === 'ALL'
          ? true
          : formatFilter === 'Manga'
            ? s.type === 'MANGA'
            : s.type === 'LIGHT_NOVEL',
      );
  }, [ownedItems, allSeries, formatFilter]);

  const missingBooks = useMemo(() => {
    if (!isLoaded || trackedSeries.length === 0) return [];
    const ownedBookIdSet = new Set(ownedItems.map((i) => i.bookId));
    const list: Book[] = [];
    for (const series of trackedSeries) {
      const seriesBooks = allBooks.filter((b) => b.seriesId === series.id);
      for (const b of seriesBooks) {
        if (!ownedBookIdSet.has(b.id)) {
          if (formatFilter === 'ALL' || b.category === formatFilter) {
            list.push(b);
          }
        }
      }
    }
    return list.sort((a, b) => (a.volume ?? 0) - (b.volume ?? 0));
  }, [isLoaded, trackedSeries, ownedItems, allBooks, formatFilter]);

  const handleExport = () => {
    const dataStr = exportJSON();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `llunori-koleksi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content && importJSON(content)) {
        setImportStatus({ ok: true, text: 'Koleksi berhasil dipulihkan.' });
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus({ ok: false, text: 'Gagal mengimpor: format file JSON tidak valid.' });
        setTimeout(() => setImportStatus(null), 3500);
      }
    };
    reader.readAsText(file);
  };

  const renderTable = (books: Book[], caption: string) => {
    const sorted = sortBooks(books);
    return (
      <div className="w-full overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
        <table className="w-full text-left border-collapse text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border-subtle text-editorial-muted font-mono">
              <th className="py-3 px-4 font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('title')}
                  className="inline-flex items-center gap-1 hover:text-editorial-title"
                >
                  <span>Judul Buku</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('publisher')}
                  className="inline-flex items-center gap-1 hover:text-editorial-title"
                >
                  <span>Penerbit</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('category')}
                  className="inline-flex items-center gap-1 hover:text-editorial-title"
                >
                  <span>Format</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('volume')}
                  className="inline-flex items-center gap-1 hover:text-editorial-title"
                >
                  <span>Vol</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('price')}
                  className="inline-flex items-center gap-1 hover:text-editorial-title ml-auto"
                >
                  <span>Harga</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {sorted.map((b) => (
              <tr key={b.id} className="hover:bg-surface-raised/60 transition-colors">
                <td className="py-3 px-4 max-w-xs">
                  <Link
                    href={`/books/${b.slug}`}
                    className="font-medium text-editorial-title hover:underline underline-offset-4 block truncate"
                  >
                    {b.title}
                  </Link>
                </td>
                <td className="py-3 px-4 font-mono text-editorial-muted whitespace-nowrap">
                  {b.publisherShortName || 'Penerbit'}
                </td>
                <td className="py-3 px-4 text-editorial-muted whitespace-nowrap">{b.category}</td>
                <td className="py-3 px-4 font-mono text-editorial-title whitespace-nowrap tabular-nums">
                  {b.volume != null ? `Vol. ${b.volume}` : '—'}
                </td>
                <td className="py-3 px-4 text-right font-mono font-semibold text-editorial-title whitespace-nowrap tabular-nums">
                  {formatRupiah(b.currentPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      {/* 1. Header */}
      <section className="space-y-6 border-b border-border-subtle pb-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
              {profile ? `Koleksi ${profile.name}` : 'Koleksi & Rak Buku'}
            </h1>

            <p className="text-sm sm:text-base text-editorial-body leading-relaxed">
              Koleksi tersimpan lokal di perangkat ini tanpa perlu login. Cadangkan ke JSON dan
              pulihkan kapan saja.
            </p>
          </div>

          {/* Backup & Restore Controls */}
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-end">
            <button
              type="button"
              onClick={handleExport}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg bg-surface hover:bg-surface-raised text-editorial-muted hover:text-editorial-title text-xs font-mono transition-colors border border-border-medium"
              title="Cadangkan koleksi ke file JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor JSON</span>
            </button>

            <label className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg bg-surface hover:bg-surface-raised text-editorial-muted hover:text-editorial-title text-xs font-mono transition-colors cursor-pointer border border-border-medium">
              <Upload className="w-3.5 h-3.5" />
              <span>Impor</span>
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>

            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Yakin ingin mengosongkan seluruh koleksi perpustakaan?')) {
                    clearAll();
                  }
                }}
                className="w-9 h-9 rounded-lg flex items-center justify-center bg-surface hover:bg-danger/10 text-editorial-muted hover:text-danger transition-colors border border-border-subtle hover:border-danger/30"
                title="Kosongkan data koleksi"
                aria-label="Kosongkan data koleksi"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {importStatus && (
          <div
            className={`p-3 rounded-xl border text-xs font-mono ${
              importStatus.ok
                ? 'bg-surface-raised border-border-medium text-editorial-title'
                : 'bg-danger/10 border-danger/25 text-danger'
            }`}
          >
            {importStatus.text}
          </div>
        )}

        {/* 4 Stats Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
          <div className="p-4 rounded-xl bg-surface border border-border-subtle">
            <span className="text-[11px] text-editorial-muted block">Buku dimiliki</span>
            <span className="text-2xl font-semibold text-editorial-title mt-1 block">
              {ownedBooks.length}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border-subtle">
            <span className="text-[11px] text-editorial-muted block">Wishlist</span>
            <span className="text-2xl font-semibold text-editorial-title mt-1 block">
              {wishlistBooks.length}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border-subtle">
            <span className="text-[11px] text-editorial-muted block">Seri diikuti</span>
            <span className="text-2xl font-semibold text-editorial-title mt-1 block">
              {trackedSeries.length}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border-subtle">
            <span className="text-[11px] text-editorial-muted block">Volume terlewat</span>
            <span
              className={`text-2xl font-semibold mt-1 block ${
                missingBooks.length > 0 ? 'text-danger' : 'text-editorial-title'
              }`}
            >
              {missingBooks.length}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Tabs & Format Filter Toolbar */}
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-2 sm:flex items-stretch gap-1 p-1 rounded-xl bg-surface border border-border-subtle">
          <button
            type="button"
            onClick={() => setActiveTab('OWNED')}
            className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-center ${
              activeTab === 'OWNED'
                ? 'bg-accent text-accent-fg font-medium'
                : 'text-editorial-muted hover:text-editorial-title'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-mono tabular-nums">Dimiliki ({ownedBooks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('WISHLIST')}
            className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-center ${
              activeTab === 'WISHLIST'
                ? 'bg-accent text-accent-fg font-medium'
                : 'text-editorial-muted hover:text-editorial-title'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-mono tabular-nums">
              Wishlist ({wishlistBooks.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SERIES')}
            className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-center ${
              activeTab === 'SERIES'
                ? 'bg-accent text-accent-fg font-medium'
                : 'text-editorial-muted hover:text-editorial-title'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-mono tabular-nums">
              Progres Seri ({trackedSeries.length})
            </span>
          </button>

          {missingBooks.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('MISSING')}
              className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-center ${
                activeTab === 'MISSING'
                  ? 'bg-danger/15 text-danger border border-danger/30 font-medium'
                  : 'text-editorial-muted hover:text-editorial-title'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-danger" />
              <span className="truncate font-mono tabular-nums">
                Terlewat ({missingBooks.length})
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface border border-border-subtle flex-1 sm:max-w-xs">
            {(['ALL', 'Manga', 'Light Novel'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`py-1.5 rounded-md transition-colors text-center truncate ${
                  formatFilter === fmt
                    ? 'bg-surface-raised text-editorial-title font-medium'
                    : 'text-editorial-muted hover:text-editorial-title'
                }`}
              >
                {fmt === 'ALL' ? 'Semua' : fmt}
              </button>
            ))}
          </div>

          {activeTab !== 'SERIES' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-surface border border-border-subtle self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-surface-raised text-editorial-title'
                    : 'text-editorial-muted hover:text-editorial-title'
                }`}
                title="Tampilan Grid"
                aria-label="Tampilan Grid"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-surface-raised text-editorial-title'
                    : 'text-editorial-muted hover:text-editorial-title'
                }`}
                title="Tampilan Tabel"
                aria-label="Tampilan Tabel"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Tab Views */}
      {activeTab === 'OWNED' && (
        <div>
          {ownedBooks.length === 0 ? (
            <LibraryEmpty
              icon={<BookOpen className="w-5 h-5" />}
              title="Belum ada buku di koleksi"
              description="Tekan tombol (+) di kartu buku untuk menandai volume yang sudah dimiliki."
              ctaHref="/"
              ctaLabel="Jelajahi Katalog"
            />
          ) : viewMode === 'table' ? (
            renderTable(ownedBooks, 'Daftar Koleksi Buku Dimiliki')
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
              {ownedBooks.map((book) => (
                <ReleaseCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'WISHLIST' && (
        <div>
          {wishlistBooks.length === 0 ? (
            <LibraryEmpty
              icon={<Bookmark className="w-5 h-5" />}
              title="Belum ada buku di wishlist"
              description="Tekan ikon penanda di kartu buku untuk menyimpan judul incaran."
              ctaHref="/"
              ctaLabel="Cari Buku Incaran"
            />
          ) : viewMode === 'table' ? (
            renderTable(wishlistBooks, 'Daftar Wishlist Buku')
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
              {wishlistBooks.map((book) => (
                <ReleaseCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'SERIES' && (
        <div>
          {trackedSeries.length === 0 ? (
            <LibraryEmpty
              icon={<Layers className="w-5 h-5" />}
              title="Belum ada seri terlacak"
              description="Seri muncul di sini setelah ada volume yang ditandai dimiliki."
              ctaHref="/series"
              ctaLabel="Buka Direktori Seri"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {trackedSeries.map((series) => {
                const ownedInSeries = ownedItems.filter((i) => i.seriesId === series.id).length;
                return (
                  <SeriesProgressionCard
                    key={series.id}
                    series={series}
                    ownedCount={ownedInSeries}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'MISSING' && (
        <div>
          {missingBooks.length === 0 ? (
            <LibraryEmpty
              icon={<CheckCircle2 className="w-5 h-5" />}
              title="Koleksi serimu lengkap"
              description="Tidak ada volume yang terlewat dari seri yang kamu ikuti."
              ctaHref="/"
              ctaLabel="Jelajahi Rilisan Baru"
            />
          ) : viewMode === 'table' ? (
            renderTable(missingBooks, 'Daftar Volume Terlewat')
          ) : (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-danger/10 border border-danger/25 text-xs text-danger flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  <strong className="font-semibold">Volume terlewat:</strong> volume yang sudah
                  terbit dari seri yang kamu ikuti, tetapi belum ditandai dimiliki.
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
                {missingBooks.map((book) => (
                  <ReleaseCard key={book.id} book={book} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export function LibraryViewSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-4 border-b border-border-subtle pb-7">
        <div className="h-9 w-64 cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-80 max-w-full cover-skeleton-flat rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-xl border border-border-subtle cover-skeleton-flat"
            />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8">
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
