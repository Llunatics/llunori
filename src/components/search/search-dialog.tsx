'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Layers,
  Search,
  X,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { getAllBooks } from '@/lib/catalog-service';
import { getUnifiedSeries } from '@/lib/kki-service';
import { formatRupiah } from '@/lib/formatters';
import { EASE_OUT } from '@/lib/ease';

interface SearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchRow {
  id: string;
  group: string;
  label: string;
  meta?: string;
  href?: string;
  action?: () => void;
  icon?: React.ReactNode;
}

const RECENT_KEY = 'llunori_recent_searches';
const MAX_RECENT = 5;

const ROW_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 36,
  mass: 0.65,
};

function readRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (clean.length < 2 || typeof window === 'undefined') return readRecentSearches();
  const next = [clean, ...readRecentSearches().filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    MAX_RECENT,
  );
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function SearchDialog({ isOpen, onClose }: SearchDialogProps) {
  const router = useRouter();
  const inputId = useId();
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  const allSeries = useMemo(() => getUnifiedSeries(), []);
  const allBooks = useMemo(() => getAllBooks(), []);

  useEffect(() => {
    if (!isOpen) return;
    setRecent(readRecentSearches());
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const rows: SearchRow[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      return recent.map((term) => ({
        id: `recent-${term.toLowerCase()}`,
        group: 'Pencarian Terakhir',
        label: term,
        icon: <Clock className="w-3.5 h-3.5" />,
        action: () => {
          setQuery(term);
          inputRef.current?.focus();
        },
      }));
    }

    const matchedSeries: SearchRow[] = [];
    for (const s of allSeries) {
      if (
        s.name.toLowerCase().includes(q) ||
        s.originalTitle?.toLowerCase().includes(q) ||
        s.author?.toLowerCase().includes(q)
      ) {
        const volText = s.totalVolumes ? `${s.totalVolumes} vol` : s.isArchive ? 'Arsip' : 'Seri';
        matchedSeries.push({
          id: `series-${s.slug}`,
          group: 'Seri',
          label: s.name,
          meta: `${volText} · ${s.publisherName}`,
          href: `/series/${s.slug}`,
          icon: <Layers className="w-4 h-4" />,
        });
        if (matchedSeries.length >= 5) break;
      }
    }

    const matchedBooks: SearchRow[] = [];
    for (const b of allBooks) {
      const authorHit =
        Array.isArray(b.authors) &&
        b.authors.some((a) => typeof a === 'string' && a.toLowerCase().includes(q));
      if (
        b.title.toLowerCase().includes(q) ||
        b.seriesName?.toLowerCase().includes(q) ||
        b.isbn13?.includes(q) ||
        authorHit
      ) {
        matchedBooks.push({
          id: `book-${b.slug}`,
          group: 'Buku',
          label: b.title,
          meta: `${b.publisherShortName} · ${formatRupiah(b.currentPrice)}`,
          href: `/books/${b.slug}`,
          icon: <BookOpen className="w-4 h-4" />,
        });
        if (matchedBooks.length >= 8) break;
      }
    }

    const allResultsRow: SearchRow = {
      id: 'search-all',
      group: 'Semua Hasil',
      label: `Lihat semua hasil untuk "${query.trim()}"`,
      href: `/search?q=${encodeURIComponent(query.trim())}`,
      icon: <ArrowRight className="w-4 h-4" />,
    };

    return [...matchedSeries, ...matchedBooks, allResultsRow];
  }, [query, recent, allSeries, allBooks]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<string, { row: SearchRow; index: number }[]>();
    rows.forEach((row, index) => {
      const list = map.get(row.group) ?? [];
      list.push({ row, index });
      map.set(row.group, list);
    });
    return Array.from(map.entries());
  }, [rows]);

  const clearRecent = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  const runRow = (row: SearchRow) => {
    if (row.action) {
      row.action();
      return;
    }
    if (query.trim().length >= 2) {
      setRecent(saveRecentSearch(query));
    }
    onClose();
    if (row.href) {
      router.push(row.href);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (query) {
        setQuery('');
      } else {
        onClose();
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (rows[activeIndex]) {
        runRow(rows[activeIndex]);
      } else if (query.trim()) {
        setRecent(saveRecentSearch(query));
        onClose();
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  const hasQuery = query.trim().length > 0;
  const hasMatches = rows.some((r) => r.id !== 'search-all');

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian Llunori"
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-16 sm:pt-20"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="relative z-10 w-full max-w-lg rounded-xl lln-popover overflow-hidden"
          >
            {/* Search input row */}
            <div className="flex items-center gap-2.5 px-4 h-12 border-b border-border-subtle">
              <Search className="w-4 h-4 text-editorial-muted shrink-0" />
              <label htmlFor={inputId} className="sr-only">
                Cari judul, seri, pengarang, atau ISBN
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={`${inputId}-list`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Cari judul, seri, pengarang, atau ISBN…"
                autoComplete="off"
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-editorial-title placeholder:text-editorial-faint focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Hapus pencarian"
                  className="p-1 rounded-md text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pencarian"
                className="px-2 py-1 rounded-md border border-border-subtle text-[11px] font-mono text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
              >
                Esc
              </button>
            </div>

            {/* Results / Clean empty state */}
            <motion.div
              layoutRoot
              id={`${inputId}-list`}
              role="listbox"
              className="max-h-[58vh] sm:max-h-[380px] overflow-y-auto p-2"
            >
              {!hasQuery && rows.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-1.5">
                  <p className="text-xs text-editorial-body">
                    Cari judul manga, light novel, pengarang, atau ISBN.
                  </p>
                  <p className="text-[11px] font-mono text-editorial-faint">
                    Tekan Enter untuk membuka halaman hasil lengkap
                  </p>
                </div>
              ) : (
                <>
                  {hasQuery && !hasMatches && (
                    <div className="py-8 px-4 text-center">
                      <p className="text-xs text-editorial-muted">
                        Tidak ada hasil langsung untuk &ldquo;{query.trim()}&rdquo;.
                      </p>
                    </div>
                  )}

                  {grouped.map(([group, entries]) => (
                    <div key={group} className="py-1">
                      <div className="flex items-center justify-between px-2.5 py-1">
                        <span className="text-[11px] font-mono text-editorial-faint">
                          {group}
                        </span>
                        {group === 'Pencarian Terakhir' && (
                          <button
                            type="button"
                            onClick={clearRecent}
                            className="text-[11px] font-mono text-editorial-faint hover:text-editorial-title transition-colors"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                      {entries.map(({ row, index }) => {
                        const isActive = index === activeIndex;
                        return (
                          <button
                            key={row.id}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => runRow(row)}
                            className={`relative w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors duration-150 ${
                              isActive ? 'text-editorial-title' : 'text-editorial-body'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="lln-search-active-row"
                                aria-hidden="true"
                                transition={reduce ? { duration: 0.01 } : ROW_SPRING}
                                className="absolute inset-0 -z-10 rounded-lg bg-surface-raised"
                              />
                            )}
                            <span
                              className={`relative z-10 shrink-0 transition-colors ${
                                isActive ? 'text-editorial-title' : 'text-editorial-muted'
                              }`}
                            >
                              {row.icon}
                            </span>
                            <span className="relative z-10 flex-1 min-w-0">
                              <span className="block text-[13px] truncate text-editorial-title font-medium">
                                {row.label}
                              </span>
                              {row.meta && (
                                <span className="block text-[11px] font-mono text-editorial-muted truncate tabular-nums">
                                  {row.meta}
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </>
              )}
            </motion.div>

            {/* Quiet keyboard hint bar on desktop */}
            <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-border-subtle text-[10px] font-mono text-editorial-faint">
              <span>↑↓ navigasi · Enter buka</span>
              <span>Esc tutup</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
