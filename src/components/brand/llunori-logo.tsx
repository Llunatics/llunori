import React from 'react';

/**
 * Llunori brand emblem — "Lipat Bunko" (bunkobon 1 : 1.35 shiori bookmark
 * with a folded top-right page corner cradling a full moon / luna).
 */
export const LLUNORI_MARK_PATH =
  'M 15 9 H 30 A 19 19 0 0 0 49 28 V 55 L 32 44.5 L 15 55 Z';

export const LLUNORI_MARK_MOON = { cx: 43, cy: 15, r: 6 } as const;

export function LlunoriMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path fill="currentColor" d={LLUNORI_MARK_PATH} />
      <circle
        fill="currentColor"
        cx={LLUNORI_MARK_MOON.cx}
        cy={LLUNORI_MARK_MOON.cy}
        r={LLUNORI_MARK_MOON.r}
      />
    </svg>
  );
}

export function LlunoriLogo({
  markClassName = 'w-[22px] h-[22px]',
  wordmarkClassName = 'text-[17px]',
  className = '',
}: {
  markClassName?: string;
  wordmarkClassName?: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <LlunoriMark
        className={`${markClassName} text-editorial-title transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-[1px] group-hover:scale-[1.04]`}
      />
      <span
        className={`${wordmarkClassName} font-semibold tracking-[-0.025em] text-editorial-title leading-none transition-opacity duration-200 group-hover:opacity-90`}
      >
        llunori
      </span>
    </span>
  );
}
