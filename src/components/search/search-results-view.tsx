'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, X, BookOpen, ArrowLeft, ChevronDown } from 'lucide-react';
import { Book } from '@/lib/types';
import { ReleaseCard } from '@/components/books/release-card';

const PAGE_SIZE = 36;

interface SearchResultsViewProps {
  allBooks: Book[];
  popularTags: string[];
}

export function SearchResultsView({ allBooks, popularTags }: SearchResultsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialFormat = (searchParams.get('format') as 'ALL' | 'Manga' | 'Light Novel') || 'ALL';
  const initialPublisher = searchParams.get('publisher') || 'ALL';
  const initialSort =
    (searchParams.get('sortBy') as 'latest' | 'title' | 'price_low' | 'price_high') || 'latest';

  const [inputVal, setInputVal] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Manga' | 'Light Novel'>(initialFormat);
  const [pubFilter, setPubFilter] = useState<string>(initialPublisher);
  const [sortBy, setSortBy] = useState<'latest' | 'title' | 'price_low' | 'price_high'>(
    initialSort,
  );

  // Sync when URL query changes
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setInputVal(q);
    setActiveQuery(q);
    const fmt = searchParams.get('format');
    if (fmt === 'Manga' || fmt === 'Light Novel') {
      setFormatFilter(fmt);
    } else if (!fmt) {
      setFormatFilter('ALL');
    }
    const pub = searchParams.get('publisher');
    setPubFilter(pub || 'ALL');
    const srt = searchParams.get('sortBy');
    if (srt === 'title' || srt === 'price_low' || srt === 'price_high' || srt === 'latest') {
      setSortBy(srt);
    } else {
      setSortBy('latest');
    }
  }, [searchParams]);

  const updateUrlParams = (q: string, fmt: string, pub: string, srt: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (fmt !== 'ALL') params.set('format', fmt);
    if (pub !== 'ALL') params.set('publisher', pub);
    if (srt !== 'latest') params.set('sortBy', srt);
    const queryString = params.toString();
    router.push(queryString ? `/search?${queryString}` : '/search');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    updateUrlParams(trimmed, formatFilter, pubFilter, sortBy);
  };

  const handleTagClick = (tag: string) => {
    setInputVal(tag);
    updateUrlParams(tag, formatFilter, pubFilter, sortBy);
  };

  const rawResults = useMemo(() => {
    if (!activeQuery.trim()) return [];
    const q = activeQuery.toLowerCase().trim();
    return allBooks.filter((b) => {
      const titleMatch = b.title && b.title.toLowerCase().includes(q);
      const seriesMatch = b.seriesName && b.seriesName.toLowerCase().includes(q);
      const origTitleMatch = b.originalTitle && b.originalTitle.toLowerCase().includes(q);
      const isbnMatch = b.isbn13 && b.isbn13.includes(q);
      const categoryMatch = b.category && b.category.toLowerCase().includes(q);
      const authorMatch =
        Array.isArray(b.authors) &&
        b.authors.some((a) => {
          if (typeof a === 'string') return a.toLowerCase().includes(q);
          if (typeof a === 'object' && a && 'name' in a) {
            return String((a as { name: string }).name).toLowerCase().includes(q);
          }
          return false;
        });
      return Boolean(
        titleMatch || seriesMatch || origTitleMatch || isbnMatch || categoryMatch || authorMatch,
      );
    });
  }, [activeQuery, allBooks]);

  const publishers = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of allBooks) {
      if (b.publisherId && b.publisherShortName) {
        map.set(b.publisherId, b.publisherShortName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allBooks]);

  const finalResults = useMemo(() => {
    return rawResults
      .filter((book) => {
        if (formatFilter !== 'ALL' && book.category !== formatFilter) return false;
        if (pubFilter !== 'ALL' && book.publisherId !== pubFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'price_low') return a.currentPrice - b.currentPrice;
        if (sortBy === 'price_high') return b.currentPrice - a.currentPrice;
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      });
  }, [rawResults, formatFilter, pubFilter, sortBy]);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeQuery, formatFilter, pubFilter, sortBy]);

  const visibleResults = useMemo(
    () => finalResults.slice(0, visibleCount),
    [finalResults, visibleCount],
  );
  const hasMore = visibleCount < finalResults.length;

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, finalResults.length));
  }, [finalResults.length]);

  return (
    <div className="space-y-8 pb-16">
      {/* 1. Back Navigation */}
      <div className="flex items-center justify-between border-b border-border-subtle pb-3 text-xs font-mono">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-editorial-muted hover:text-editorial-title transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Katalog</span>
        </Link>
        <span className="text-editorial-faint">Pencarian Katalog</span>
      </div>

      {/* 2. Search Header & Input */}
      <div className="p-5 sm:p-7 rounded-2xl bg-surface border border-border-subtle space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-editorial-title tracking-[-0.025em] leading-tight">
            {activeQuery ? `Hasil untuk "${activeQuery}"` : 'Pencarian Katalog'}
          </h1>
          <p className="text-xs sm:text-sm text-editorial-muted">
            Cari berdasarkan judul, nama seri, ISBN-13, atau pengarang.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-editorial-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Ketik judul komik, light novel, pengarang, ISBN…"
              aria-label="Kata kunci pencarian"
              className="w-full h-10 pl-10 pr-9 rounded-lg bg-surface-sunken border border-border-medium focus:border-border-bold text-editorial-title placeholder:text-editorial-faint focus:outline-none transition-colors text-base sm:text-sm"
            />
            {inputVal && (
              <button
                type="button"
                onClick={() => {
                  setInputVal('');
                  updateUrlParams('', formatFilter, pubFilter, sortBy);
                }}
                aria-label="Hapus kata kunci"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-editorial-muted hover:text-editorial-title p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 transition-opacity shrink-0"
          >
            Cari
          </button>
        </form>

        {popularTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-mono text-editorial-faint mr-1">Seri populer:</span>
            {popularTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleTagClick(tag)}
                className="px-2.5 py-1 rounded-md bg-surface-sunken hover:bg-surface-raised border border-border-subtle text-[11px] text-editorial-muted hover:text-editorial-title transition-colors font-mono"
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Filter Bar */}
      {activeQuery && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 text-xs border-b border-border-subtle pb-4">
          <div className="lg:col-span-5 grid grid-cols-3 p-1 rounded-lg bg-surface border border-border-subtle">
            {(['ALL', 'Manga', 'Light Novel'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => {
                  setFormatFilter(fmt);
                  updateUrlParams(activeQuery, fmt, pubFilter, sortBy);
                }}
                className={`py-1.5 text-center rounded-md transition-colors text-xs truncate ${
                  formatFilter === fmt
                    ? 'bg-accent text-accent-fg font-medium'
                    : 'text-editorial-muted hover:text-editorial-title'
                }`}
              >
                {fmt === 'ALL' ? 'Semua' : fmt}
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-2">
            <div className="relative">
              <select
                value={pubFilter}
                onChange={(e) => {
                  setPubFilter(e.target.value);
                  updateUrlParams(activeQuery, formatFilter, e.target.value, sortBy);
                }}
                aria-label="Filter penerbit"
                className="w-full h-10 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title text-xs focus:outline-none cursor-pointer appearance-none truncate"
              >
                <option value="ALL" className="bg-surface text-editorial-title">
                  Semua Penerbit
                </option>
                {publishers.map((p) => (
                  <option key={p.id} value={p.id} className="bg-surface text-editorial-title">
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'latest' | 'title' | 'price_low' | 'price_high');
                  updateUrlParams(activeQuery, formatFilter, pubFilter, e.target.value);
                }}
                aria-label="Urutkan hasil"
                className="w-full h-10 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title text-xs focus:outline-none cursor-pointer appearance-none truncate"
              >
                <option value="latest" className="bg-surface text-editorial-title">
                  Rilisan Terbaru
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
      )}

      {/* 4. Results */}
      {activeQuery && (
        <div className="space-y-6">
          <p className="text-xs font-mono text-editorial-muted tabular-nums">
            Ditemukan{' '}
            <strong className="text-editorial-title font-semibold">
              {finalResults.length.toLocaleString('id-ID')}
            </strong>{' '}
            judul untuk &quot;{activeQuery}&quot;
          </p>

          {finalResults.length === 0 ? (
            <div className="py-20 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2.5">
              <BookOpen className="w-8 h-8 text-editorial-faint mx-auto stroke-[1.5]" />
              <h3 className="text-sm font-medium text-editorial-title">
                Tidak ada hasil pencarian
              </h3>
              <p className="text-xs text-editorial-muted max-w-sm mx-auto">
                Periksa kembali ejaan kata kunci atau coba gunakan istilah yang lebih umum.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
              {visibleResults.map((book) => (
                <ReleaseCard key={book.id} book={book} />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="flex justify-center pt-6 pb-2">
              <button
                type="button"
                onClick={loadMore}
                className="px-6 py-2.5 rounded-lg bg-surface hover:bg-surface-raised border border-border-medium hover:border-border-bold text-xs font-mono text-editorial-title transition-colors tabular-nums"
              >
                Muat lebih banyak ({(finalResults.length - visibleCount).toLocaleString('id-ID')}{' '}
                tersisa)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
