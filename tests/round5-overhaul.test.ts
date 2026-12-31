import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('Llunori Round 5 — Radar Hairlines Cleanup', () => {
  it('RadarPage removes header bottom border so KPI ledger renders a single top hairline', () => {
    const radarPage = read('src/app/radar/page.tsx');
    expect(radarPage).not.toMatch(/<header[^>]*border-b/);
  });

  it('RadarList keeps single border-y on KPI strip and removes redundant border-b below controls', () => {
    const radarList = read('src/components/radar/radar-list.tsx');
    expect(radarList).toContain('border-y border-border-subtle');
    expect(radarList).not.toContain('justify-between gap-3 border-b border-border-subtle');
  });
});

describe('Llunori Round 5 — Narrower Polished Profile Menu', () => {
  it('ProfileMenu uses a narrower compact width and removes the duplicate Edisi Bind-Up row', () => {
    const profile = read('src/components/layout/profile-menu.tsx');
    expect(profile).toContain('w-[232px]');
    expect(profile).not.toContain('w-[296px]');
    expect(profile).not.toContain('max-w-[296px]');
    expect(profile).not.toContain('Edisi Bind-Up');
    expect(profile).not.toContain('href="/bind-up"');
  });

  it('ProfileMenu provides Koleksi, Wishlist, Cadangan Data (export/import), and Tentang Llunori', () => {
    const profile = read('src/components/layout/profile-menu.tsx');
    expect(profile).toContain('href="/library?tab=owned"');
    expect(profile).toContain('href="/library?tab=wishlist"');
    expect(profile).toContain('Cadangan Data');
    expect(profile).toContain('Ekspor JSON');
    expect(profile).toContain('Impor JSON');
    expect(profile).toContain('Tentang Llunori');
    expect(profile).toContain('LlunoriMark');
  });

  it('LibraryView honors ?tab= query param so Wishlist shortcut lands directly on the Wishlist tab', () => {
    const lib = read('src/components/library/library-view.tsx');
    expect(lib).toContain('useSearchParams');
    expect(lib).toContain("searchParams.get('tab')");
    expect(lib).toContain("normalized === 'wishlist'");
  });
});
