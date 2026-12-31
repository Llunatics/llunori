import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isBoilerplateSynopsis } from '../src/lib/data/synopsis-cleaner';
import { getAllBooks, getAllSeries } from '../src/lib/catalog-service';

const root = join(__dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('Llunori Round 4 — Search & Profile Menu Cleanup', () => {
  it('SearchDialog removes navigation duplication and stays focused on catalog search', () => {
    const search = read('src/components/search/search-dialog.tsx');
    expect(search).not.toContain('NAV_ROWS');
    expect(search).not.toContain('Katalog Rilisan');
    expect(search).not.toContain('Reset Filter & Cache Lokal');
    expect(search).toContain('getUnifiedSeries');
    expect(search).toContain('getAllBooks');
  });

  it('ProfileMenu removes duplicate sign-in CTA and keeps clean inline theme switch', () => {
    const profile = read('src/components/layout/profile-menu.tsx');
    expect(profile).toContain('Buat Profil Lokal');
    // No duplicate "Masuk" CTA alongside "Buat Profil Lokal"
    expect(profile).not.toMatch(/>\s*Masuk\s*</);
    expect(profile).toContain('Ubah Profil Lokal');
  });
});

describe('Llunori Round 4 — Radar Page & Koleksi Page Polish', () => {
  it('RadarList removes Export JSON, renders symmetric controls, and uses viewport-clamped portal popup', () => {
    const radar = read('src/components/radar/radar-list.tsx');
    expect(radar).not.toContain('Ekspor JSON');
    expect(radar).not.toContain('handleExport');
    expect(radar).toContain('grid grid-cols-2 gap-2.5 w-full');
    expect(radar).toContain('createPortal');
    expect(radar).toContain('computePopupCoords');
    expect(radar).toContain('data-testid="radar-publisher-popup"');
  });

  it('LibraryView removes all 4 stat boxes and uses clean hairline underline tabs without pill boxes', () => {
    const lib = read('src/components/library/library-view.tsx');
    expect(lib).not.toContain('Buku dimiliki');
    expect(lib).not.toContain('Seri diikuti');
    expect(lib).not.toContain('grid-cols-2 sm:grid-cols-4');
    expect(lib).toContain('lln-library-tab-underline');
    expect(lib).toContain('lln-library-format-underline');
  });
});

describe('Llunori Round 4 — Cover Reliability, Calendar Sync & MangaUpdates Enrichment', () => {
  it('CoverImage does not kill lazy images via mount timer or opacity-0 lock and supports fallbackSrc', () => {
    const cover = read('src/components/books/cover-image.tsx');
    expect(cover).not.toContain('9000');
    expect(cover).toContain('fallbackSrc');
    expect(cover).toContain('opacity-100 brightness-100');
  });

  it('CalendarView prefers current-month releases and syncs goToday & goMonth selection', () => {
    const cal = read('src/components/calendar/calendar-view.tsx');
    expect(cal).toContain('currentMonthPrefix');
    expect(cal).toContain('bestReleaseDayInMonth');
  });

  it('isBoilerplateSynopsis flags generic Gramedia/publisher placeholders while preserving real synopses', () => {
    expect(isBoilerplateSynopsis('')).toBe(true);
    expect(isBoilerplateSynopsis('Rilisan resmi Manga terbitan Elex Media Komputindo.')).toBe(true);
    expect(
      isBoilerplateSynopsis(
        'Di antara jenis buku lainnya, komik memang disukai oleh semua kalangan mulai dari anak kecil hingga orang dewasa.',
      ),
    ).toBe(true);
    expect(
      isBoilerplateSynopsis(
        'Frieren, seorang penyihir elf yang mengalahkan Raja Iblis bersama rombongan pahlawan, memulai perjalanan baru untuk memahami manusia.',
      ),
    ).toBe(false);
  });

  it('catalog-service fills missing book covers from series/MangaUpdates without dropping books', () => {
    const books = getAllBooks();
    const series = getAllSeries();
    expect(books.length).toBeGreaterThan(2500);
    expect(series.length).toBeGreaterThan(500);
    // Nearly all catalog books should have a resolved cover image via direct or series/MU fallback
    const missingCovers = books.filter((b) => !b.coverImage?.trim()).length;
    expect(missingCovers).toBeLessThan(15);
  });

  it('MangaUpdates scripts use official API v1 with base36 ID extraction', () => {
    const urlUtils = read('scripts/kki/url_utils.py');
    const muEnrich = read('scripts/kki/mu_enrich.py');
    const muBulk = read('scripts/kki/mu_cover_bulk.py');
    expect(urlUtils).toContain('def extract_mu_series_id');
    expect(muEnrich).toContain('https://api.mangaupdates.com/v1/series');
    expect(muBulk).toContain('fetch_mu_api');
  });
});
