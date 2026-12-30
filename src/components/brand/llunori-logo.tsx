import React from 'react';

/**
 * Llunori brand emblem — luna (crescent moon) + shiori (paper bookmark).
 * Single even-odd compound path so negative-space crescent and top shiori eyelet
 * stay true transparent cutouts across dark, light, and blurred surfaces.
 */
export const LLUNORI_MARK_PATH =
  'M7.85 1.75h8.3A2.6 2.6 0 0 1 18.75 4.35v17.1a.75.75 0 0 1-1.22.58L12 17.65l-5.53 4.38a.75.75 0 0 1-1.22-.58V4.35A2.6 2.6 0 0 1 7.85 1.75Z M12 3.63a.82.82 0 1 0 0 1.64.82.82 0 0 0 0-1.64Z M11.818 7.501a3.95 3.95 0 1 0 3.684 5.185 3.18 3.18 0 0 1 -3.684 -5.185Z';

export function LlunoriMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path fillRule="evenodd" clipRule="evenodd" d={LLUNORI_MARK_PATH} />
    </svg>
  );
}

export function LlunoriLogo({
  markClassName = 'w-[20px] h-[20px]',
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
        className={`${wordmarkClassName} font-semibold tracking-[-0.03em] text-editorial-title leading-none transition-opacity duration-200 group-hover:opacity-90`}
      >
        llunori
      </span>
    </span>
  );
}
