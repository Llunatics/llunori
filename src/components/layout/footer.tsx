import React from 'react';
import Link from 'next/link';
import { LlunoriLogo } from '@/components/brand/llunori-logo';

const PUBLISHERS = [
  { href: '/?publisher=pub_elex', label: 'Elex Media' },
  { href: '/?publisher=pub_mnc', label: 'm&c!' },
  { href: '/?publisher=pub_pgi', label: 'Phoenix Gramedia' },
];

const NAV = [
  { href: '/calendar', label: 'Kalender' },
  { href: '/series', label: 'Seri' },
  { href: '/radar', label: 'Radar' },
  { href: '/library', label: 'Koleksi' },
];

export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-background text-editorial-muted mt-auto">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          {/* Brand */}
          <div className="space-y-2">
            <Link href="/" className="group inline-flex" aria-label="Llunori Beranda">
              <LlunoriLogo markClassName="w-[20px] h-[20px]" wordmarkClassName="text-base" />
            </Link>
            <p className="text-xs text-editorial-muted leading-relaxed max-w-xs">
              Penanda tenang untuk tiap rilis baru manga &amp; light novel resmi Indonesia.
            </p>
          </div>

          {/* Navigation groups */}
          <div className="grid grid-cols-2 gap-8 sm:gap-14">
            <nav aria-label="Penerbit" className="space-y-2.5">
              <h2 className="text-[11px] font-mono text-editorial-faint">
                Penerbit
              </h2>
              <ul className="space-y-2">
                {PUBLISHERS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-xs text-editorial-muted hover:text-editorial-title transition-colors whitespace-nowrap"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Navigasi" className="space-y-2.5">
              <h2 className="text-[11px] font-mono text-editorial-faint">
                Navigasi
              </h2>
              <ul className="space-y-2">
                {NAV.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-xs text-editorial-muted hover:text-editorial-title transition-colors whitespace-nowrap"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-5 border-t border-border-subtle flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-[11px] font-mono text-editorial-faint">
          <span>Data sinkronisasi Gramedia Indonesia &amp; KKI</span>
          <span>© {new Date().getFullYear()} Llunori</span>
        </div>
      </div>
    </footer>
  );
}
