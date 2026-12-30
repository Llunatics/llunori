'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Calendar, Layers, Radar } from 'lucide-react';

export function MobileNav() {
  const pathname = usePathname();

  const tabs = [
    { href: '/', label: 'Katalog', icon: BookOpen, active: pathname === '/' },
    { href: '/calendar', label: 'Kalender', icon: Calendar, active: pathname.startsWith('/calendar') },
    {
      href: '/series',
      label: 'Seri',
      icon: Layers,
      active: pathname.startsWith('/series') || pathname.startsWith('/bind-up'),
    },
    { href: '/radar', label: 'Radar', icon: Radar, active: pathname.startsWith('/radar') },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-background/95 border-t border-border-subtle pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="grid grid-cols-4 h-14 max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 select-none transition-colors duration-150 ${
                tab.active
                  ? 'text-editorial-title'
                  : 'text-editorial-muted hover:text-editorial-title'
              }`}
            >
              {tab.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-5 h-[1.5px] bg-accent rounded-full"
                />
              )}
              <Icon className="w-[18px] h-[18px]" strokeWidth={tab.active ? 2 : 1.75} />
              <span className={`text-[10px] leading-none ${tab.active ? 'font-semibold' : 'font-normal'}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
