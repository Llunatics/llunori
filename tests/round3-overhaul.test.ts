import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Llunori design system & rebrand guards (supersedes Nuvellite Round 3).
 *
 * Pins the Llunori house UI principles: near-black canvas (#09090B),
 * monochrome white-grey accent (no lime, no azure/multi-accent picker),
 * red strictly semantic, Plus Jakarta Sans + JetBrains Mono typography,
 * clean 1px low-contrast borders, zero glass/glow slop, and seamless
 * migration from legacy Nuvellite localStorage keys.
 */

const root = join(__dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('Llunori — near-black monochrome token system', () => {
  const globals = read('src/app/globals.css');
  const useTheme = read('src/hooks/use-theme.ts');

  it('uses near-black canvas and monochrome white-grey accent', () => {
    expect(globals).toContain('--bg-rgb: 9 9 11;');
    expect(globals).toContain('--accent-rgb: 244 244 245;');
    expect(globals).toContain('--semantic-red-rgb: 239 68 68;');
    expect(globals).not.toContain('--accent-rgb: 14 165 233;');
  });

  it('includes optional quiet light mode token palette', () => {
    expect(globals).toContain('.light {');
    expect(globals).toContain('--bg-rgb: 250 250 250;');
    expect(globals).toContain('--accent-rgb: 24 24 27;');
  });

  it('removes legacy multi-accent picker and preserves legacy theme key migration', () => {
    expect(useTheme).toContain('useSyncExternalStore');
    expect(useTheme).toContain("'llunori_theme'");
    expect(useTheme).toContain("'nuvellite_theme'");
    expect(useTheme).not.toContain("'lime'");
    expect(useTheme).not.toContain("'azure'");
  });
});

describe('Llunori — clean sans + monospace typography', () => {
  it('layout loads Plus Jakarta Sans and JetBrains Mono', () => {
    const layout = read('src/app/layout.tsx');
    expect(layout).toContain('Plus_Jakarta_Sans');
    expect(layout).toContain('JetBrains_Mono');
    expect(layout).toContain("'--font-sans'");
    expect(layout).toContain("'--font-mono'");
  });

  it('tailwind maps sans and mono stacks without serif editorial override', () => {
    const tw = read('tailwind.config.ts');
    expect(tw).toContain('Plus Jakarta Sans');
    expect(tw).toContain('JetBrains Mono');
  });
});

describe('Llunori — profile menu, 4-tab mobile nav, and brand identity', () => {
  it('local profile store migrates seamlessly from legacy key', () => {
    expect(existsSync(join(root, 'src/hooks/use-profile.ts'))).toBe(true);
    const profileStore = read('src/hooks/use-profile.ts');
    expect(profileStore).toContain('llunori_profile_v1');
    expect(profileStore).toContain('nuvellite_profile_v1');
  });

  it('header renders Llunori mark and ProfileMenu', () => {
    const header = read('src/components/layout/header.tsx');
    expect(header).toContain('LlunoriMark');
    expect(header).toContain('<ProfileMenu');
  });

  it('mobile nav has exactly 4 tabs and no Koleksi tab', () => {
    const nav = read('src/components/layout/mobile-nav.tsx');
    expect(nav).not.toContain("label: 'Koleksi'");
    for (const label of ['Katalog', 'Kalender', 'Seri', 'Radar']) {
      expect(nav).toContain(`label: '${label}'`);
    }
  });
});

describe('Llunori — no glow, no gradient/glass slop, monochrome radar badges', () => {
  it('featured release card uses hairline surface without blur glow or eyebrow pills', () => {
    const card = read('src/components/books/card-variants.tsx');
    expect(card).toContain('border-border-subtle bg-surface');
    expect(card).not.toContain('blur-3xl');
    expect(card).not.toContain('SOROTAN UTAMA');
  });

  it('radar state badges stay strictly monochrome without emerald/amber slop', () => {
    const service = read('src/lib/announcement-service.ts');
    expect(service).toContain('bg-accent text-accent-fg');
    expect(service).not.toContain('emerald-500');
    expect(service).not.toContain('amber-500');
  });

  it('detail and radar surfaces use clean 12-16px radii with hairline borders', () => {
    expect(read('src/components/books/book-detail.tsx')).toContain('rounded-2xl bg-surface border border-border-subtle');
    expect(read('src/components/series/series-detail.tsx')).toContain('rounded-2xl bg-surface border border-border-subtle');
    expect(read('src/components/ui/price-chart.tsx')).toContain('rounded-xl bg-surface border border-border-subtle');
    expect(read('src/app/books/[slug]/loading.tsx')).toContain('rounded-2xl bg-surface border border-border-subtle');
    expect(read('src/app/radar/loading.tsx')).toContain('rounded-2xl border border-border-subtle');
  });
});

describe('Llunori Round 2 & 3 — Lipat Bunko logo, smooth header scroll, page transitions & animated tabs', () => {
  it('provides final Lipat Bunko monochrome logo across component, header, footer, manifest, and icon assets', () => {
    const logo = read('src/components/brand/llunori-logo.tsx');
    const header = read('src/components/layout/header.tsx');
    const footer = read('src/components/layout/footer.tsx');
    const manifest = read('src/app/manifest.ts');
    const appIcon = read('src/app/icon.svg');
    const publicIcon = read('public/icon.svg');
    const lipatBunkoPath =
      'M 15 9 H 30 A 19 19 0 0 0 49 28 V 55 L 32 44.5 L 15 55 Z';

    expect(logo).toContain('viewBox="0 0 64 64"');
    expect(logo).toContain(lipatBunkoPath);
    expect(logo).toContain('cx: 43, cy: 15, r: 6');
    expect(header).toContain('<LlunoriLogo');
    expect(footer).toContain('<LlunoriLogo');
    expect(appIcon).toContain(lipatBunkoPath);
    expect(appIcon).toContain('<circle cx="43" cy="15" r="6" />');
    expect(publicIcon).toBe(appIcon);
    expect(manifest).toContain('/icon.svg');
    expect(manifest).toContain('/icon-192.png');
    expect(manifest).toContain('/icon-512.png');
    expect(manifest).toContain('/apple-touch-icon.png');
    expect(existsSync(join(root, 'src/app/favicon.ico'))).toBe(true);
    expect(existsSync(join(root, 'src/app/icon.png'))).toBe(true);
    expect(existsSync(join(root, 'src/app/apple-icon.png'))).toBe(true);
    expect(existsSync(join(root, 'public/icon-192.png'))).toBe(true);
    expect(existsSync(join(root, 'public/icon-512.png'))).toBe(true);
    expect(existsSync(join(root, 'public/apple-touch-icon.png'))).toBe(true);
  });

  it('wires MotionProvider, smooth App Router page template, and sliding SegmentedTabs', () => {
    const layout = read('src/app/layout.tsx');
    const template = read('src/app/template.tsx');
    const seg = read('src/components/motion/segmented-tabs.tsx');
    expect(layout).toContain('<MotionProvider>');
    expect(template).toContain('useReducedMotion');
    expect(seg).toContain('layoutId={layoutId}');
    expect(read('src/components/layout/header.tsx')).toContain('lln-desktop-nav-active');
    expect(read('src/components/layout/mobile-nav.tsx')).toContain('lln-mobile-nav-indicator');
  });
});
