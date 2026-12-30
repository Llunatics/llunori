'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Check, Layers, ArrowUpDown } from 'lucide-react';
import { SegmentedTabs } from '@/components/motion/segmented-tabs';
import { EASE_OUT } from '@/lib/ease';
import {
  RadarCard,
  type AnnouncementView,
  cleanExpectedDate,
  getStatusBadgeStyle,
} from './announcement-card';

const PUBLISHER_OPTIONS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'PGI', label: 'PGI' },
  { value: 'm&c!', label: 'm&c!' },
  { value: 'Elex Media', label: 'Elex Media' },
];

function matchPublisher(v: AnnouncementView, pub: string) {
  if (pub === 'ALL') return true;
  if (pub === 'PGI')
    return v.announcement.publisherShortName === 'PGI' || v.announcement.publisherId === 'pub_pgi';
  if (pub === 'm&c!')
    return v.announcement.publisherShortName === 'm&c!' || v.announcement.publisherId === 'pub_mnc';
  if (pub === 'Elex Media')
    return (
      v.announcement.publisherShortName === 'Elex Media' ||
      v.announcement.publisherId === 'pub_elex'
    );
  return v.announcement.publisherShortName === pub || v.announcement.publisherId === pub;
}

type SortKey = 'title' | 'publisher' | 'stateLabel' | 'expectedDate' | 'sourcesCount';

interface PopupCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function RadarList({
  active,
  stale,
  graduated,
}: {
  active: AnnouncementView[];
  stale: AnnouncementView[];
  graduated: AnnouncementView[];
}) {
  const [selectedPublisher, setSelectedPublisher] = useState<string>('ALL');
  const [isPubPopupOpen, setIsPubPopupOpen] = useState(false);
  const [popupCoords, setPopupCoords] = useState<PopupCoords | null>(null);
  const [showStale, setShowStale] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('expectedDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  const selectedPublisherLabel =
    PUBLISHER_OPTIONS.find((opt) => opt.value === selectedPublisher)?.label || 'Semua';

  const computePopupCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const margin = 12;
    const estimatedHeight = 188;
    const width = Math.min(Math.max(rect.width, 196), window.innerWidth - margin * 2);
    // Align right edge with trigger right edge, then clamp strictly inside viewport
    const desiredLeft = rect.right - width;
    const left = Math.max(margin, Math.min(desiredLeft, window.innerWidth - width - margin));
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const top = openUpward
      ? Math.max(margin, rect.top - estimatedHeight - 8)
      : rect.bottom + 8;
    setPopupCoords({ top, left, width, openUpward });
  }, []);

  useEffect(() => {
    if (!isPubPopupOpen) return;
    computePopupCoords();
    const onViewportChange = () => computePopupCoords();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPubPopupOpen(false);
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [isPubPopupOpen, computePopupCoords]);

  const filterItems = (list: AnnouncementView[]) =>
    list.filter((v) => matchPublisher(v, selectedPublisher));

  const visible = filterItems(active);
  const visibleGraduated = filterItems(graduated);
  const visibleStale = filterItems(stale);

  // Real KPIs derived directly from live data
  const officiallyConfirmedCount = useMemo(
    () => active.filter((a) => a.announcement.state === 'OFFICIALLY_CONFIRMED').length,
    [active],
  );
  const datedIsbnCount = useMemo(
    () => active.filter((a) => a.announcement.state === 'DATED_ISBN').length,
    [active],
  );

  const tableRows = useMemo(() => {
    const base = [...visible, ...visibleGraduated].map((v) => {
      const badge = getStatusBadgeStyle(v.announcement.state);
      return {
        id: v.announcement.id,
        title: v.announcement.title,
        publisher: v.announcement.publisherShortName || 'Penerbit',
        category: v.announcement.category,
        state: v.announcement.state,
        stateLabel: badge.label,
        badgeClassName: badge.className,
        expectedDate: cleanExpectedDate(v.announcement.expectedReleaseWindow),
        sourcesCount: v.announcement.sources?.length || 1,
        primarySourceUrl: v.announcement.sources?.[0]?.url,
      };
    });

    return base.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'sourcesCount') {
        return (a.sourcesCount - b.sourcesCount) * mul;
      }
      return String(a[sortKey]).localeCompare(String(b[sortKey])) * mul;
    });
  }, [visible, visibleGraduated, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="flex flex-col space-y-8 sm:space-y-10 mt-6">
      {/* 1. Real KPI Ledger (open hairline strip, no flat card boxes) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 py-4 border-y border-border-subtle font-mono tabular-nums">
        <div>
          <span className="text-[11px] text-editorial-muted block">Sinyal aktif</span>
          <span className="text-2xl font-semibold text-editorial-title mt-1 block">
            {active.length}
          </span>
        </div>
        <div>
          <span className="text-[11px] text-editorial-muted block">Resmi penerbit</span>
          <span className="text-2xl font-semibold text-editorial-title mt-1 block">
            {officiallyConfirmedCount}
          </span>
        </div>
        <div>
          <span className="text-[11px] text-editorial-muted block">Terdaftar ISBN</span>
          <span className="text-2xl font-semibold text-editorial-title mt-1 block">
            {datedIsbnCount}
          </span>
        </div>
        <div>
          <span className="text-[11px] text-editorial-muted block">Sudah terbit</span>
          <span className="text-2xl font-semibold text-editorial-title mt-1 block">
            {graduated.length}
          </span>
        </div>
      </div>

      {/* 2. Symmetric Filter & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <p className="text-xs font-mono text-editorial-muted tabular-nums">
          Menampilkan <strong className="text-editorial-title font-semibold">{visible.length}</strong>{' '}
          pengumuman aktif
        </p>

        <div className="grid grid-cols-2 gap-2.5 w-full sm:flex sm:w-auto sm:items-center sm:gap-2.5">
          <SegmentedTabs
            ariaLabel="Mode tampilan radar"
            variant="surface"
            layout="grid"
            value={showTable ? 'table' : 'cards'}
            onChange={(mode) => setShowTable(mode === 'table')}
            className="h-9 p-0.5 w-full sm:w-[152px]"
            buttonClassName="h-full px-3 py-0 font-mono text-xs"
            options={[
              { value: 'cards', label: 'Kartu' },
              { value: 'table', label: 'Tabel' },
            ]}
          />

          {/* Publisher filter dropdown trigger */}
          <button
            ref={triggerRef}
            type="button"
            data-testid="radar-publisher-filter-trigger"
            aria-haspopup="listbox"
            aria-expanded={isPubPopupOpen}
            onClick={() => {
              if (!isPubPopupOpen) computePopupCoords();
              setIsPubPopupOpen((v) => !v);
            }}
            className="h-9 w-full sm:w-auto sm:min-w-[164px] inline-flex items-center justify-between gap-2 rounded-lg bg-surface hover:bg-surface-raised border border-border-medium px-3 text-xs font-medium text-editorial-title transition-[background-color,transform] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <span className="text-editorial-muted font-normal">Penerbit:</span>
              <span className="truncate">{selectedPublisherLabel}</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-editorial-muted shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isPubPopupOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Viewport-clamped portal popup — never clipped by ancestors or narrow viewports */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {isPubPopupOpen && popupCoords && (
                  <>
                    <div
                      key="radar-pub-backdrop"
                      className="fixed inset-0 z-50"
                      onClick={() => setIsPubPopupOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      key="radar-pub-popup"
                      role="listbox"
                      data-testid="radar-publisher-popup"
                      style={{
                        position: 'fixed',
                        top: popupCoords.top,
                        left: popupCoords.left,
                        width: popupCoords.width,
                      }}
                      initial={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.96, y: popupCoords.openUpward ? 6 : -6 }
                      }
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.97, y: popupCoords.openUpward ? 4 : -4 }
                      }
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      className="z-[60] rounded-xl lln-popover p-1.5 space-y-0.5"
                    >
                      {PUBLISHER_OPTIONS.map((opt) => {
                        const activeOpt = selectedPublisher === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={activeOpt}
                            data-testid={`radar-publisher-option-${opt.value}`}
                            onClick={() => {
                              setSelectedPublisher(opt.value);
                              setIsPubPopupOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                              activeOpt
                                ? 'bg-surface-raised text-editorial-title font-medium'
                                : 'text-editorial-body hover:bg-surface-raised/60 hover:text-editorial-title'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {activeOpt && (
                              <Check className="w-3.5 h-3.5 text-editorial-title shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>,
              document.body,
            )}
        </div>
      </div>

      {/* 3. Main Content: Card Grid or Compact Sortable Table */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={showTable ? 'radar-table' : 'radar-cards'}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduce ? 0.12 : 0.2, ease: EASE_OUT }}
        >
          {showTable ? (
            tableRows.length === 0 ? (
              <div className="py-16 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2.5">
                <Layers className="w-7 h-7 text-editorial-faint mx-auto stroke-[1.5]" />
                <h3 className="text-sm font-medium text-editorial-title">Tidak ada entri</h3>
                <p className="text-xs text-editorial-muted">
                  Tidak ada pengumuman lisensi untuk penerbit yang dipilih.
                </p>
              </div>
            ) : (
              <div className="w-full overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
                <table className="w-full text-left border-collapse text-xs">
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
                          onClick={() => toggleSort('stateLabel')}
                          className="inline-flex items-center gap-1 hover:text-editorial-title"
                        >
                          <span>Status</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-4 font-medium whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('expectedDate')}
                          className="inline-flex items-center gap-1 hover:text-editorial-title"
                        >
                          <span>Estimasi</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-4 font-medium text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('sourcesCount')}
                          className="inline-flex items-center gap-1 hover:text-editorial-title ml-auto"
                        >
                          <span>Sumber</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {tableRows.map((row) => (
                      <tr key={row.id} className="hover:bg-surface-raised/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-medium text-editorial-title block">{row.title}</span>
                          <span className="text-[11px] text-editorial-muted">{row.category}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-editorial-muted whitespace-nowrap">
                          {row.publisher}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${row.badgeClassName}`}
                          >
                            {row.stateLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-editorial-muted whitespace-nowrap tabular-nums">
                          {row.expectedDate}
                        </td>
                        <td className="py-3 px-4 text-right font-mono whitespace-nowrap tabular-nums">
                          {row.primarySourceUrl ? (
                            <a
                              href={row.primarySourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-editorial-title hover:underline underline-offset-4"
                            >
                              {row.sourcesCount} sumber ↗
                            </a>
                          ) : (
                            <span className="text-editorial-muted">{row.sourcesCount} sumber</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : visible.length > 0 ? (
            <div
              data-testid="radar-card-grid"
              className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5"
            >
              {visible.map((v) => (
                <RadarCard key={v.announcement.id} item={v.announcement} view={v} />
              ))}
            </div>
          ) : (
            <div className="py-16 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-3">
              <Layers className="w-7 h-7 text-editorial-faint mx-auto stroke-[1.5]" />
              <h3 className="text-sm font-medium text-editorial-title">Tidak ada pengumuman</h3>
              <p className="text-xs text-editorial-muted">
                Belum ada pengumuman yang sesuai dengan filter penerbit saat ini.
              </p>
              <button
                type="button"
                onClick={() => setSelectedPublisher('ALL')}
                className="mt-1 px-4 py-2 rounded-lg border border-border-medium bg-surface-raised text-xs font-medium text-editorial-title hover:border-border-bold transition-colors"
              >
                Reset Filter
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 4. Graduated Section */}
      {visibleGraduated.length > 0 && !showTable && (
        <section className="space-y-4 pt-2">
          <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-editorial-title border-b border-border-subtle pb-3">
            Sudah Terbit
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {visibleGraduated.map((v) => (
              <RadarCard key={v.announcement.id} item={v.announcement} view={v} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Stale Section */}
      {stale.length > 0 && (
        <section className="rounded-2xl border border-border-subtle bg-surface overflow-hidden">
          <button
            type="button"
            onClick={() => setShowStale((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-surface-raised"
            aria-expanded={showStale}
          >
            <span className="text-xs font-mono text-editorial-muted">
              Arsip pengumuman lama (&gt;18 bulan)
            </span>
            <span className="font-mono text-xs text-editorial-title tabular-nums">
              {showStale ? 'Ringkas ↑' : `Lihat (${stale.length}) ↓`}
            </span>
          </button>
          <div className="lln-collapse" data-open={showStale ? 'true' : 'false'}>
            <div className="lln-collapse-inner">
              <div className="p-4 sm:p-5 border-t border-border-subtle grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                {visibleStale.map((v) => (
                  <RadarCard key={v.announcement.id} item={v.announcement} view={v} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
