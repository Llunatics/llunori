'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { ProfileMenu } from '@/components/layout/profile-menu';

const SearchDialog = dynamic(
  () => import('@/components/search/search-dialog').then((m) => m.SearchDialog),
  { ssr: false },
);

export function LlunoriMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.5 3.5h11A1.5 1.5 0 0 1 19 5v15.4a.6.6 0 0 1-.97.47L12 16.2l-6.03 4.67A.6.6 0 0 1 5 20.4V5a1.5 1.5 0 0 1 1.5-1.5Z"
        fill="currentColor"
      />
      <path
        d="M13.2 7.2a3.3 3.3 0 1 0 2.3 5.65A2.7 2.7 0 1 1 13.2 7.2Z"
        fill="rgb(var(--bg-rgb))"
      />
    </svg>
  );
}

export function Header() {
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Keyboard shortcut: Cmd/Ctrl + K or /
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navLinks = [
    { href: '/', label: 'Katalog', active: pathname === '/' },
    { href: '/calendar', label: 'Kalender', active: pathname.startsWith('/calendar') },
    {
      href: '/series',
      label: 'Seri',
      active: pathname.startsWith('/series') || pathname.startsWith('/bind-up'),
    },
    { href: '/radar', label: 'Radar', active: pathname.startsWith('/radar') },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-background/95 border-b border-border-subtle">
        <div
          data-testid="header-bar"
          className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-4"
        >
          {/* Left: Brand + Desktop Navigation */}
          <div className="flex items-center gap-8 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 group shrink-0"
              aria-label="Llunori Beranda"
            >
              <LlunoriMark className="w-[18px] h-[18px] text-editorial-title transition-transform duration-150 group-hover:scale-105" />
              <span className="text-[17px] font-semibold tracking-[-0.025em] text-editorial-title leading-none">
                llunori
              </span>
            </Link>

            <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={link.active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-lg text-[13px] transition-colors duration-150 ${
                    link.active
                      ? 'text-editorial-title bg-surface-raised font-medium'
                      : 'text-editorial-muted hover:text-editorial-title hover:bg-surface'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Search Trigger + Profile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="h-9 px-3 sm:px-3.5 rounded-lg border border-border-medium bg-surface hover:bg-surface-raised hover:border-border-bold flex items-center gap-2.5 text-xs text-editorial-muted hover:text-editorial-title transition-colors duration-150"
              aria-label="Cari judul, ISBN, pengarang, seri"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline text-xs font-normal">
                Cari judul, seri, ISBN…
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-editorial-faint border border-border-subtle rounded bg-background leading-none">
                ⌘K
              </kbd>
            </button>

            <ProfileMenu />
          </div>
        </div>
      </header>

      {isSearchOpen && (
        <SearchDialog isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      )}
    </>
  );
}
