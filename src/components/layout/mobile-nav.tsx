'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { BookOpen, Calendar, Layers, Radar } from 'lucide-react';

const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.72,
};

export function MobileNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();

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
      aria-label="Navigasi bawah"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-background/85 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom,0px)]"
    >
      <motion.div layoutRoot className="grid grid-cols-4 h-14 max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 select-none transition-colors duration-200 active:scale-[0.94] ${
                tab.active
                  ? 'text-editorial-title'
                  : 'text-editorial-muted hover:text-editorial-title'
              }`}
            >
              {tab.active && (
                <motion.span
                  layoutId="lln-mobile-nav-indicator"
                  aria-hidden="true"
                  transition={reduce ? { duration: 0.01 } : TAB_SPRING}
                  className="absolute top-0 inset-x-5 h-[2px] bg-accent rounded-full"
                />
              )}
              <motion.span
                animate={{ y: tab.active && !reduce ? -1 : 0 }}
                transition={TAB_SPRING}
                className="inline-flex"
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={tab.active ? 2 : 1.75} />
              </motion.span>
              <span
                className={`text-[10px] leading-none transition-opacity duration-200 ${
                  tab.active ? 'font-semibold opacity-100' : 'font-normal opacity-80'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </motion.div>
    </nav>
  );
}
