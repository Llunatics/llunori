<p align="center">
  <img src="public/icon-512.png" alt="Llunori" width="72" height="72" />
</p>

<h1 align="center">Llunori</h1>

<p align="center">
  Release tracker dan catalog manga &amp; light novel berlisensi di Indonesia.
</p>

Llunori mengindeks catalog resmi dari tiga penerbit utama di Indonesia: **Elex Media Komputindo** (termasuk Level Comics), **m&c! Publishing** (termasuk Akasha, Koloni, dan Clover), serta **Phoenix Gramedia Indonesia (PGI)**. Seluruh buku dicatat secara permanen lengkap dengan status stok, histori harga, dan struktur seri yang bebas dari listing merchandise maupun buku non-komik, sehingga pemantauan jadwal rilis mingguan, gap volume, dan koleksi tetap rapi.

## Fitur

- **Catalog permanen & status stok**: Buku berstatus *out of stock* tetap tersimpan dengan penanda ketersediaan yang jelas dan tidak hilang ketika terhapus dari hasil pencarian toko.
- **SRP vs harga promo**: Memisahkan harga resmi (SRP) dari harga diskon aktif. Perubahan harga dicatat sebagai histori setiap kali sync berjalan tanpa menimpa harga dasar.
- **Edisi reguler sebagai canonical**: Varian seperti *Special Set*, *Limited Edition*, dan *Box Set* digabungkan ke halaman edisi regulernya agar urutan nomor volume dalam satu seri tetap konsisten.
- **Series tracking & deteksi gap volume**: Setiap volume dikelompokkan otomatis ke serinya sehingga nomor yang belum terbit maupun belum dimiliki langsung terlihat di halaman seri dan library.
- **Direktori bind-up & omnibus (`/bind-up`)**: Edisi gabungan (*bind-up*, *omnibus*, *N-in-1*, *complete/ultimate/deluxe edition*) terdeteksi otomatis dari pola judul di pipeline sync.
- **Kalender rilis (`/calendar`)**: Menampilkan jadwal terbit bulanan, sorotan Rabu Rilis, serta pantauan judul *pre-order* dan *upcoming*.
- **Radar lisensi (`/radar`)**: Memantau pengumuman lisensi judul baru dari media berita dan pendaftaran ISBN sebelum masuk ke catalog toko.
- **Arsip seri lama (`/series`)**: Melengkapi catalog aktif dengan arsip terbitan lama dari komunitas kolektor agar seri yang sudah berhenti cetak tetap terdokumentasi.
- **Quick search**: Tekan `Cmd/Ctrl + K` atau `/` dari halaman mana saja untuk mencari judul, seri, pengarang, atau ISBN.
- **Library lokal tanpa akun (`/library`)**: Daftar koleksi, wishlist, profil lokal, dan preferensi tema tersimpan di `localStorage` browser, lengkap dengan fitur export dan import backup JSON.

## Sumber Data

- **Gramedia Public API**: Sumber utama catalog aktif, harga, ISBN, tanggal terbit, dan status stok untuk Elex Media Komputindo, m&c!, dan PGI melalui adapter per penerbit.
- **Database KKI (Komunitas Kolektor Komik Indonesia)**: Google Sheets publik milik komunitas sebagai sumber arsip seri lama dan metadata tambahan (demografi, penerbit Jepang, serta jumlah volume).
- **MangaUpdates API v1 & pranala toko**: Enrichment cover dan sinopsis untuk entri arsip KKI, dengan fallback ke `og:image` halaman toko penerbit jika cover belum tersedia.
- **KAORI Nusantara, Perpusnas (ISBN), & Wikipedia**: Sumber polling untuk Radar lisensi, dilengkapi jalur manual ingest dari tautan atau screenshot pengumuman resmi penerbit.

## Arsitektur

Web app dibangun dengan **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, dan **Motion**. Aplikasi berjalan sepenuhnya dari snapshot JSON statis di `src/data/` tanpa backend database di runtime sehingga ringan untuk di-build dan di-deploy:

- `catalog.json`: Dataset lengkap buku, seri, varian, dan histori harga.
- `catalog-listing.json`: Proyeksi ringkas dari `catalog.json` (tanpa sinopsis panjang dan metadata varian berat) untuk menjaga performa halaman daftar, filter, dan search di browser.
- `kki-archive.json` & `kki-enrichment.json`: Arsip seri lama beserta metadata hasil enrichment dari KKI dan MangaUpdates.
- `announcements.json` & `announcements-health.json`: Data Radar lisensi dan status kesehatan masing-masing adapter polling.
- `domain-rules.json`: *Single source of truth* untuk klasifikasi manga vs light novel, filter non-buku (merchandise, alat tulis, buku umum), parsing nomor volume, dan deteksi edisi bind-up. File ini dikonsumsi bersama oleh script Python dan kode TypeScript agar logika lintas layer tetap sinkron.

Di sisi klien, seluruh state library dan profil disimpan di `localStorage` tanpa sistem autentikasi atau server eksternal.

## Local Development

Prasyarat:
- **Node.js 18+**
- **Python 3.9+** (hanya dibutuhkan untuk menjalankan pipeline sync data)

```bash
# Install dependencies
npm install

# Jalankan dev server di http://localhost:3001
npm run dev
```

Command lain untuk development, testing, dan production build:

```bash
# Unit & regression test (Vitest)
npm test

# Typecheck TypeScript
npx tsc --noEmit

# Production build & start server (port 3001)
npm run build
npm start
```

Struktur direktori:

```text
.
├── public/                 # Aset statis dan ikon aplikasi (Lipat Bunko)
├── scripts/
│   ├── adapters/           # Adapter Gramedia per penerbit (Elex, m&c!, PGI)
│   ├── announcements/      # Polling dan ingest Radar lisensi
│   ├── kki/                # Matching, arsip KKI, dan enrichment MangaUpdates
│   ├── auto-sync-catalog.py
│   └── split-catalog.py
├── src/
│   ├── app/                # Route dan halaman Next.js App Router
│   ├── components/         # Komponen UI, navigasi, kartu buku, dialog search
│   ├── data/               # Snapshot JSON catalog, arsip, dan domain rules
│   ├── hooks/              # Hook library, profil lokal, dan tema
│   └── lib/                # Catalog service, formatter, konsistensi seri
└── tests/                  # Test suite Vitest
```

## Data Sync Pipeline

Pipeline sync dijalankan terpisah dari frontend build dan menulis hasilnya langsung ke `src/data/`:

1. **Catalog toko**
   ```bash
   npm run sync:catalog          # atau: python3 scripts/auto-sync-catalog.py
   python3 scripts/split-catalog.py
   ```
   Menarik data produk dari ketiga adapter penerbit, menyaring merchandise dan buku non-komik, menormalisasi judul/volume/seri, memperbarui histori harga di `catalog.json`, lalu membangun ulang `catalog-listing.json`. Untuk pemantauan berkala secara lokal, gunakan `npm run sync:daemon`.

2. **Arsip & enrichment KKI**
   ```bash
   python3 scripts/sync-kki.py
   python3 scripts/kki/pranala_cover.py --all
   ```
   Mengambil sheet KKI terbaru, mencocokkan seri ke catalog aktif lewat conservative fuzzy matching (kasus ambigu masuk ke review queue), menyusun arsip, lalu melengkapi cover dan sinopsis dari MangaUpdates atau `og:image` pranala toko.

3. **Radar lisensi**
   ```bash
   python3 scripts/announcements/ingest_drop.py --poll
   ```
   Melakukan polling ke sumber berita dan ISBN, menjalankan deduplication berdasarkan `clusterKey`, lalu menulis entri dengan confidence tinggi ke `announcements.json` sementara sisanya masuk ke review queue.

Di GitHub Actions, pipeline berjalan otomatis melalui workflow `sync-catalog.yml` setiap 6 jam dan `sync-announcements.yml` setiap 12 jam.

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).
