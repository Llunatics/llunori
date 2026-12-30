'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CoverImage } from '../books/cover-image';
import type { BindUpSeriesGroup } from '@/lib/data/bind-up';
import type { Publisher } from '@/lib/types';
import { BookCopy, Search, X, ChevronDown, ChevronRight, Layers } from 'lucide-react';

interface BindUpDirectoryViewProps {
  groups: BindUpSeriesGroup[];
  publishers: Publisher[];
}

export function BindUpDirectoryView({ groups, publishers }: BindUpDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [pubFilter, setPubFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'volumes_high' | 'latest'>('name');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return groups
      .filter((g) => {
        if (pubFilter !== 'ALL' && g.publisherId !== pubFilter) return false;
        if (q) {
          const hay = `${g.displayName} ${g.publisherName} ${g.label}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'volumes_high') return b.volumeCount - a.volumeCount;
        if (sortBy === 'latest') {
          return (b.latestReleaseDate || '').localeCompare(a.latestReleaseDate || '');
        }
        return a.displayName.localeCompare(b.displayName);
      });
  }, [groups, searchQuery, pubFilter, sortBy]);

  const totalBooks = groups.reduce((n, g) => n + g.volumeCount, 0);

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      {/* 1. Header */}
      <section className="max-w-3xl space-y-3 border-b border-border-subtle pb-7">
        <h1 className="text-3xl sm:text-5xl font-semibold text-editorial-title tracking-[-0.03em] leading-[1.1] text-balance">
          Bind-Up &amp; Omnibus Indonesia
        </h1>

        <p className="text-sm sm:text-base text-editorial-body leading-relaxed max-w-2xl">
          Beberapa volume original digabung dalam satu buku tebal. Direktori ini terdeteksi
          otomatis setiap kali ada rilisan bind-up baru dari Elex Media, m&amp;c!, atau Phoenix
          Gramedia Indonesia.
        </p>

        <dl className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-editorial-muted tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <dd className="font-semibold text-editorial-title">{groups.length}</dd>
            <dd>seri</dd>
          </div>
          <span aria-hidden="true" className="text-editorial-faint">·</span>
          <div className="flex items-baseline gap-1.5">
            <dd className="font-semibold text-editorial-title">{totalBooks}</dd>
            <dd>buku</dd>
          </div>
        </dl>
      </section>

      {/* 2. Search & Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="relative sm:col-span-6">
          <Search className="w-4 h-4 text-editorial-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul seri bind-up…"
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

        <div className="sm:col-span-6 grid grid-cols-2 gap-2 text-xs">
          <div className="relative">
            <select
              value={pubFilter}
              onChange={(e) => setPubFilter(e.target.value)}
              aria-label="Filter penerbit"
              className="w-full h-10 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title focus:outline-none text-xs cursor-pointer appearance-none truncate"
            >
              <option value="ALL" className="bg-surface text-editorial-title">
                Semua Penerbit
              </option>
              {publishers.map((p) => (
                <option key={p.id} value={p.id} className="bg-surface text-editorial-title">
                  {p.shortName || p.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'volumes_high' | 'latest')}
              aria-label="Urutkan seri bind-up"
              className="w-full h-10 pl-3 pr-8 rounded-lg bg-surface hover:bg-surface-raised border border-border-subtle focus:border-border-bold text-editorial-title focus:outline-none text-xs cursor-pointer appearance-none truncate"
            >
              <option value="name" className="bg-surface text-editorial-title">
                Judul (A–Z)
              </option>
              <option value="volumes_high" className="bg-surface text-editorial-title">
                Vol. Terbanyak
              </option>
              <option value="latest" className="bg-surface text-editorial-title">
                Rilis Terbaru
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-editorial-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. Directory list */}
      {filtered.length === 0 ? (
        <div className="py-20 px-4 text-center rounded-2xl bg-surface border border-border-subtle space-y-2.5">
          <BookCopy className="w-8 h-8 text-editorial-faint mx-auto stroke-[1.5]" />
          <h3 className="text-sm font-medium text-editorial-title">
            Tidak ada edisi bind-up yang sesuai
          </h3>
          <p className="text-xs text-editorial-muted">
            Coba ubah kata kunci atau bersihkan filter pencarian.
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-editorial-muted tabular-nums">
            <span>Semua seri</span>
            <span>{filtered.length} hasil</span>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-surface divide-y divide-border-subtle overflow-hidden">
            {filtered.map((group) => {
              const href = group.seriesSlug ? `/series/${group.seriesSlug}` : undefined;
              const row = (
                <div className="group flex items-center gap-4 sm:gap-5 p-4 sm:p-5 hover:bg-surface-raised transition-colors">
                  <div className="relative shrink-0 w-12 sm:w-14 aspect-[2/3] rounded-lg overflow-hidden book-cover-frame">
                    <CoverImage
                      src={group.coverImage}
                      alt={group.displayName}
                      width={56}
                      height={84}
                      imgClassName="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-editorial-muted">
                      <span className="px-1.5 py-0.5 rounded-md border border-border-medium bg-surface-sunken text-editorial-title text-[10px]">
                        {group.label}
                      </span>
                      <span className="truncate">{group.publisherShortName}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm sm:text-base font-medium text-editorial-title group-hover:underline underline-offset-4 truncate">
                      {group.displayName}
                    </h3>
                    <p className="mt-1 text-xs font-mono text-editorial-muted tabular-nums">
                      {group.volumeCount} volume dalam edisi bind-up
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 shrink-0 text-editorial-faint group-hover:text-editorial-title transition-colors" />
                </div>
              );

              return href ? (
                <Link key={group.key} href={href} className="block">
                  {row}
                </Link>
              ) : (
                <div key={group.key}>{row}</div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. How it works */}
      <section className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 space-y-2.5">
        <div className="flex items-center gap-2 text-editorial-title">
          <Layers className="w-4 h-4 text-editorial-muted shrink-0" />
          <h2 className="text-sm font-semibold">Cara kerja deteksi otomatis</h2>
        </div>
        <p className="text-xs text-editorial-body leading-relaxed max-w-3xl">
          Setiap buku yang masuk katalog dipindai polanya —{' '}
          <span className="font-mono text-editorial-title">bind up</span>,{' '}
          <span className="font-mono text-editorial-title">omnibus</span>,{' '}
          <span className="font-mono text-editorial-title">complete edition</span>,{' '}
          <span className="font-mono text-editorial-title">ultimate</span>,{' '}
          <span className="font-mono text-editorial-title">2-in-1 / 3-in-1</span>,{' '}
          <span className="font-mono text-editorial-title">trilogi</span>, dan{' '}
          <span className="font-mono text-editorial-title">edisi koleksi</span>. Edisi bundel
          biasa (complete set / box set) dan cetak ulang premium sengaja tidak dihitung sebagai
          bind-up.
        </p>
      </section>
    </div>
  );
}
