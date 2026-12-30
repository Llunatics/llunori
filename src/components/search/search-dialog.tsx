'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Calendar,
  Layers,
  Radar,
  BookCopy,
  Library,
  Search,
  X,
  ArrowRight,
  Trash2,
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
  destructive?: boolean;
  icon?: React.ReactNode;
}

const NAV_ROWS: SearchRow[] = [
  {
    id: 'nav-katalog',
    group: 'Navigasi',
    label: 'Katalog Rilisan',
    meta: 'Semua rilis manga & light novel',
    href: '/',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'nav-kalender',
    group: 'Navigasi',
    label: 'Kalender Rilis',
    meta: 'Jadwal terbit mingguan',
    href: '/calendar',
    icon: <Calendar className="w-4 h-4" />,
  },
  {
    id: 'nav-seri',
    group: 'Navigasi',
    label: 'Direktori Seri',
    meta: 'Telusuri berdasarkan judul seri',
    href: '/series',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'nav-radar',
    group: 'Navigasi',
    label: 'Radar Lisensi',
    meta: 'Pengumuman resmi penerbit',
    href: '/radar',
    icon: <Radar className="w-4 h-4" />,
  },
  {
    id: 'nav-bindup',
    group: 'Navigasi',
    label: 'Edisi Bind-Up & Omnibus',
    meta: 'Kompilasi volume multi-in-1',
    href: '/bind-up',
    icon: <BookCopy className="w-4 h-4" />,
  },
  {
    id: 'nav-library',
    group: 'Navigasi',
    label: 'Koleksi & Rak Buku',
    meta: 'Buku dimiliki dan wishlist',
    href: '/library',
    icon: <Library className="w-4 h-4" />,
  },
];

const ROW_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 36,
  mass: 0.65,
};

export function SearchDialog({ isOpen, onClose }: SearchDialogProps) {
  const router = useRouter();
  const inputId = useId();
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const allSeries = useMemo(() => getUnifiedSeries(), []);
  const allBooks = useMemo(() => getAllBooks(), []);

  useEffect(() => {
    if (!isOpen) return;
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
      return [
        ...NAV_ROWS,
        {
          id: 'action-reset-cache',
          group: 'Pengaturan',
          label: 'Reset Filter & Cache Lokal',
          meta: 'Kembalikan pengaturan tampilan ke bawaan',
          destructive: true,
          icon: <Trash2 className="w-4 h-4 text-danger" />,
          action: () => {
            if (typeof window !== 'undefined') {
              const ok = window.confirm(
                'Reset filter dan cache tampilan? Koleksi bukumu tetap aman.',
              );
              if (ok) {
                window.sessionStorage.clear();
                window.localStorage.removeItem('llunori_feed_state');
                window.localStorage.removeItem('nuvellite_feed_state');
                window.location.reload();
              }
            }
          },
        },
      ];
    }

    const matchedNav = NAV_ROWS.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        (n.meta && n.meta.toLowerCase().includes(q)),
    );

    const matchedSeries: SearchRow[] = [];
    for (const s of allSeries) {
      if (
        s.name.toLowerCase().includes(q) ||
        s.originalTitle?.toLowerCase().includes(q) ||
        s.author?.toLowerCase().includes(q)
      ) {
        matchedSeries.push({
          id: `series-${s.slug}`,
          group: 'Seri',
          label: s.name,
          meta: `${s.totalVolumes || 0} vol · ${s.publisherName}`,
          href: `/series/${s.slug}`,
          icon: <Layers className="w-4 h-4" />,
        });
        if (matchedSeries.length >= 6) break;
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
        if (matchedBooks.length >= 10) break;
      }
    }

    const allResultsRow: SearchRow = {
      id: 'search-all',
      group: 'Pencarian Lengkap',
      label: `Lihat semua hasil untuk "${query.trim()}"`,
      meta: 'Buka halaman pencarian',
      href: `/search?q=${encodeURIComponent(query.trim())}`,
      icon: <ArrowRight className="w-4 h-4" />,
    };

    return [...matchedSeries, ...matchedBooks, ...matchedNav, allResultsRow];
  }, [query, allSeries, allBooks]);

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

  const runRow = (row: SearchRow) => {
    onClose();
    if (row.action) {
      setTimeout(() => row.action?.(), 40);
    } else if (row.href) {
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
    } else if (e.key === 'Enter' && rows[activeIndex]) {
      e.preventDefault();
      runRow(rows[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian Llunori"
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 md:pt-20"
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
            className="relative z-10 w-full max-w-xl rounded-xl lln-popover overflow-hidden"
          >
            {/* Search input row */}
            <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-border-subtle">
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
                placeholder="Cari judul komik, seri, pengarang, ISBN…"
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
                className="px-2 py-1 rounded-md border border-border-subtle text-[11px] font-mono text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
              >
                Esc
              </button>
            </div>

            {/* Results */}
            <motion.div
              layoutRoot
              id={`${inputId}-list`}
              role="listbox"
              className="max-h-[60vh] sm:max-h-[380px] overflow-y-auto p-1.5"
            >
              {grouped.map(([group, entries]) => (
                <div key={group} className="py-1">
                  <div className="px-2.5 py-1 text-[11px] font-mono text-editorial-faint">
                    {group}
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
                            row.destructive
                              ? 'text-danger'
                              : isActive
                                ? 'text-editorial-title'
                                : 'text-editorial-muted'
                          }`}
                        >
                          {row.icon}
                        </span>
                        <span className="relative z-10 flex-1 min-w-0">
                          <span
                            className={`block text-[13px] truncate ${
                              row.destructive ? 'text-danger' : 'text-editorial-title font-medium'
                            }`}
                          >
                            {row.label}
                          </span>
                          {row.meta && (
                            <span className="block text-[11px] font-mono text-editorial-muted truncate">
                              {row.meta}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
