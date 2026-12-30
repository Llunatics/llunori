'use client';

import React, { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CoverImage } from '../books/cover-image';
import { Series } from '@/lib/types';
import { useCollection } from '@/hooks/use-collection';
import { EASE_OUT } from '@/lib/ease';
import {
  loadPersistedViewState,
  savePersistedViewState,
  syncUrlQuery,
} from '@/lib/filter-persistence';
import {
  Layers,
  Search,
  BookOpen,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Check,
} from 'lucide-react';

function getSeriesMonogram(name: string): string {
  const clean = name.replace(/^[^a-zA-Z0-9]+/, '');
  const words = clean.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  if (words.length === 1 && words[0].length === 1) {
    return words[0].toUpperCase();
  }
  return '';
}

const PAGE_SIZE = 60;

/**
 * Slim directory DTO: the page ships ~3,200 series to the client, so it
 * passes only the fields the directory renders/filters on.
 */
export interface DirectorySeries {
  id: string;
  slug: string;
  name: string;
  publisherId: string;
  publisherName: string;
  author?: string;
  type: Series['type'];
  status: Series['status'];
  totalVolumes: number;
  coverImage?: string;
  isArchive?: boolean;
  archiveYearFirstVol?: number | string | null;
}

interface SeriesDirectoryViewProps {
  allSeries: DirectorySeries[];
  bindUpSeriesIds: string[];
}

export function SeriesDirectoryView({ allSeries, bindUpSeriesIds }: SeriesDirectoryViewProps) {
  const { ownedItems, isLoaded } = useCollection();

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'MANGA' | 'LIGHT_NOVEL'>('ALL');
  const [pubFilter, setPubFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'ONGOING' | 'ARCHIVE'>(
    'ALL',
  );
  const [sortBy, setSortBy] = useState<'name' | 'volumes_high' | 'volumes_low'>('name');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [editionFilter, setEditionFilter] = useState<
    'ALL' | 'REGULAR' | 'BINDUP' | 'ONESHOT' | 'SHORT'
  >('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeFilterGroup, setActiveFilterGroup] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const [portalMounted, setPortalMounted] = useState(false);
  useEffect(() => setPortalMounted(true), []);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hydratedRef = useRef(false);
  const suppressResetRef = useRef(false);
  const pendingScrollRef = useRef<number | null>(null);

  const bindUpSeriesIdSet = useMemo(() => new Set(bindUpSeriesIds), [bindUpSeriesIds]);

  const ownedSeriesMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (!isLoaded) return map;
    for (const item of ownedItems) {
      if (item.seriesId) {
        if (!map.has(item.seriesId)) {
          map.set(item.seriesId, new Set());
        }
        map.get(item.seriesId)!.add(item.bookId);
      }
    }
    return map;
  }, [ownedItems, isLoaded]);

  const PUBLISHER_GROUPS = useMemo(
    () => [
      {
        id: 'grp_pgi',
        name: 'Phoenix Gramedia Indonesia',
        matchIds: ['pub_pgi', 'arc_phoenix'],
      },
      {
        id: 'grp_elex',
        name: 'Elex Media Komputindo',
        matchIds: ['pub_elex', 'arc_elex'],
        subs: [{ id: 'arc_level', name: 'Level' }],
      },
      {
        id: 'grp_mnc',
        name: 'm&c! Publishing',
        matchIds: ['pub_mnc', 'arc_m-c'],
        subs: [
          { id: 'arc_akasha', name: 'Akasha' },
          { id: 'arc_clover', name: 'Clover' },
        ],
      },
    ],
    [],
  );

  const publishers = useMemo(() => {
    const seenIds = new Set<string>();
    for (const s of allSeries) seenIds.add(s.publisherId);
    const groupedIds = new Set<string>();
    for (const g of PUBLISHER_GROUPS) {
      for (const id of g.matchIds) groupedIds.add(id);
      for (const sub of g.subs || []) groupedIds.add(sub.id);
    }
    const othersCount = Array.from(seenIds).filter((id) => !groupedIds.has(id)).length;
    return { groups: PUBLISHER_GROUPS, othersCount };
  }, [allSeries, PUBLISHER_GROUPS]);

  const getPublisherLabel = (filterVal: string): string => {
    if (filterVal === 'ALL') return 'Semua Penerbit';
    if (filterVal === 'OTHERS') return 'Penerbit Lainnya';
    for (const g of PUBLISHER_GROUPS) {
      if (filterVal === g.id) return g.name;
      for (const sub of g.subs || []) {
        if (filterVal === sub.id) return `${g.name.split(' ')[0]} (${sub.name})`;
      }
    }
    return filterVal;
  };

  const resolvePubFilter = (filterVal: string): Set<string> | null => {
    if (filterVal === 'ALL') return null;
    if (filterVal === 'OTHERS') {
      const groupedIds = new Set<string>();
      for (const g of PUBLISHER_GROUPS) {
        for (const id of g.matchIds) groupedIds.add(id);
        for (const sub of g.subs || []) groupedIds.add(sub.id);
      }
      const seenIds = new Set<string>();
      for (const s of allSeries) seenIds.add(s.publisherId);
      return new Set(Array.from(seenIds).filter((id) => !groupedIds.has(id)));
    }
    for (const g of PUBLISHER_GROUPS) {
      if (filterVal === g.id) {
        const ids = new Set(g.matchIds);
        for (const sub of g.subs || []) ids.add(sub.id);
        return ids;
      }
      for (const sub of g.subs || []) {
        if (filterVal === sub.id) return new Set([sub.id]);
      }
    }
    return new Set([filterVal]);
  };

  const filteredSeries = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();
    const pubIds = resolvePubFilter(pubFilter);

    return allSeries
      .filter((s) => {
        if (formatFilter !== 'ALL' && s.type !== formatFilter) return false;
        if (pubIds && !pubIds.has(s.publisherId)) return false;
        if (statusFilter === 'COMPLETED' && s.status !== 'COMPLETED') return false;
        if (statusFilter === 'ONGOING' && (s.status !== 'ONGOING' || s.isArchive)) return false;
        if (statusFilter === 'ARCHIVE' && !s.isArchive) return false;
        if (editionFilter === 'BINDUP' && !bindUpSeriesIdSet.has(s.id)) return false;
        if (editionFilter === 'REGULAR' && bindUpSeriesIdSet.has(s.id)) return false;
        if (editionFilter === 'ONESHOT' && s.totalVolumes !== 1) return false;
        if (editionFilter === 'SHORT' && (s.totalVolumes < 2 || s.totalVolumes > 4)) return false;
        if (q) {
          const matchName = s.name.toLowerCase().includes(q);
          const matchAuthor = s.author?.toLowerCase().includes(q);
          const matchPub = s.publisherName.toLowerCase().includes(q);
          if (!matchName && !matchAuthor && !matchPub) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'volumes_high') return b.totalVolumes - a.totalVolumes;
        if (sortBy === 'volumes_low') return a.totalVolumes - b.totalVolumes;
        return a.name.localeCompare(b.name);
      });
  }, [
    allSeries,
    formatFilter,
    pubFilter,
    statusFilter,
    deferredSearchQuery,
    sortBy,
    editionFilter,
    bindUpSeriesIdSet,
  ]);

  const activeFilterCount =
    (formatFilter !== 'ALL' ? 1 : 0) +
    (editionFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (pubFilter !== 'ALL' ? 1 : 0) +
    (sortBy !== 'name' ? 1 : 0);

  const resetFilters = () => {
    setFormatFilter('ALL');
    setEditionFilter('ALL');
    setStatusFilter('ALL');
    setPubFilter('ALL');
    setSortBy('name');
  };

  const filterGroups = useMemo(
    () => [
      {
        id: 'format',
        label: 'Format',
        currentValueLabel:
          formatFilter === 'ALL' ? 'Semua' : formatFilter === 'MANGA' ? 'Manga' : 'Light Novel',
        isNonDefault: formatFilter !== 'ALL',
        title: 'Pilih Format',
        currentValue: formatFilter,
        setter: (val: string) => setFormatFilter(val as 'ALL' | 'MANGA' | 'LIGHT_NOVEL'),
        options: [
          { value: 'ALL', label: 'Semua' },
          { value: 'MANGA', label: 'Manga' },
          { value: 'LIGHT_NOVEL', label: 'Light Novel' },
        ],
      },
      {
        id: 'edition',
        label: 'Jenis Edisi',
        currentValueLabel:
          editionFilter === 'ALL'
            ? 'Semua Edisi'
            : editionFilter === 'REGULAR'
              ? 'Edisi Reguler'
              : editionFilter === 'BINDUP'
                ? 'Bind-Up & Omnibus'
                : editionFilter === 'ONESHOT'
                  ? 'Oneshot (1 vol)'
                  : 'Seri Pendek (2–4 vol)',
        isNonDefault: editionFilter !== 'ALL',
        title: 'Pilih Jenis Edisi',
        currentValue: editionFilter,
        setter: (val: string) =>
          setEditionFilter(val as 'ALL' | 'REGULAR' | 'BINDUP' | 'ONESHOT' | 'SHORT'),
        options: [
          { value: 'ALL', label: 'Semua Edisi' },
          { value: 'REGULAR', label: 'Edisi Reguler' },
          { value: 'BINDUP', label: 'Bind-Up & Omnibus' },
          { value: 'ONESHOT', label: 'Oneshot (1 vol)' },
          { value: 'SHORT', label: 'Seri Pendek (2–4 vol)' },
        ],
      },
      {
        id: 'status',
        label: 'Status Seri',
        currentValueLabel:
          statusFilter === 'ALL'
            ? 'Semua Status'
            : statusFilter === 'ONGOING'
              ? 'Berlangsung'
              : statusFilter === 'COMPLETED'
                ? 'Tamat'
                : 'Arsip Lama',
        isNonDefault: statusFilter !== 'ALL',
        title: 'Pilih Status Seri',
        currentValue: statusFilter,
        setter: (val: string) =>
          setStatusFilter(val as 'ALL' | 'COMPLETED' | 'ONGOING' | 'ARCHIVE'),
        options: [
          { value: 'ALL', label: 'Semua Status' },
          { value: 'ONGOING', label: 'Berlangsung' },
          { value: 'COMPLETED', label: 'Tamat' },
          { value: 'ARCHIVE', label: 'Arsip Lama' },
        ],
      },
      {
        id: 'publisher',
        label: 'Penerbit',
        currentValueLabel: getPublisherLabel(pubFilter),
        isNonDefault: pubFilter !== 'ALL',
        title: 'Pilih Penerbit',
        currentValue: pubFilter,
        setter: (val: string) => setPubFilter(val),
        options: [
          { value: 'ALL', label: 'Semua Penerbit' },
          ...publishers.groups.flatMap((g) => [
            { value: g.id, label: g.name },
            ...(g.subs || []).map((sub) => ({
              value: sub.id,
              label: `${g.name.split(' ')[0]} (${sub.name})`,
            })),
          ]),
          ...(publishers.othersCount > 0
            ? [{ value: 'OTHERS', label: `Lainnya (${publishers.othersCount} penerbit)` }]
            : []),
        ],
      },
      {
        id: 'sort',
        label: 'Urutkan',
        currentValueLabel:
          sortBy === 'name'
            ? 'Judul (A–Z)'
            : sortBy === 'volumes_high'
              ? 'Volume Terbanyak'
              : 'Volume Sedikit',
        isNonDefault: sortBy !== 'name',
        title: 'Urutkan Berdasarkan',
        currentValue: sortBy,
        setter: (val: string) => setSortBy(val as 'name' | 'volumes_high' | 'volumes_low'),
        options: [
          { value: 'name', label: 'Judul (A–Z)' },
          { value: 'volumes_high', label: 'Volume Terbanyak' },
          { value: 'volumes_low', label: 'Volume Sedikit' },
        ],
      },
    ],
    [formatFilter, editionFilter, statusFilter, pubFilter, sortBy, publishers],
  );

  const activeGroupConfig = filterGroups.find((g) => g.id === activeFilterGroup);

  useEffect(() => {
    if (!isFilterOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeFilterGroup !== null) {
          setActiveFilterGroup(null);
        } else {
          setIsFilterOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFilterOpen, activeFilterGroup]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const format = params.get('type') || params.get('format');
    if (format) {
      const upper = format.toUpperCase();
      if (upper === 'MANGA' || upper === 'LIGHT_NOVEL') setFormatFilter(upper);
    }
    const publisher = params.get('publisher');
    if (publisher) setPubFilter(publisher);
    const status = params.get('status');
    if (status) {
      const upper = status.toUpperCase();
      if (upper === 'COMPLETED' || upper === 'ONGOING' || upper === 'ARCHIVE')
        setStatusFilter(upper);
    }
    const edition = params.get('edition');
    if (edition) {
      const upper = edition.toUpperCase();
      if (upper === 'BINDUP' || upper === 'REGULAR' || upper === 'ONESHOT' || upper === 'SHORT')
        setEditionFilter(upper);
    }
    const sort = params.get('sort');
    if (sort === 'name' || sort === 'volumes_high' || sort === 'volumes_low') setSortBy(sort);
    const q = params.get('q');
    if (q) setSearchQuery(q);

    const persisted = loadPersistedViewState(window.location.pathname);
    if (persisted?.visibleCount && persisted.visibleCount > PAGE_SIZE) {
      suppressResetRef.current = true;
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
      if (formatFilter !== 'ALL') {
        params.set('type', formatFilter.toLowerCase());
        params.set('format', formatFilter);
      }
      if (pubFilter !== 'ALL') params.set('publisher', pubFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (editionFilter !== 'ALL') params.set('edition', editionFilter);
      if (sortBy !== 'name') params.set('sort', sortBy);
      const q = searchQuery.trim();
      if (q) params.set('q', q);
      syncUrlQuery(params);
    }, 200);
    return () => clearTimeout(timer);
  }, [formatFilter, pubFilter, statusFilter, editionFilter, sortBy, searchQuery]);

  useEffect(() => {
    if (suppressResetRef.current) {
      suppressResetRef.current = false;
      return;
    }
    setVisibleCount(PAGE_SIZE);
  }, [formatFilter, pubFilter, statusFilter, searchQuery, sortBy, editionFilter]);

  useEffect(() => {
    if (pendingScrollRef.current != null && visibleCount > PAGE_SIZE) {
      const y = pendingScrollRef.current;
      pendingScrollRef.current = null;
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  }, [visibleCount]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((c) => c + PAGE_SIZE);
        }
      },
      { rootMargin: '800px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const persistViewState = () => {
    savePersistedViewState(window.location.pathname, {
      visibleCount,
      scrollY: window.scrollY,
    });
  };

  return (
    <div className="space-y-8 pb-16" onClickCapture={persistViewState}>
      {/* 1. Header */}
      <section className="max-w-3xl space-y-3 border-b border-border-subtle pb-7">
        <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
          Direktori Seri
        </h1>

        <p className="text-sm sm:text-base text-editorial-body leading-relaxed max-w-2xl">
          Daftar seri manga dan light novel dari Elex Media Komputindo, m&amp;c!, dan Phoenix
          Gramedia Indonesia —{' '}
          <span className="font-mono font-semibold text-editorial-title tabular-nums">
            {allSeries.length.toLocaleString('id-ID')}
          </span>{' '}
          seri terdaftar termasuk arsip terbitan lama.
        </p>

        <div className="pt-1">
          <Link
            href="/bind-up"
            data-testid="series-bindup-link"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-editorial-muted hover:text-editorial-title transition-colors"
          >
            <span>Lihat Direktori Edisi Bind-Up &amp; Omnibus</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* 2. Search & Filter Command Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-editorial-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul seri, pengarang, penerbit…"
              className="w-full h-10 pl-10 pr-9 rounded-lg bg-surface border border-border-medium focus:border-border-bold text-editorial-title placeholder:text-editorial-faint focus:outline-none transition-colors text-base sm:text-sm"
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

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-expanded={isFilterOpen}
            data-testid="series-filter-trigger"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-surface hover:bg-surface-raised border border-border-medium hover:border-border-bold px-3.5 text-xs sm:text-sm font-medium text-editorial-title transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4 text-editorial-muted" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-accent px-1.5 font-mono text-[11px] font-semibold text-accent-fg tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {formatFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-border-medium px-2.5 py-1 text-editorial-title text-xs">
                <span>Format: {formatFilter === 'MANGA' ? 'Manga' : 'Light Novel'}</span>
                <button
                  type="button"
                  onClick={() => setFormatFilter('ALL')}
                  aria-label="Hapus filter format"
                  className="text-editorial-muted hover:text-editorial-title"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {editionFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-border-medium px-2.5 py-1 text-editorial-title text-xs">
                <span>
                  Edisi:{' '}
                  {editionFilter === 'BINDUP'
                    ? 'Bind-Up & Omnibus'
                    : editionFilter === 'REGULAR'
                      ? 'Edisi Reguler'
                      : editionFilter === 'ONESHOT'
                        ? 'Oneshot (1 vol)'
                        : 'Seri Pendek (2–4 vol)'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditionFilter('ALL')}
                  aria-label="Hapus filter edisi"
                  className="text-editorial-muted hover:text-editorial-title"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {statusFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-border-medium px-2.5 py-1 text-editorial-title text-xs">
                <span>
                  Status:{' '}
                  {statusFilter === 'COMPLETED'
                    ? 'Tamat'
                    : statusFilter === 'ONGOING'
                      ? 'Berlangsung'
                      : 'Arsip Lama'}
                </span>
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  aria-label="Hapus filter status"
                  className="text-editorial-muted hover:text-editorial-title"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {pubFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-border-medium px-2.5 py-1 text-editorial-title text-xs">
                <span>Penerbit: {getPublisherLabel(pubFilter)}</span>
                <button
                  type="button"
                  onClick={() => setPubFilter('ALL')}
                  aria-label="Hapus filter penerbit"
                  className="text-editorial-muted hover:text-editorial-title"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {sortBy !== 'name' && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-border-medium px-2.5 py-1 text-editorial-title text-xs">
                <span>
                  Urutan: {sortBy === 'volumes_high' ? 'Volume Terbanyak' : 'Volume Sedikit'}
                </span>
                <button
                  type="button"
                  onClick={() => setSortBy('name')}
                  aria-label="Hapus filter urutan"
                  className="text-editorial-muted hover:text-editorial-title"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-mono text-editorial-muted hover:text-editorial-title underline underline-offset-4 ml-1 transition-colors"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* 3. Filter Sheet / Dialog */}
      {portalMounted &&
        createPortal(
          <AnimatePresence>
            {isFilterOpen && (
              <motion.div
                key="series-filter-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
                onClick={() => {
                  setIsFilterOpen(false);
                  setActiveFilterGroup(null);
                }}
              >
                <motion.div
                  key="series-filter-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Filter Direktori Seri"
                  data-testid="series-filter-sheet"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="w-full sm:max-w-md max-h-[85vh] overflow-hidden rounded-t-2xl sm:rounded-2xl lln-popover p-5 flex flex-col text-xs text-editorial-title"
                  onClick={(e) => e.stopPropagation()}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {activeGroupConfig ? (
                      <motion.div
                        key={`group-${activeGroupConfig.id}`}
                        data-testid={`filter-group-popup-${activeGroupConfig.id}`}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, x: 14 }}
                        transition={{ duration: 0.16, ease: EASE_OUT }}
                        className="flex flex-col h-full"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-border-subtle mb-3">
                          <button
                            type="button"
                            data-testid="filter-popup-back"
                            onClick={() => setActiveFilterGroup(null)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-editorial-muted hover:text-editorial-title py-1 px-2 rounded-lg hover:bg-surface-raised transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Kembali</span>
                          </button>
                          <h3 className="text-sm font-semibold text-editorial-title">
                            {activeGroupConfig.title}
                          </h3>
                          <div className="w-16" />
                        </div>

                        <div className="space-y-1 max-h-[60vh] overflow-y-auto py-1">
                          {activeGroupConfig.options.map((opt) => {
                            const selected = opt.value === activeGroupConfig.currentValue;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                data-testid={`filter-option-${activeGroupConfig.id}-${opt.value}`}
                                onClick={() => {
                                  activeGroupConfig.setter(opt.value);
                                  setActiveFilterGroup(null);
                                }}
                                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors ${
                                  selected
                                    ? 'bg-surface-raised text-editorial-title font-medium border border-border-medium'
                                    : 'text-editorial-body hover:bg-surface-raised/60 hover:text-editorial-title border border-transparent'
                                }`}
                              >
                                <span>{opt.label}</span>
                                {selected && <Check className="w-4 h-4 text-editorial-title shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="group-root"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, x: -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, x: -14 }}
                        transition={{ duration: 0.16, ease: EASE_OUT }}
                        className="flex flex-col gap-4"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                          <div className="flex items-center gap-2">
                            <SlidersHorizontal className="h-4 w-4 text-editorial-muted" />
                            <h2 className="text-base font-semibold text-editorial-title">
                              Filter Direktori Seri
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsFilterOpen(false)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
                            aria-label="Tutup filter"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface overflow-hidden">
                          {filterGroups.map((group) => (
                            <button
                              key={group.id}
                              type="button"
                              data-testid={`filter-group-row-${group.id}`}
                              onClick={() => setActiveFilterGroup(group.id)}
                              className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-surface-raised transition-colors"
                            >
                              <span className="text-sm font-medium text-editorial-title">
                                {group.label}
                              </span>
                              <span className="inline-flex items-center gap-2 text-xs font-mono text-editorial-muted min-w-0">
                                <span
                                  className={`truncate max-w-[170px] ${
                                    group.isNonDefault ? 'text-editorial-title font-medium' : ''
                                  }`}
                                >
                                  {group.currentValueLabel}
                                </span>
                                <ChevronRight className="w-4 h-4 text-editorial-faint shrink-0" />
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={resetFilters}
                            disabled={activeFilterCount === 0}
                            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                              activeFilterCount === 0
                                ? 'text-editorial-faint cursor-not-allowed opacity-50'
                                : 'text-editorial-muted hover:text-editorial-title bg-surface hover:bg-surface-raised border border-border-subtle'
                            }`}
                          >
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsFilterOpen(false)}
                            className="rounded-lg bg-accent text-accent-fg font-semibold px-5 py-2 text-xs hover:opacity-90 active:scale-[0.97] transition-[opacity,transform]"
                          >
                            Selesai
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* 4. Series Cards Grid */}
      {filteredSeries.length === 0 ? (
        <div className="py-20 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2.5">
          <BookOpen className="w-8 h-8 text-editorial-faint mx-auto stroke-[1.5]" />
          <h3 className="text-sm font-medium text-editorial-title">
            Seri yang dicari belum ketemu
          </h3>
          <p className="text-xs text-editorial-muted">Coba ganti kata kunci atau reset filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredSeries.slice(0, visibleCount).map((series) => {
            const ownedBookIds = ownedSeriesMap.get(series.id) || new Set();
            const ownedCount = ownedBookIds.size;
            const percent =
              series.totalVolumes > 0
                ? Math.min(100, Math.round((ownedCount / series.totalVolumes) * 100))
                : 0;
            const monogram = getSeriesMonogram(series.name);

            return (
              <Link
                key={series.id}
                href={`/series/${series.slug}`}
                className="group flex flex-col p-4 rounded-xl border border-border-subtle bg-surface hover:bg-surface-raised hover:border-border-medium transition-colors"
              >
                <div className="flex gap-3.5 items-start">
                  {/* Cover */}
                  <div className="relative aspect-[2/3] w-16 sm:w-[72px] shrink-0 rounded-lg overflow-hidden book-cover-frame">
                    {series.coverImage ? (
                      <CoverImage
                        src={series.coverImage}
                        alt={series.name}
                        width={72}
                        height={108}
                        imgClassName="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-1.5 text-center bg-surface-sunken select-none">
                        {monogram ? (
                          <span className="font-mono text-sm font-semibold text-editorial-title leading-none mb-1">
                            {monogram}
                          </span>
                        ) : (
                          <Layers className="w-4 h-4 text-editorial-faint mb-1" />
                        )}
                        <span className="text-[9px] text-editorial-muted line-clamp-2 leading-tight">
                          {series.name}
                        </span>
                      </div>
                    )}

                    <span className="pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-medium bg-black/80 text-zinc-100 border border-white/10">
                      {series.type === 'LIGHT_NOVEL' ? 'LN' : 'Manga'}
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-editorial-muted">
                      <span className="truncate max-w-[130px]">{series.publisherName}</span>
                      <span className="text-editorial-faint">·</span>
                      <span>{series.status === 'COMPLETED' ? 'Tamat' : 'Berjalan'}</span>
                      {series.isArchive && (
                        <>
                          <span className="text-editorial-faint">·</span>
                          <span className="text-editorial-title">Arsip</span>
                        </>
                      )}
                      {bindUpSeriesIdSet.has(series.id) && (
                        <>
                          <span className="text-editorial-faint">·</span>
                          <span className="text-editorial-title">Bind-Up</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-sm font-medium text-editorial-title group-hover:underline underline-offset-4 decoration-border-bold line-clamp-2 leading-snug tracking-[-0.01em]">
                      {series.name}
                    </h3>

                    {series.author && (
                      <p className="mt-1 text-xs text-editorial-faint truncate">{series.author}</p>
                    )}

                    <div className="mt-2.5 flex items-baseline justify-between text-[11px] font-mono text-editorial-muted tabular-nums">
                      <span>{series.totalVolumes} Volume</span>
                      {ownedCount > 0 && (
                        <span className="text-editorial-title font-medium">
                          {ownedCount} Milik ({percent}%)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {ownedCount > 0 && (
                  <div className="w-full h-1 rounded-full bg-surface-sunken overflow-hidden mt-3">
                    <div
                      className="h-full bg-accent transition-all duration-300 rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Infinite scroll sentinel */}
      {filteredSeries.length > 0 && (
        <div ref={sentinelRef} className="pt-4 text-center">
          <p className="text-xs font-mono text-editorial-faint tabular-nums">
            Menampilkan {Math.min(visibleCount, filteredSeries.length).toLocaleString('id-ID')} dari{' '}
            {filteredSeries.length.toLocaleString('id-ID')} seri
          </p>
        </div>
      )}
    </div>
  );
}
