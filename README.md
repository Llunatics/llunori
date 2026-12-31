<p align="left">
  <img src="public/icon-512.png" alt="Logo Llunori (Lipat Bunko)" width="72" height="72" />
</p>

# Llunori

Pelacak rilis resmi manga dan light novel berlisensi di Indonesia untuk tiga penerbit utama: **Elex Media Komputindo** (termasuk Level Comics), **m&c! Publishing** (termasuk Akasha, Koloni, dan Clover), serta **Phoenix Gramedia Indonesia (PGI)**.

Llunori mencatat katalog buku secara utuh, bukan cuma barang yang kebetulan lagi ada stoknya di toko. Tujuannya sederhana: kolektor bisa cek jadwal terbit mingguan, pantau seri yang sedang dikumpulkan, lihat volume mana yang terlewat, dan cek riwayat harga tanpa terganggu listing merchandise atau buku non-komik.

## Fitur Utama

- **Katalog utuh dan status stok**: Buku yang sedang habis (*out of stock*) tetap disimpan di katalog dengan status ketersediaan yang jelas, tidak hilang begitu saja saat menghilang dari hasil pencarian toko.
- **Harga resmi vs diskon**: Membedakan harga normal (SRP) dan harga promo yang sedang berjalan. Riwayat perubahan harga dicatat tiap kali sinkronisasi berjalan tanpa menimpa harga dasar buku.
- **Edisi reguler sebagai kanonikal**: Varian seperti *Special Set*, *Limited Edition*, atau *Box Set* dilipat ke halaman buku regulernya supaya urutan nomor volume dalam satu seri tetap rapi.
- **Pelacakan seri dan celah volume**: Volume dikelompokkan otomatis ke serinya masing-masing. Celah nomor yang belum terbit atau belum dimiliki langsung terlihat di halaman seri dan koleksi.
- **Direktori bind-up dan omnibus (`/bind-up`)**: Edisi gabungan (*bind-up*, *omnibus*, *N-in-1*, *complete/ultimate/deluxe edition*) dikenali otomatis dari pola judul di pipeline sinkronisasi tanpa perlu didaftarkan satu per satu.
- **Kalender rilis (`/calendar`)**: Menampilkan jadwal terbit bulanan, sorotan Rabu Rilis, serta buku berstatus pre-order dan mendatang.
- **Radar lisensi (`/radar`)**: Memantau pengumuman lisensi judul baru dari berita dan pendaftaran ISBN sebelum bukunya masuk ke katalog toko.
- **Arsip seri lama (`/series`)**: Melengkapi katalog toko dengan arsip terbitan lama dari komunitas kolektor sehingga seri yang sudah lama berhenti cetak tetap bisa ditelusuri.
- **Pencarian cepat**: Tekan `Cmd/Ctrl + K` atau `/` dari halaman mana saja untuk mencari judul, seri, pengarang, atau ISBN.
- **Koleksi lokal tanpa akun (`/library`)**: Daftar buku milik sendiri, wishlist, profil lokal, serta preferensi tema gelap/terang disimpan langsung di `localStorage` browser, lengkap dengan fitur ekspor dan impor backup JSON.

## Sumber Data

- **Gramedia Public API**: Sumber utama katalog aktif, harga, ISBN, tanggal terbit, dan status stok untuk Elex Media Komputindo, m&c!, dan Phoenix Gramedia Indonesia lewat adapter per penerbit.
- **Database KKI (Komunitas Kolektor Komik Indonesia)**: Google Sheets publik yang dikelola komunitas untuk melengkapi arsip seri lama dan metadata tambahan seperti demografi, penerbit Jepang, serta jumlah volume.
- **MangaUpdates API v1 dan halaman pranala toko**: Dipakai untuk melengkapi cover dan deskripsi pada entri arsip KKI, dengan fallback ke `og:image` halaman toko penerbit kalau cover belum tersedia.
- **KAORI Nusantara, Perpusnas (ISBN), dan Wikipedia**: Sumber polling untuk Radar lisensi, ditambah jalur ingest manual dari tautan atau screenshot pengumuman penerbit.

## Cara Kerja

Aplikasi web berjalan dengan **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, dan **Motion** tanpa backend database terpisah di runtime. Seluruh data disiapkan sebagai file JSON statis di `src/data/`:

- `catalog.json` menyimpan data lengkap buku, seri, dan snapshot harga.
- `catalog-listing.json` adalah versi ringkas dari `catalog.json` (tanpa sinopsis panjang dan metadata varian berat) supaya halaman daftar, filter, dan pencarian tetap cepat dimuat di browser.
- `kki-archive.json` dan `kki-enrichment.json` menyimpan arsip seri lama beserta metadata tambahan dari KKI dan MangaUpdates.
- `announcements.json` dan `announcements-health.json` menyimpan daftar temuan Radar lisensi beserta status kesehatan tiap adapter.
- `domain-rules.json` menjadi sumber aturan tunggal (*single source of truth*) untuk klasifikasi manga vs light novel, filter barang non-buku (merchandise, alat tulis, buku umum), parsing nomor volume, dan deteksi edisi bind-up. File aturan ini dibaca oleh script Python maupun kode TypeScript agar logikanya tidak pernah melenceng antar layer.

Di sisi klien, seluruh state koleksi dan profil pengguna disimpan di `localStorage` tanpa perlu login atau server autentikasi.

## Pengembangan Lokal

Kebutuhan minimum:
- Node.js 18+
- Python 3.9+ (hanya diperlukan kalau ingin menjalankan script sinkronisasi data)

```bash
# Install dependensi
npm install

# Jalankan dev server di http://localhost:3001
npm run dev
```

Perintah lain yang sering dipakai saat development:

```bash
# Jalankan unit dan regression test (Vitest)
npm test

# Cek tipe TypeScript
npx tsc --noEmit

# Build dan jalankan versi produksi (port 3001)
npm run build
npm start
```

Struktur direktori singkat:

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
│   ├── app/                # Halaman Next.js App Router
│   ├── components/         # Komponen UI, navigasi, kartu buku, dialog cari
│   ├── data/               # Snapshot JSON katalog, arsip, dan aturan domain
│   ├── hooks/              # Hook koleksi, profil lokal, dan tema
│   └── lib/                # Service katalog, formatter, konsistensi seri
└── tests/                  # Test suite Vitest
```

## Pipeline Sinkronisasi

Sinkronisasi data berjalan terpisah dari build frontend dan menulis hasilnya langsung ke `src/data/`:

1. **Katalog toko**
   ```bash
   npm run sync:catalog          # atau: python3 scripts/auto-sync-catalog.py
   python3 scripts/split-catalog.py
   ```
   Script menarik produk dari ketiga adapter penerbit, menyaring merchandise dan buku non-komik, menormalisasi judul/volume/seri, memperbarui histori harga di `catalog.json`, lalu membangun ulang `catalog-listing.json`. Untuk pemantauan terus-menerus di lokal, tersedia `npm run sync:daemon`.

2. **Arsip dan enrichment KKI**
   ```bash
   python3 scripts/sync-kki.py
   python3 scripts/kki/pranala_cover.py --all
   ```
   Mengunduh sheet KKI terbaru, mencocokkan seri ke katalog aktif lewat fuzzy matching konservatif (kasus ambigu masuk ke review queue), membangun arsip, lalu menarik cover dan sinopsis dari MangaUpdates atau `og:image` pranala toko.

3. **Radar lisensi**
   ```bash
   python3 scripts/announcements/ingest_drop.py --poll
   ```
   Melakukan polling ke sumber berita dan ISBN, melakukan deduplication lewat `clusterKey`, lalu menulis hasil dengan confidence tinggi ke `announcements.json` (sisanya masuk antrean review).

Di GitHub Actions, pembaruan ini berjalan otomatis lewat dua workflow: `sync-catalog.yml` setiap 6 jam dan `sync-announcements.yml` setiap 12 jam.

## Lisensi

Proyek ini menggunakan lisensi [MIT](LICENSE).
