'use client';

import React, { useId, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  ariaLabel?: string;
  title?: string;
  tone?: 'default' | 'danger';
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  /** 'accent' uses monochrome high-contrast accent pill; 'surface' uses subtle surface-raised pill */
  variant?: 'accent' | 'surface';
  /** 'grid' fills equal columns; 'inline' wraps tightly to content */
  layout?: 'grid' | 'inline';
  className?: string;
  buttonClassName?: string;
  indicatorClassName?: string;
  /** Optional explicit layoutId prefix if needed */
  layoutId?: string;
}

const SLIDE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.72,
};

/**
 * Lightweight, accessible segmented control / tab selector with a smooth
 * spring-gliding active indicator (zero overshoot, keyboard arrow navigation,
 * respects prefers-reduced-motion).
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  variant = 'accent',
  layout = 'grid',
  className = '',
  buttonClassName = '',
  indicatorClassName = '',
  layoutId: customLayoutId,
}: SegmentedTabsProps<T>) {
  const autoId = useId();
  const layoutId = customLayoutId ?? `lln-seg-${autoId}`;
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = options.findIndex((o) => o.value === value);
    if (idx < 0) return;

    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % options.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + options.length) % options.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = options.length - 1;

    if (nextIdx >= 0) {
      e.preventDefault();
      onChange(options[nextIdx].value);
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  const containerLayout =
    layout === 'grid'
      ? 'grid auto-cols-fr grid-flow-col'
      : 'inline-flex flex-wrap items-center';

  return (
    <motion.div
      ref={listRef}
      layoutRoot
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`relative p-1 rounded-lg bg-surface border border-border-subtle ${containerLayout} ${className}`}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        const isDanger = option.tone === 'danger';

        const activeIndicatorStyle = isDanger
          ? 'bg-danger/15 border border-danger/30'
          : variant === 'accent'
            ? 'bg-accent'
            : 'bg-surface-raised border border-border-subtle';

        const activeTextStyle = isDanger
          ? 'text-danger font-medium'
          : variant === 'accent'
            ? 'text-accent-fg font-medium'
            : 'text-editorial-title font-medium';

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={option.ariaLabel}
            title={option.title}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs transition-colors duration-200 active:scale-[0.98] min-w-0 ${
              isActive ? activeTextStyle : 'text-editorial-muted hover:text-editorial-title'
            } ${buttonClassName}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                transition={reduce ? { duration: 0.01 } : SLIDE_SPRING}
                className={`absolute inset-0 -z-10 rounded-md ${activeIndicatorStyle} ${indicatorClassName}`}
              />
            )}
            {option.icon && <span className="shrink-0 inline-flex items-center">{option.icon}</span>}
            {option.label && <span className="truncate">{option.label}</span>}
          </button>
        );
      })}
    </motion.div>
  );
}
