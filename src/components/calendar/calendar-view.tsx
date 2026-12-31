'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Book, Publisher } from '@/lib/types';
import { CoverImage } from '@/components/books/cover-image';
import { formatDateWIB, getDayNameWIB, formatRupiah } from '@/lib/formatters';
import { EASE_OUT } from '@/lib/ease';
import { ChevronDown, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';

interface CalendarViewProps {
  books: Book[];
  publishers: Publisher[];
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function toKey(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function todayKey(): string {
  const n = new Date();
  return toKey(n.getFullYear(), n.getMonth(), n.getDate());
}

/**
 * Nearest release day for initial selection and "Hari ini":
 * 1. Exact today if today has releases.
 * 2. Nearest upcoming release inside the current month, else most recent
 *    release inside the current month (prevents jumping into a nearly-empty
 *    next month on the last days of a busy current month).
 * 3. Nearest upcoming release overall, else most recent past release overall.
 */
function nearestReleaseDay(datedByDay: Map<string, Book[]>): string {
  const t = todayKey();
  if (datedByDay.has(t)) return t;

  const currentMonthPrefix = t.slice(0, 8); // "YYYY-MM-"
  let monthFuture: string | null = null;
  let monthPast: string | null = null;
  let future: string | null = null;
  let past: string | null = null;

  for (const k of datedByDay.keys()) {
    if (k.startsWith(currentMonthPrefix)) {
      if (k > t && (monthFuture === null || k < monthFuture)) monthFuture = k;
      if (k < t && (monthPast === null || k > monthPast)) monthPast = k;
    }
    if (k > t && (future === null || k < future)) future = k;
    if (k < t && (past === null || k > past)) past = k;
  }

  return monthFuture ?? monthPast ?? future ?? past ?? t;
}

/** Pick the best release day inside a specific (year, month), if any exists. */
function bestReleaseDayInMonth(
  datedByDay: Map<string, Book[]>,
  year: number,
  month: number,
): string | null {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const t = todayKey();
  let firstDay: string | null = null;
  let upcomingDay: string | null = null;
  let lastPastDay: string | null = null;

  for (const k of datedByDay.keys()) {
    if (!k.startsWith(prefix)) continue;
    if (firstDay === null || k < firstDay) firstDay = k;
    if (k >= t && (upcomingDay === null || k < upcomingDay)) upcomingDay = k;
    if (k < t && (lastPastDay === null || k > lastPastDay)) lastPastDay = k;
  }

  if (t.startsWith(prefix)) {
    return upcomingDay ?? lastPastDay ?? firstDay;
  }
  return firstDay;
}

export function CalendarView({ books, publishers }: CalendarViewProps) {
  const [pubFilter, setPubFilter] = useState('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Manga' | 'Light Novel'>('ALL');

  // All dated books, grouped by YYYY-MM-DD (filters applied).
  const datedByDay = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const b of books) {
      if (!b.releaseDate) continue;
      if (pubFilter !== 'ALL' && b.publisherId !== pubFilter) continue;
      if (formatFilter !== 'ALL' && b.category !== formatFilter) continue;
      const key = b.releaseDate.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(b);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.title.localeCompare(b.title));
    }
    return map;
  }, [books, pubFilter, formatFilter]);

  const initial = useMemo(() => nearestReleaseDay(datedByDay), [datedByDay]);
  const [selected, setSelected] = useState<string>(initial);
  const [viewYear, setViewYear] = useState(() => Number(initial.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(initial.slice(5, 7)) - 1);
  const [monthDir, setMonthDir] = useState<1 | -1>(1);
  const reduce = useReducedMotion();

  // Keep selection/month in sync when filters change the available days.
  const prevDatedByDayRef = useRef(datedByDay);
  useEffect(() => {
    if (prevDatedByDayRef.current === datedByDay) return;
    prevDatedByDayRef.current = datedByDay;
    if (!datedByDay.has(selected)) {
      const sameMonth = bestReleaseDayInMonth(datedByDay, viewYear, viewMonth);
      const nextDay = sameMonth ?? nearestReleaseDay(datedByDay);
      setSelected(nextDay);
      setViewYear(Number(nextDay.slice(0, 4)));
      setViewMonth(Number(nextDay.slice(5, 7)) - 1);
    }
  }, [datedByDay, selected, viewYear, viewMonth]);

  const selectedBooks = datedByDay.get(selected) ?? [];

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr: (string | null)[] = [];
    for (let i = 0; i < lead; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(toKey(viewYear, viewMonth, d));
    return arr;
  }, [viewYear, viewMonth]);

  const monthReleaseCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let count = 0;
    for (const [k, list] of datedByDay.entries()) {
      if (k.startsWith(prefix)) count += list.length;
    }
    return count;
  }, [datedByDay, viewYear, viewMonth]);

  const goMonth = (delta: number) => {
    setMonthDir(delta >= 0 ? 1 : -1);
    const d = new Date(viewYear, viewMonth + delta, 1);
    const nextYear = d.getFullYear();
    const nextMonth = d.getMonth();
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    const match = bestReleaseDayInMonth(datedByDay, nextYear, nextMonth);
    if (match) {
      setSelected(match);
    } else {
      setSelected(toKey(nextYear, nextMonth, 1));
    }
  };

  const goToday = () => {
    const nextDay = nearestReleaseDay(datedByDay);
    const targetYear = Number(nextDay.slice(0, 4));
    const targetMonth = Number(nextDay.slice(5, 7)) - 1;
    const currentIndex = viewYear * 12 + viewMonth;
    const targetIndex = targetYear * 12 + targetMonth;
    setMonthDir(targetIndex >= currentIndex ? 1 : -1);
    setViewYear(targetYear);
    setViewMonth(targetMonth);
    setSelected(nextDay);
  };

  const tKey = todayKey();
  const selDayName = getDayNameWIB(selected);

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      {/* 1. Header */}
      <section className="max-w-3xl space-y-3 border-b border-border-subtle pb-7">
        <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
          Kalender Rilis
        </h1>
        <p className="text-sm sm:text-base text-editorial-body leading-relaxed max-w-2xl">
          Jadwal terbit manga dan light novel resmi dari Elex Media Komputindo, m&amp;c!, dan
          Phoenix Gramedia Indonesia. Tanggal yang ada titiknya berarti ada buku terbit — pilih
          tanggalnya untuk lihat daftarnya.
        </p>
      </section>

      {/* 2. Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="w-9 h-9 rounded-lg border border-border-subtle bg-surface hover:bg-surface-raised text-editorial-muted hover:text-editorial-title flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base sm:text-lg font-semibold text-editorial-title tracking-[-0.02em] min-w-[10.5rem] text-center tabular-nums">
              {MONTHS[viewMonth]} {viewYear}
            </h2>
            <button
              type="button"
              onClick={() => goMonth(1)}
              aria-label="Bulan berikutnya"
              className="w-9 h-9 rounded-lg border border-border-subtle bg-surface hover:bg-surface-raised text-editorial-muted hover:text-editorial-title flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="h-9 px-3 rounded-lg text-xs font-mono border border-border-medium bg-surface hover:bg-surface-raised text-editorial-muted hover:text-editorial-title transition-colors"
          >
            Hari ini
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs sm:w-auto sm:min-w-[300px]">
          <div className="relative">
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'ALL' | 'Manga' | 'Light Novel')}
              aria-label="Filter format"
              className="w-full h-9 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title focus:outline-none text-xs cursor-pointer appearance-none truncate"
            >
              <option value="ALL" className="bg-surface text-editorial-title">
                Semua Format
              </option>
              <option value="Manga" className="bg-surface text-editorial-title">
                Manga
              </option>
              <option value="Light Novel" className="bg-surface text-editorial-title">
                Light Novel
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={pubFilter}
              onChange={(e) => setPubFilter(e.target.value)}
              aria-label="Filter penerbit"
              className="w-full h-9 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title focus:outline-none text-xs cursor-pointer appearance-none truncate"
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
        </div>
      </div>

      {/* 3. Month grid + Selected date split on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-7 rounded-2xl border border-border-subtle bg-surface p-3 sm:p-5">
          <div className="grid grid-cols-7 mb-1.5">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="py-1.5 text-center text-[11px] font-mono text-editorial-faint"
              >
                {w}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${viewYear}-${viewMonth}`}
              layoutRoot
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: monthDir * 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: monthDir * -10 }}
              transition={{ duration: reduce ? 0.12 : 0.2, ease: EASE_OUT }}
              className="grid grid-cols-7 gap-1"
            >
              {cells.map((key, i) => {
                if (!key) return <div key={`blank-${i}`} />;
                const dayBooks = datedByDay.get(key);
                const has = Boolean(dayBooks?.length);
                const isToday = key === tKey;
                const isSel = key === selected;
                const dayNum = Number(key.slice(8, 10));

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelected(key)}
                    aria-label={`${dayNum} ${MONTHS[viewMonth]}${has ? `, ${dayBooks!.length} buku rilis` : ''}`}
                    aria-pressed={isSel}
                    className={`relative z-10 flex flex-col items-center justify-start rounded-lg py-2 sm:py-2.5 min-h-[3.25rem] sm:min-h-[3.85rem] border transition-colors duration-150 active:scale-[0.96] ${
                      isSel
                        ? 'border-transparent'
                        : has
                          ? 'bg-surface-sunken/60 border-border-subtle hover:bg-surface-raised hover:border-border-medium'
                          : 'bg-transparent border-transparent hover:bg-surface-raised/50'
                    }`}
                  >
                    {isSel && (
                      <motion.span
                        layoutId="lln-calendar-selected-day"
                        aria-hidden="true"
                        transition={
                          reduce
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
                        }
                        className="absolute inset-0 -z-10 rounded-lg bg-surface-raised border border-border-bold"
                      />
                    )}
                    <span
                      className={`text-xs sm:text-sm font-mono tabular-nums w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md ${
                        isToday
                          ? 'bg-accent text-accent-fg font-semibold'
                          : has
                            ? 'text-editorial-title font-medium'
                            : 'text-editorial-faint'
                      }`}
                    >
                      {dayNum}
                    </span>

                    <span className="flex items-center justify-center gap-1 h-2 mt-1">
                      {dayBooks?.slice(0, 3).map((b) => (
                        <span
                          key={b.id}
                          className={`w-1.5 h-1.5 rounded-full ${
                            b.category === 'Light Novel'
                              ? 'border border-editorial-body'
                              : 'bg-editorial-title'
                          }`}
                        />
                      ))}
                      {dayBooks && dayBooks.length > 3 && (
                        <span className="text-[9px] font-mono text-editorial-muted leading-none tabular-nums">
                          +{dayBooks.length - 3}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-3 border-t border-border-subtle text-[11px] font-mono text-editorial-muted tabular-nums">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-editorial-title" />
                Manga
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full border border-editorial-body" />
                Light Novel
              </span>
            </div>
            <span className="text-editorial-faint">
              {monthReleaseCount} buku rilis bulan ini
            </span>
          </div>
        </section>

        {/* Selected Date Releases */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-3">
            <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-editorial-title">
              {formatDateWIB(selected)}
              {selDayName && (
                <span className="text-editorial-muted font-normal text-sm sm:text-base">
                  {' '}· {selDayName}
                </span>
              )}
            </h3>
            <span className="text-xs font-mono text-editorial-muted shrink-0 tabular-nums">
              {selectedBooks.length} judul
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: reduce ? 0.12 : 0.18, ease: EASE_OUT }}
            >
              {selectedBooks.length === 0 ? (
                <div className="py-14 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2.5">
                  <BookOpen className="w-7 h-7 text-editorial-faint mx-auto stroke-[1.5]" />
                  <p className="text-xs text-editorial-muted max-w-xs mx-auto leading-relaxed">
                    Belum ada buku rilis di tanggal ini. Pilih tanggal bertitik di kalender untuk lihat jadwalnya.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-border-subtle bg-surface divide-y divide-border-subtle overflow-hidden">
                  {selectedBooks.map((book) => {
                    const hasDiscount = Boolean(
                      book.originalPrice && book.originalPrice > book.currentPrice,
                    );
                    return (
                      <Link key={book.id} href={`/books/${book.slug}`} className="block group">
                        <div className="flex items-center gap-3.5 p-3.5 hover:bg-surface-raised transition-colors duration-150">
                          <div className="relative w-11 sm:w-12 shrink-0 aspect-[2/3] rounded-lg overflow-hidden book-cover-frame">
                            <CoverImage
                              src={book.coverImage}
                              alt={book.title}
                              width={48}
                              height={72}
                              imgClassName="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-editorial-muted">
                              <span className="text-editorial-title font-medium">
                                {book.category === 'Light Novel' ? 'LN' : 'Manga'}
                              </span>
                              <span className="text-editorial-faint">·</span>
                              <span className="truncate">{book.publisherShortName}</span>
                              {book.volume != null && (
                                <>
                                  <span className="text-editorial-faint">·</span>
                                  <span className="shrink-0 tabular-nums">Vol. {book.volume}</span>
                                </>
                              )}
                            </div>
                            <h4 className="mt-1 text-sm font-medium text-editorial-title group-hover:underline underline-offset-4 truncate">
                              {book.title}
                            </h4>
                            <div className="mt-1 flex items-baseline gap-1.5 text-xs font-mono tabular-nums">
                              <span className="font-semibold text-editorial-title">
                                {formatRupiah(book.currentPrice)}
                              </span>
                              {hasDiscount && (
                                <span className="text-[11px] text-editorial-faint line-through">
                                  {formatRupiah(book.originalPrice!)}
                                </span>
                              )}
                            </div>
                          </div>

                          <ChevronRight className="w-4 h-4 shrink-0 text-editorial-faint group-hover:text-editorial-title group-hover:translate-x-0.5 transition-[color,transform] duration-200" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
