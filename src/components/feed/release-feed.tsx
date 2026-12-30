'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect, useDeferredValue } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  X,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Book, Publisher } from '@/lib/types';
import { loadPersistedViewState, savePersistedViewState, syncUrlQuery } from '@/lib/filter-persistence';
import { ReleaseCard } from '@/components/books/release-card';
import { FeaturedReleaseCard } from '@/components/books/card-variants';
import { SegmentedTabs } from '@/components/motion/segmented-tabs';
import { EASE_OUT } from '@/lib/ease';

const PAGE_SIZE = 36;

interface ReleaseFeedProps {
  initialBooks: Book[];
  publishers: Publisher[];
  radarShelf?: React.ReactNode;
}

export const ReleaseFeed = React.memo(function ReleaseFeed({
  initialBooks,
  publishers,
  radarShelf,
}: ReleaseFeedProps) {
  // Curated spotlight items: 5 newest releases with a cover and price.
  const spotlightBooks = useMemo(() => {
    return [...initialBooks]
      .filter((b) => b.coverImage && b.currentPrice > 0 && !b.isSetVariant)
      .sort((a, b) => {
        const byDate = (b.releaseDate || '').localeCompare(a.releaseDate || '');
        if (byDate !== 0) return byDate;
        return (b.volume ?? 0) - (a.volume ?? 0);
      })
      .slice(0, 5);
  }, [initialBooks]);

  const [activeSpotlightIdx, setActiveSpotlightIdx] = useState(0);
  const [spotlightDir, setSpotlightDir] = useState<1 | -1>(1);
  const reduce = useReducedMotion();
  const activeSpotlight = spotlightBooks[activeSpotlightIdx] || initialBooks[0];

  const archiveStats = useMemo(() => {
    const seriesIds = new Set<string>();
    for (const b of initialBooks) {
      if (b.seriesId) seriesIds.add(b.seriesId);
    }
    return {
      titles: initialBooks.length,
      series: seriesIds.size,
      publishers: publishers.length,
    };
  }, [initialBooks, publishers]);

  const mangaHighlights = useMemo(() => {
    return [...initialBooks]
      .filter((b) => b.category === 'Manga' && b.coverImage && !b.isSetVariant)
      .sort((a, b) => {
        const byDate = (b.releaseDate || '').localeCompare(a.releaseDate || '');
        if (byDate !== 0) return byDate;
        return (b.volume ?? 0) - (a.volume ?? 0);
      })
      .slice(0, 18);
  }, [initialBooks]);

  const lnHighlights = useMemo(() => {
    return [...initialBooks]
      .filter((b) => b.category === 'Light Novel' && b.coverImage && !b.isSetVariant)
      .sort((a, b) => {
        const byDate = (b.releaseDate || '').localeCompare(a.releaseDate || '');
        if (byDate !== 0) return byDate;
        return (b.volume ?? 0) - (a.volume ?? 0);
      })
      .slice(0, 18);
  }, [initialBooks]);

  const mangaRailRef = useRef<HTMLDivElement>(null);
  const lnRailRef = useRef<HTMLDivElement>(null);
  const catalogRef = useRef<HTMLDivElement>(null);

  const scrollRail = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right',
  ) => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -360 : 360;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Filter States
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Manga' | 'Light Novel'>('ALL');
  const [pubFilter, setPubFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'RELEASED' | 'PREORDER'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<'latest' | 'title' | 'price_low' | 'price_high'>('latest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  const hydratedRef = useRef(false);
  const suppressFilterResetRef = useRef(false);
  const pendingScrollRef = useRef<number | null>(null);
  const spotlightResumeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const pubParam = params.get('publisher');
    if (pubParam && publishers.some((p) => p.id === pubParam)) {
      setPubFilter(pubParam);
    } else if (pubParam === 'all') {
      setPubFilter('ALL');
    }
  }, [publishers]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const format = params.get('format');
    if (format === 'Manga' || format === 'Light Novel') setFormatFilter(format);
    const status = params.get('status');
    if (status === 'RELEASED' || status === 'PREORDER') setStatusFilter(status);
    const sort = params.get('sort');
    if (sort === 'latest' || sort === 'title' || sort === 'price_low' || sort === 'price_high') {
      setSortBy(sort);
    }
    const q = params.get('q');
    if (q) setSearchQuery(q);

    const persisted = loadPersistedViewState(window.location.pathname);
    if (persisted?.visibleCount && persisted.visibleCount > PAGE_SIZE) {
      suppressFilterResetRef.current = true;
      setVisibleCount(persisted.visibleCount);
    }
    if (persisted?.scrollY) pendingScrollRef.current = persisted.scrollY;
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (formatFilter !== 'ALL') params.set('format', formatFilter);
      if (pubFilter !== 'ALL') params.set('publisher', pubFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (sortBy !== 'latest') params.set('sort', sortBy);
      const q = searchQuery.trim();
      if (q) params.set('q', q);
      syncUrlQuery(params);
    }, 200);
    return () => clearTimeout(timer);
  }, [formatFilter, pubFilter, statusFilter, sortBy, searchQuery]);

  // Calm spotlight auto-advance; pauses on hover/focus or manual pick.
  useEffect(() => {
    if (spotlightBooks.length <= 1 || spotlightPaused) return;
    const timer = setInterval(() => {
      setSpotlightDir(1);
      setActiveSpotlightIdx((idx) => (idx + 1) % spotlightBooks.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [spotlightBooks.length, spotlightPaused]);

  // Preload next spotlight cover
  useEffect(() => {
    if (spotlightBooks.length <= 1) return;
    const next = spotlightBooks[(activeSpotlightIdx + 1) % spotlightBooks.length];
    if (!next?.coverImage) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = next.coverImage;
  }, [activeSpotlightIdx, spotlightBooks]);

  const selectSpotlight = (idx: number, dir?: 1 | -1) => {
    setSpotlightDir(dir ?? (idx >= activeSpotlightIdx ? 1 : -1));
    setActiveSpotlightIdx(idx);
    setSpotlightPaused(true);
    if (spotlightResumeRef.current) clearTimeout(spotlightResumeRef.current);
    spotlightResumeRef.current = setTimeout(() => setSpotlightPaused(false), 12000);
  };

  const handleViewAll = (format: 'Manga' | 'Light Novel') => {
    setFormatFilter(format);
    if (catalogRef.current) {
      catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const hasActiveFilters =
    formatFilter !== 'ALL' ||
    pubFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    searchQuery.trim() !== '' ||
    sortBy !== 'latest';

  const resetFilters = () => {
    setFormatFilter('ALL');
    setPubFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    setSortBy('latest');
  };

  const filteredBooks = useMemo(() => {
    return initialBooks
      .filter((book) => {
        if (formatFilter !== 'ALL' && book.category !== formatFilter) return false;
        if (pubFilter !== 'ALL' && book.publisherId !== pubFilter) return false;
        if (
          statusFilter === 'RELEASED' &&
          !(book.status === 'RELEASED' || book.status === 'PUBLISHED')
        ) {
          return false;
        }
        if (
          statusFilter === 'PREORDER' &&
          !(book.status === 'PREORDER' || book.status === 'ANNOUNCED')
        ) {
          return false;
        }
        if (deferredSearchQuery.trim()) {
          const q = deferredSearchQuery.toLowerCase().trim();
          const matchTitle = book.title.toLowerCase().includes(q);
          const matchSeries = book.seriesName?.toLowerCase().includes(q);
          const matchAuthor =
            Array.isArray(book.authors) &&
            book.authors.some((a) => {
              if (typeof a === 'string') return a.toLowerCase().includes(q);
              if (typeof a === 'object' && a && 'name' in a) {
                return String((a as { name: string }).name).toLowerCase().includes(q);
              }
              return false;
            });
          if (!matchTitle && !matchSeries && !matchAuthor) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'price_low') return a.currentPrice - b.currentPrice;
        if (sortBy === 'price_high') return b.currentPrice - a.currentPrice;
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      });
  }, [initialBooks, formatFilter, pubFilter, statusFilter, deferredSearchQuery, sortBy]);

  const prevFilterKey = useRef('');
  const filterKey = `${formatFilter}-${pubFilter}-${statusFilter}-${deferredSearchQuery}-${sortBy}`;
  useEffect(() => {
    if (filterKey !== prevFilterKey.current) {
      prevFilterKey.current = filterKey;
      if (suppressFilterResetRef.current) {
        suppressFilterResetRef.current = false;
        return;
      }
      setVisibleCount(PAGE_SIZE);
    }
  }, [filterKey]);

  const visibleBooks = useMemo(
    () => filteredBooks.slice(0, visibleCount),
    [filteredBooks, visibleCount],
  );

  useEffect(() => {
    if (pendingScrollRef.current != null && visibleBooks.length > 0) {
      const y = pendingScrollRef.current;
      pendingScrollRef.current = null;
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  }, [visibleBooks]);

  const hasMore = visibleCount < filteredBooks.length;

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredBooks.length));
  }, [filteredBooks.length]);

  const persistViewState = () => {
    savePersistedViewState(window.location.pathname, {
      visibleCount,
      scrollY: window.scrollY,
    });
  };

  return (
    <div className="space-y-16 sm:space-y-20" onClickCapture={persistViewState}>
      {/* 1. HERO */}
      <section className="max-w-3xl space-y-4">
        <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
          Penanda tenang untuk tiap rilis baru
        </h1>

        <p className="text-sm sm:text-base text-editorial-body leading-relaxed max-w-2xl">
          Katalog rilis resmi manga &amp; light novel dari Elex Media Komputindo, m&amp;c!, dan
          Phoenix Gramedia Indonesia — jadwal terbit, edisi bind-up, dan rak koleksimu di satu
          tempat.
        </p>

        <dl className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-editorial-muted tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <dt className="sr-only">Judul terarsip</dt>
            <dd className="font-semibold text-editorial-title">
              {archiveStats.titles.toLocaleString('id-ID')}
            </dd>
            <dd>judul</dd>
          </div>
          <span aria-hidden="true" className="text-editorial-faint">·</span>
          <div className="flex items-baseline gap-1.5">
            <dt className="sr-only">Seri</dt>
            <dd className="font-semibold text-editorial-title">
              {archiveStats.series.toLocaleString('id-ID')}
            </dd>
            <dd>seri</dd>
          </div>
          <span aria-hidden="true" className="text-editorial-faint">·</span>
          <div className="flex items-baseline gap-1.5">
            <dt className="sr-only">Penerbit</dt>
            <dd className="font-semibold text-editorial-title">
              {archiveStats.publishers.toLocaleString('id-ID')}
            </dd>
            <dd>penerbit resmi</dd>
          </div>
        </dl>
      </section>

      {/* 2. SPOTLIGHT SHOWCASE */}
      {activeSpotlight && (
        <section
          aria-label="Sorotan rilis terbaru"
          data-testid="featured-showcase-card"
          className="space-y-3"
          onMouseEnter={() => setSpotlightPaused(true)}
          onMouseLeave={() => setSpotlightPaused(false)}
        >
          <div className="relative overflow-hidden rounded-2xl lln-view-enter">
            <AnimatePresence mode="wait" initial={false} custom={spotlightDir}>
              <motion.div
                key={activeSpotlight.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: spotlightDir * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: spotlightDir * -10 }}
                transition={{ duration: reduce ? 0.14 : 0.24, ease: EASE_OUT }}
              >
                <FeaturedReleaseCard book={activeSpotlight} />
              </motion.div>
            </AnimatePresence>
          </div>

          {spotlightBooks.length > 1 && (
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                {spotlightBooks.map((item, idx) => {
                  const isCurrent = activeSpotlightIdx === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectSpotlight(idx)}
                      className={`relative h-1.5 rounded-full overflow-hidden transition-[width,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isCurrent
                          ? 'w-7 bg-border-medium'
                          : 'w-2 bg-border-subtle hover:bg-border-bold'
                      }`}
                      aria-label={`Sorotan ${idx + 1}: ${item.title}`}
                    >
                      {isCurrent && (
                        <motion.span
                          key={`${item.id}-${spotlightPaused ? 'paused' : 'play'}`}
                          initial={{ scaleX: spotlightPaused ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={
                            spotlightPaused || reduce
                              ? { duration: 0.2, ease: EASE_OUT }
                              : { duration: 7, ease: 'linear' }
                          }
                          className="absolute inset-0 origin-left rounded-full bg-accent"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-editorial-faint tabular-nums mr-1">
                  {activeSpotlightIdx + 1} / {spotlightBooks.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    selectSpotlight(
                      (activeSpotlightIdx - 1 + spotlightBooks.length) % spotlightBooks.length,
                      -1,
                    )
                  }
                  aria-label="Sorotan sebelumnya"
                  className="w-7 h-7 rounded-lg border border-border-subtle bg-surface hover:bg-surface-raised hover:border-border-medium text-editorial-muted hover:text-editorial-title flex items-center justify-center transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.93]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectSpotlight((activeSpotlightIdx + 1) % spotlightBooks.length, 1)
                  }
                  aria-label="Sorotan berikutnya"
                  className="w-7 h-7 rounded-lg border border-border-subtle bg-surface hover:bg-surface-raised hover:border-border-medium text-editorial-muted hover:text-editorial-title flex items-center justify-center transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.93]"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. MANGA HIGHLIGHT RAIL */}
      {mangaHighlights.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
                Rilisan Manga Terbaru
              </h2>
              <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
                {mangaHighlights.length} rilisan terkini
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleViewAll('Manga')}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-medium text-editorial-muted hover:text-editorial-title transition-colors py-1"
              >
                <span>Semua Manga</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollRail(mangaRailRef, 'left')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title bg-surface hover:bg-surface-raised border border-border-subtle transition-colors"
                  aria-label="Geser ke kiri"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail(mangaRailRef, 'right')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title bg-surface hover:bg-surface-raised border border-border-subtle transition-colors"
                  aria-label="Geser ke kanan"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={mangaRailRef}
            className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory"
          >
            {mangaHighlights.map((book) => (
              <div key={book.id} className="w-36 sm:w-44 lg:w-48 shrink-0 snap-start">
                <ReleaseCard book={book} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. LIGHT NOVEL HIGHLIGHT RAIL */}
      {lnHighlights.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
                Rilisan Light Novel Terbaru
              </h2>
              <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
                {lnHighlights.length} rilisan terkini
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleViewAll('Light Novel')}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-medium text-editorial-muted hover:text-editorial-title transition-colors py-1"
              >
                <span>Semua Light Novel</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollRail(lnRailRef, 'left')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title bg-surface hover:bg-surface-raised border border-border-subtle transition-colors"
                  aria-label="Geser ke kiri"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail(lnRailRef, 'right')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title bg-surface hover:bg-surface-raised border border-border-subtle transition-colors"
                  aria-label="Geser ke kanan"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={lnRailRef}
            className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory"
          >
            {lnHighlights.map((book) => (
              <div key={book.id} className="w-36 sm:w-44 lg:w-48 shrink-0 snap-start">
                <ReleaseCard book={book} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. RADAR SHELF */}
      {radarShelf}

      {/* 6. MAIN CATALOG ARCHIVE */}
      <section ref={catalogRef} className="space-y-6 scroll-mt-20">
        <div className="flex items-end justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-editorial-title leading-tight">
              Seluruh Katalog
            </h2>
            <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
              {filteredBooks.length.toLocaleString('id-ID')} buku terdata
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-mono text-editorial-muted hover:text-editorial-title transition-colors py-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        {/* Filter Console */}
        <div className="space-y-2.5">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-editorial-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Saring judul, seri, atau pengarang…"
              className="w-full h-10 pl-10 pr-9 rounded-lg bg-surface border border-border-medium focus:border-border-bold text-editorial-title placeholder:text-editorial-faint focus:outline-none transition-colors text-base sm:text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-editorial-muted hover:text-editorial-title p-1"
                aria-label="Hapus kata kunci"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 text-xs">
            {/* Format Segmented Control */}
            <SegmentedTabs
              ariaLabel="Filter format katalog"
              value={formatFilter}
              onChange={(fmt) => setFormatFilter(fmt)}
              className="lg:col-span-5"
              options={[
                { value: 'ALL', label: 'Semua' },
                { value: 'Manga', label: 'Manga' },
                { value: 'Light Novel', label: 'Light Novel' },
              ]}
            />

            {/* Publisher / Status / Sort Dropdowns */}
            <div className="lg:col-span-7 grid grid-cols-3 gap-2">
              <div className="relative">
                <select
                  value={pubFilter}
                  onChange={(e) => setPubFilter(e.target.value)}
                  aria-label="Filter penerbit"
                  className="w-full h-10 pl-3 pr-7 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle text-editorial-title focus:border-border-bold focus:outline-none text-xs cursor-pointer appearance-none truncate"
                >
                  <option value="ALL" className="bg-surface text-editorial-title">
                    Semua Penerbit
                  </option>
                  {publishers.map((p) => (
                    <option key={p.id} value={p.id} className="bg-surface text-editorial-title">
                      {p.shortName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'ALL' | 'RELEASED' | 'PREORDER')
                  }
                  aria-label="Filter status rilis"
                  className="w-full h-10 pl-3 pr-7 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle text-editorial-title focus:border-border-bold focus:outline-none text-xs cursor-pointer appearance-none truncate"
                >
                  <option value="ALL" className="bg-surface text-editorial-title">
                    Semua Status
                  </option>
                  <option value="RELEASED" className="bg-surface text-editorial-title">
                    Sudah Rilis
                  </option>
                  <option value="PREORDER" className="bg-surface text-editorial-title">
                    Pre-Order
                  </option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'latest' | 'title' | 'price_low' | 'price_high',
                    )
                  }
                  aria-label="Urutkan katalog"
                  className="w-full h-10 pl-3 pr-7 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle text-editorial-title focus:border-border-bold focus:outline-none text-xs cursor-pointer appearance-none truncate"
                >
                  <option value="latest" className="bg-surface text-editorial-title">
                    Terbaru
                  </option>
                  <option value="title" className="bg-surface text-editorial-title">
                    Judul (A–Z)
                  </option>
                  <option value="price_low" className="bg-surface text-editorial-title">
                    Harga Terendah
                  </option>
                  <option value="price_high" className="bg-surface text-editorial-title">
                    Harga Tertinggi
                  </option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Grid */}
        {filteredBooks.length === 0 ? (
          <div className="py-20 text-center rounded-2xl bg-surface border border-border-subtle space-y-3 px-4">
            <BookOpen className="w-8 h-8 text-editorial-faint mx-auto stroke-[1.5]" />
            <h3 className="text-sm font-medium text-editorial-title">
              Buku yang dicari belum ketemu
            </h3>
            <p className="text-xs text-editorial-muted max-w-sm mx-auto">
              Coba ganti kata kunci atau kembalikan filter ke pengaturan awal.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-lg bg-surface-raised hover:bg-border-subtle text-xs font-medium text-editorial-title border border-border-medium transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
            {visibleBooks.map((book) => (
              <ReleaseCard key={book.id} book={book} />
            ))}
          </div>
        )}

        {/* Load More */}
        {hasMore && (
          <div className="flex justify-center pt-6 pb-2">
            <button
              type="button"
              onClick={loadMore}
              className="px-6 py-2.5 rounded-lg bg-surface hover:bg-surface-raised border border-border-medium hover:border-border-bold text-xs font-mono text-editorial-title transition-colors tabular-nums"
            >
              Muat lebih banyak ({(filteredBooks.length - visibleCount).toLocaleString('id-ID')}{' '}
              tersisa)
            </button>
          </div>
        )}
      </section>
    </div>
  );
});

export function ReleaseFeedSkeleton() {
  return (
    <div className="space-y-14">
      <div className="space-y-3 max-w-2xl">
        <div className="h-10 w-3/4 cover-skeleton-flat rounded-lg" />
        <div className="h-4 w-full cover-skeleton-flat rounded" />
        <div className="h-4 w-48 cover-skeleton-flat rounded" />
      </div>

      <div className="h-64 w-full rounded-2xl border border-border-subtle cover-skeleton-flat" />

      <div className="space-y-5">
        <div className="h-6 w-48 cover-skeleton-flat rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-xl border border-border-subtle cover-skeleton-flat"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
