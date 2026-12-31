'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';

interface CoverImageProps {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  compact?: boolean;
  imgClassName?: string;
  fallbackIconClassName?: string;
}

function sanitizeSrc(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return undefined;
}

function extractInitials(title: string): string {
  const words = (title || '')
    .replace(/^[^a-zA-Z0-9]+/, '')
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9]+/, ''))
    .filter(Boolean);
  if (words.length === 0) return 'LL';
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/**
 * Reliable cover image component:
 * - Never kills below-the-fold `loading="lazy"` images with a premature mount
 *   timer or an eager `complete && naturalWidth === 0` failure check.
 * - Keeps the <img> visible (`opacity-100`) so hydration races never trap a
 *   loaded cover invisible behind an infinite skeleton.
 * - Supports a secondary `fallbackSrc` (e.g. series/MangaUpdates cover) before
 *   rendering a clean typographic initials fallback.
 */
export function CoverImage({
  src,
  fallbackSrc,
  alt,
  width,
  height,
  sizes,
  priority = false,
  compact,
  imgClassName = 'w-full h-full object-cover',
}: CoverImageProps) {
  const primarySrc = sanitizeSrc(src);
  const secondarySrc = sanitizeSrc(fallbackSrc);
  const isCompact = compact ?? width <= 64;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [stage, setStage] = useState<'primary' | 'secondary' | 'failed'>(() =>
    primarySrc ? 'primary' : secondarySrc ? 'secondary' : 'failed',
  );
  const [loaded, setLoaded] = useState(false);

  const activeSrc =
    stage === 'primary' ? primarySrc : stage === 'secondary' ? secondarySrc : undefined;

  // Reset state whenever src or fallbackSrc changes
  useEffect(() => {
    setLoaded(false);
    setStage(primarySrc ? 'primary' : secondarySrc ? 'secondary' : 'failed');
  }, [primarySrc, secondarySrc]);

  // Synchronously detect already-cached images without falsely failing un-fetched lazy images
  const handleImgRef = useCallback((el: HTMLImageElement | null) => {
    imgRef.current = el;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  const handleError = () => {
    if (stage === 'primary' && secondarySrc && secondarySrc !== primarySrc) {
      setLoaded(false);
      setStage('secondary');
    } else {
      setStage('failed');
    }
  };

  if (!activeSrc || stage === 'failed') {
    const initials = extractInitials(alt);
    if (isCompact) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-surface border border-border-subtle select-none">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-editorial-muted">
            {initials}
          </span>
        </div>
      );
    }
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-surface border border-border-subtle select-none">
        <span className="block h-px w-6 bg-border-bold mb-2.5" aria-hidden="true" />
        <span className="font-mono text-lg font-semibold tracking-wider text-editorial-title leading-none">
          {initials}
        </span>
        <span className="text-[10px] text-editorial-muted line-clamp-3 leading-snug mt-2 px-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-surface-sunken">
      {!loaded && <div aria-hidden="true" className="absolute inset-0 cover-skeleton-flat" />}
      <Image
        ref={handleImgRef}
        src={activeSrc}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        data-loaded={loaded ? 'true' : 'false'}
        className={`${imgClassName} relative z-[1] opacity-100 brightness-100`}
      />
    </div>
  );
}
