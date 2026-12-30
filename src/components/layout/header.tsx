'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import { ProfileMenu } from '@/components/layout/profile-menu';
import { LlunoriLogo, LlunoriMark } from '@/components/brand/llunori-logo';

export { LlunoriMark };

const SearchDialog = dynamic(
  () => import('@/components/search/search-dialog').then((m) => m.SearchDialog),
  { ssr: false },
);

const NAV_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.72,
};

export function Header() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const scrolledRef = useRef(false);

  const openSearch = () => {
    setSearchMounted(true);
    setIsSearchOpen(true);
  };

  // Smooth scroll detection with hysteresis (enter >20px, exit <8px) & rAF throttle
  useEffect(() => {
    let rafId = 0;

    const evaluate = () => {
      rafId = 0;
      const y = window.scrollY;
      const next = scrolledRef.current ? y > 8 : y > 20;
      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setIsScrolled(next);
      }
    };

    evaluate();

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluate);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + K or /
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchMounted(true);
        setIsSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        setSearchMounted(true);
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
      {/* Fixed h-16 outer slot ensures zero document layout shift when inner bar compacts on scroll */}
      <header className="sticky top-0 z-40 w-full h-16 pointer-events-none">
        <div
          data-testid="header-bar"
          data-scrolled={isScrolled ? 'true' : 'false'}
          className={`lln-header-bar pointer-events-auto w-full border-b ${
            isScrolled ? 'h-[52px] backdrop-blur-md' : 'h-16'
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-full flex items-center justify-between gap-4">
            {/* Left: Brand + Desktop Navigation */}
            <div className="flex items-center gap-8 min-w-0">
              <Link
                href="/"
                className={`group shrink-0 origin-left transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                  isScrolled ? 'scale-[0.94]' : 'scale-100'
                }`}
                aria-label="Beranda Llunori"
              >
                <LlunoriLogo
                  markClassName="w-[22px] h-[22px]"
                  wordmarkClassName="text-[17px]"
                />
              </Link>

              <motion.nav
                layoutRoot
                aria-label="Navigasi utama"
                className="hidden md:flex items-center gap-1"
              >
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={link.active ? 'page' : undefined}
                    className={`relative px-3 py-1.5 rounded-lg text-[13px] transition-colors duration-200 active:scale-[0.97] ${
                      link.active
                        ? 'text-editorial-title font-medium'
                        : 'text-editorial-muted hover:text-editorial-title'
                    }`}
                  >
                    {link.active && (
                      <motion.span
                        layoutId="lln-desktop-nav-active"
                        aria-hidden="true"
                        transition={reduce ? { duration: 0.01 } : NAV_SPRING}
                        className="absolute inset-0 -z-10 rounded-lg bg-surface-raised border border-border-subtle"
                      />
                    )}
                    <span className="relative z-10">{link.label}</span>
                  </Link>
                ))}
              </motion.nav>
            </div>

            {/* Right: Search Trigger + Profile Menu */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openSearch}
                className={`px-3 sm:px-3.5 rounded-lg border border-border-medium bg-surface/90 hover:bg-surface-raised hover:border-border-bold flex items-center gap-2.5 text-xs text-editorial-muted hover:text-editorial-title transition-[height,background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] ${
                  isScrolled ? 'h-8' : 'h-9'
                }`}
                aria-label="Cari judul, seri, pengarang, atau ISBN"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline text-xs font-normal">
                  Cari judul, seri, ISBN…
                </span>
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-editorial-faint border border-border-subtle rounded bg-background leading-none">
                  ⌘K
                </kbd>
              </button>

              <ProfileMenu compact={isScrolled} />
            </div>
          </div>
        </div>
      </header>

      {searchMounted && (
        <SearchDialog isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      )}
    </>
  );
}
