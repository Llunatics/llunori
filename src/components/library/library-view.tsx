'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Book, Series } from '@/lib/types';
import { useCollection } from '@/hooks/use-collection';
import { useProfile } from '@/hooks/use-profile';
import { ReleaseCard } from '@/components/books/release-card';
import { SeriesProgressionCard } from '@/components/books/card-variants';
import { EASE_OUT } from '@/lib/ease';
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

type LibraryTab = 'OWNED' | 'WISHLIST' | 'SERIES' | 'MISSING';
type LibrarySortKey = 'title' | 'publisher' | 'category' | 'volume' | 'price';

const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.72,
};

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
    <div className="py-20 px-4 text-center border-b border-border-subtle space-y-3">
      <div className="w-10 h-10 rounded-xl border border-border-subtle flex items-center justify-center mx-auto text-editorial-muted">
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
  const searchParams = useSearchParams();

  const resolveTabParam = (raw: string | null): LibraryTab | null => {
    if (!raw) return null;
    const normalized = raw.toLowerCase();
    if (normalized === 'wishlist') return 'WISHLIST';
    if (normalized === 'series') return 'SERIES';
    if (normalized === 'missing') return 'MISSING';
    if (normalized === 'owned') return 'OWNED';
    return null;
  };

  const [activeTab, setActiveTab] = useState<LibraryTab>(
    () => resolveTabParam(searchParams.get('tab')) ?? 'OWNED',
  );

  useEffect(() => {
    const requested = resolveTabParam(searchParams.get('tab'));
    if (requested) {
      setActiveTab(requested);
    }
  }, [searchParams]);
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Manga' | 'Light Novel'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sortKey, setSortKey] = useState<LibrarySortKey>('title');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const reduce = useReducedMotion();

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
        setImportStatus({ ok: true, text: 'Koleksi berhasil diimpor.' });
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus({ ok: false, text: 'Gagal impor — format file JSON tidak sesuai.' });
        setTimeout(() => setImportStatus(null), 3500);
      }
    };
    reader.readAsText(file);
  };

  const categoryTabs = useMemo(() => {
    const list: Array<{
      value: LibraryTab;
      label: string;
      mobileLabel: string;
      count: number;
      tone?: 'danger';
    }> = [
      { value: 'OWNED', label: 'Dimiliki', mobileLabel: 'Dimiliki', count: ownedBooks.length },
      { value: 'WISHLIST', label: 'Wishlist', mobileLabel: 'Wishlist', count: wishlistBooks.length },
      { value: 'SERIES', label: 'Progres Seri', mobileLabel: 'Seri', count: trackedSeries.length },
    ];
    if (missingBooks.length > 0) {
      list.push({
        value: 'MISSING',
        label: 'Belum Punya',
        mobileLabel: 'Kurang',
        count: missingBooks.length,
        tone: 'danger',
      });
    }
    return list;
  }, [ownedBooks.length, wishlistBooks.length, trackedSeries.length, missingBooks.length]);

  const formatOptions: Array<{ value: 'ALL' | 'Manga' | 'Light Novel'; label: string }> = [
    { value: 'ALL', label: 'Semua' },
    { value: 'Manga', label: 'Manga' },
    { value: 'Light Novel', label: 'Light Novel' },
  ];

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
                  <span>Judul</span>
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
      <section className="space-y-5 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
              {profile ? `Koleksi ${profile.name}` : 'Koleksi & Wishlist'}
            </h1>

            <p className="text-sm sm:text-base text-editorial-body leading-relaxed">
              Semua koleksi tersimpan langsung di perangkat ini tanpa perlu login. Bisa di-backup ke
              JSON dan diimpor lagi kapan saja.
            </p>
          </div>

          {/* Backup & Restore Controls — symmetric pair on mobile */}
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleExport}
              className="flex-1 sm:flex-none h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg border border-border-medium hover:bg-surface-raised text-editorial-muted hover:text-editorial-title text-xs font-mono transition-colors"
              title="Simpan backup koleksi ke file JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor JSON</span>
            </button>

            <label className="flex-1 sm:flex-none h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg border border-border-medium hover:bg-surface-raised text-editorial-muted hover:text-editorial-title text-xs font-mono transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Impor</span>
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>

            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Yakin mau hapus semua isi koleksimu?')) {
                    clearAll();
                  }
                }}
                className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border border-border-subtle hover:border-danger/30 hover:bg-danger/10 text-editorial-muted hover:text-danger transition-colors"
                title="Hapus semua koleksi"
                aria-label="Hapus semua koleksi"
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
                ? 'border-border-medium text-editorial-title'
                : 'bg-danger/10 border-danger/25 text-danger'
            }`}
          >
            {importStatus.text}
          </div>
        )}
      </section>

      {/* 2. Clean Hairline Tabs & Symmetric Format Toolbar (no boxy pill backgrounds) */}
      <div className="space-y-4">
        {/* Primary category underline tabs */}
        <motion.div
          layoutRoot
          role="tablist"
          aria-label="Kategori koleksi"
          className={`grid ${
            categoryTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
          } sm:flex sm:items-center sm:gap-7 border-b border-border-subtle`}
        >
          {categoryTabs.map((tab) => {
            const isActive = activeTab === tab.value;
            const isDanger = tab.tone === 'danger';
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.value)}
                className={`relative pb-3 pt-1 text-xs sm:text-[13px] inline-flex items-center justify-center sm:justify-start gap-1.5 transition-colors duration-200 whitespace-nowrap ${
                  isActive
                    ? isDanger
                      ? 'text-danger font-medium'
                      : 'text-editorial-title font-medium'
                    : isDanger
                      ? 'text-danger/70 hover:text-danger'
                      : 'text-editorial-muted hover:text-editorial-title'
                }`}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive
                      ? isDanger
                        ? 'text-danger'
                        : 'text-editorial-body'
                      : 'text-editorial-faint'
                  }`}
                >
                  {tab.count}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="lln-library-tab-underline"
                    aria-hidden="true"
                    transition={reduce ? { duration: 0.01 } : TAB_SPRING}
                    className={`absolute inset-x-0 -bottom-px h-[2px] ${
                      isDanger ? 'bg-danger' : 'bg-accent'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </motion.div>

        {/* Secondary format filter & view mode — clean symmetric hairline row */}
        <div className="flex items-center justify-between gap-3">
          <motion.div
            layoutRoot
            role="tablist"
            aria-label="Filter format koleksi"
            className="flex items-center gap-1 sm:gap-2"
          >
            {formatOptions.map((opt) => {
              const isActive = formatFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFormatFilter(opt.value)}
                  className={`relative px-2.5 py-1.5 text-xs transition-colors duration-200 ${
                    isActive
                      ? 'text-editorial-title font-medium'
                      : 'text-editorial-muted hover:text-editorial-title'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="lln-library-format-underline"
                      aria-hidden="true"
                      transition={reduce ? { duration: 0.01 } : TAB_SPRING}
                      className="absolute inset-x-2.5 bottom-0 h-px bg-editorial-title"
                    />
                  )}
                </button>
              );
            })}
          </motion.div>

          {activeTab !== 'SERIES' && (
            <div
              role="tablist"
              aria-label="Mode tampilan daftar"
              className="flex items-center gap-1 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'grid'}
                aria-label="Tampilan Grid"
                title="Tampilan Grid"
                onClick={() => setViewMode('grid')}
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-colors ${
                  viewMode === 'grid'
                    ? 'text-editorial-title border border-border-medium'
                    : 'text-editorial-muted hover:text-editorial-title border border-transparent'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'table'}
                aria-label="Tampilan Tabel"
                title="Tampilan Tabel"
                onClick={() => setViewMode('table')}
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-colors ${
                  viewMode === 'table'
                    ? 'text-editorial-title border border-border-medium'
                    : 'text-editorial-muted hover:text-editorial-title border border-transparent'
                }`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Tab Views */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${activeTab}-${viewMode}`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0.12 : 0.2, ease: EASE_OUT }}
        >
          {activeTab === 'OWNED' && (
            <div>
              {ownedBooks.length === 0 ? (
                <LibraryEmpty
                  icon={<BookOpen className="w-5 h-5" />}
                  title="Koleksimu masih kosong"
                  description="Klik tombol (+) di buku yang sudah kamu punya untuk memasukkannya ke sini."
                  ctaHref="/"
                  ctaLabel="Lihat Katalog"
                />
              ) : viewMode === 'table' ? (
                renderTable(ownedBooks, 'Daftar koleksi yang dimiliki')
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
                  title="Wishlist masih kosong"
                  description="Klik ikon bookmark di buku yang lagi kamu incar untuk menyimpannya di sini."
                  ctaHref="/"
                  ctaLabel="Cari Buku Incaran"
                />
              ) : viewMode === 'table' ? (
                renderTable(wishlistBooks, 'Daftar Wishlist')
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
                  title="Belum ada seri yang diikuti"
                  description="Tandai minimal satu volume sebagai dimiliki, nanti progres serinya muncul di sini."
                  ctaHref="/series"
                  ctaLabel="Lihat Daftar Seri"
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
                  title="Koleksi serimu sudah lengkap"
                  description="Tidak ada volume yang kurang dari seri yang kamu ikuti."
                  ctaHref="/"
                  ctaLabel="Cek Rilis Terbaru"
                />
              ) : viewMode === 'table' ? (
                renderTable(missingBooks, 'Daftar volume yang belum dimiliki')
              ) : (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-danger/10 border border-danger/25 text-xs text-danger flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      <strong className="font-semibold">Belum punya:</strong> volume yang sudah
                      terbit dari seri yang kamu ikuti, tapi belum kamu tandai.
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
        </motion.div>
      </AnimatePresence>
    </div>
  );
});

export function LibraryViewSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-4 border-b border-border-subtle pb-6">
        <div className="h-9 w-64 cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-80 max-w-full cover-skeleton-flat rounded" />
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
