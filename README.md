# MediKasih RSU HKBP Balige — Sistem Informasi Jadwal Poli & Antrean Online (ReactJS)

Pengembangan lanjutan MediKasih dari versi HTML statis ke **framework ReactJS** dengan struktur yang mengikuti praktikum
Pengembangan Aplikasi Berbasis Web (Vite + React 19 + Redux Toolkit + React Router + Tailwind CSS v4 + SweetAlert2).
Seluruh sistem berjalan di front end (tanpa backend); akun, janji temu, dan antrean disimpan di `localStorage`/`sessionStorage`.

## Menjalankan di localhost

```bash
npm install
npm run dev        # buka http://localhost:3000
```

Perintah lain: `npm run build` (build produksi ke `dist/`), `npm run preview`, `npm run test`, `npm run lint`.

**Akun demo pasien:** Nama `Nadia Situmorang` · Kata sandi `nadia123` (atau daftar akun pasien baru) → `/auth/login`
**Akun demo admin:** Nama pengguna `admin` · Kata sandi `admin123` → `/admin/login`

## Panel Admin (v2.1)

Petugas pendaftaran dapat mengelola dan memantau MediKasih melalui `/admin` (tautan juga ada di halaman login pasien dan footer).

| Menu | Rute | Fungsi |
|------|------|--------|
| Dasbor | `/admin` | Ringkasan hari ini: total antrean, menunggu, selesai, poli buka; sesi praktik beserta kuota & nomor dilayani; daftar "perlu perhatian"; grafik pendaftar 7 hari; aktivitas terbaru |
| Kelola Antrean | `/admin/antrean` | Pilih tanggal & dokter, **panggil berikutnya**, panggil ulang (dengan suara), tandai **selesai / tidak hadir**, kembalikan status, batalkan janji online, daftarkan **pasien loket** |
| Jadwal & Status Dokter | `/admin/jadwal` | Ubah status sesi 14 hari ke depan: **normal, dokter terlambat (geser jam), pendaftaran ditutup, dokter berhalangan**, kuota khusus per sesi, pesan untuk pasien |
| Data Pasien | `/admin/pasien` | Daftar akun pasien (NIK disamarkan), pencarian, detail profil & riwayat janji |
| Poli & Dokter | `/admin/poli-dokter` | Data induk 13 poli & 21 dokter beserta jadwal mingguan |
| Pengumuman | `/admin/pengumuman` | Terbitkan/ubah/nonaktifkan pengumuman (informasi/penting, batas tayang) |
| Laporan | `/admin/laporan` | Rekap 7/14/30 hari: pendaftar per hari, per poli, komposisi penjamin, tingkat kehadiran; **unduh CSV** |
| Pengaturan | `/admin/pengaturan` | Kuota default per sesi, menit per pasien, suara panggilan, **kembalikan data demo** |

**Terhubung langsung ke sisi pasien:** nomor yang dipanggil admin menjadi nomor "sedang dilayani" di halaman Antrean Online
dan Status Klinik; status dokter terlambat/berhalangan tampil di jadwal, kalender janji temu, tiket, dan notifikasi pasien;
pengumuman tampil di beranda & notifikasi. Buka panel admin dan halaman pasien di dua tab — perubahan tersinkron otomatis
tanpa memuat ulang (event `storage`).

Antrean pada panel admin menggabungkan tiket nyata dari sistem dengan pendaftar berlabel **simulasi** (mewakili pasien dari
loket/perangkat lain). Karena belum ada backend, login admin & data masih tersimpan di browser — pada penerapan nyata
autentikasi dan data wajib dipindahkan ke server.

## Tiga perbaikan dari hasil wawancara (25 pengguna)

| # | Temuan | Implementasi | Lokasi |
|---|--------|--------------|--------|
| 1 | Sulit merencanakan konsultasi jauh hari (11/25) | Jadwal dokter tampil **7 hari ke depan** dan dapat digeser hingga **4 minggu**; mode *Per hari* dan *Mingguan* (matriks dokter × hari), status & sisa kuota per sesi | `/jadwal`, beranda |
| 2 | Pilihan poli terbatas & kurang rinci (9/25) | **13 poli + 21 dokter** dari data RSU HKBP Balige lengkap dengan **jam operasional Senin–Minggu**, status buka hari ini, layanan 24 jam (IGD, Faal Hemostasis, Swab Antigen), ON CALL Anestesi & Bedah hari Minggu | `/poliklinik`, `/poliklinik/:id`, `/status` |
| 3 | Opsi tanggal reservasi terlalu sedikit (5/25) | Kalender reservasi **30 hari ke depan** yang hanya mengaktifkan tanggal ketika dokter praktik & kuota tersedia, plus pintasan "tanggal tersedia terdekat" | `/janji-temu` |

Rentang dapat diubah di `src/data/hospitalData.js` (`BOOKING_RANGE_DAYS`, `SCHEDULE_WEEKS_AHEAD`).

## Struktur folder

```
src/
├── data/hospitalData.js        # Data poli, dokter & jadwal (dari docs/Jadwal_Poli_RSU_HKBP_Balige.xlsx)
├── helpers/                    # dateHelper, scheduleHelper (status, kuota, antrean), adminConfig, queueBuilder, storage, ticket PNG, dialog
├── hooks/                      # useInput, useNow (jam live), useMyTickets
├── components/                 # Modal, StatusBadge, PageHeader, DoctorAvatar, ProtectedRoute, dll.
├── layouts/MainLayout.jsx      # Navbar, menu ponsel, navigasi bawah (mobile), footer
├── layouts/AdminLayout.jsx     # Sidebar admin (desktop), drawer + navigasi bawah (ponsel/tablet)
├── features/
│   ├── admin/                  # Panel admin: halaman, komponen, state Redux (adminUser, adminConfig)
│   ├── auth/                   # Login, daftar pasien, state Redux akun
│   ├── home/                   # Beranda
│   ├── schedule/               # Jadwal dokter (Perbaikan #1)
│   ├── clinics/                # Daftar poli, detail poli, status klinik (Perbaikan #2)
│   ├── booking/                # Buat janji temu + kalender 30 hari (Perbaikan #3)
│   ├── queue/                  # Antrean online, tiket digital, state Redux tiket
│   ├── portal/                 # Portal pasien (profil & riwayat)
│   ├── notifications/          # Notifikasi
│   └── info/                   # Kontak & Pusat Bantuan
├── store.js · App.jsx · main.jsx · index.css
```

## Desain responsif

- **Laptop (≥1024px):** navbar penuh, tata letak 2 kolom, ringkasan janji temu *sticky*.
- **Tablet (768–1023px):** grid 2 kolom, menu hamburger + navigasi bawah.
- **Ponsel (<768px):** kartu bertumpuk, strip tanggal yang bisa digeser, tabel mingguan dengan kolom dokter tetap,
  modal berbentuk *bottom sheet*, dan navigasi bawah dengan tombol "Janji" di tengah.

## Catatan

- Selama petugas belum memanggil antrean dari panel admin, nomor yang sedang dilayani diperkirakan otomatis dari jam praktik; pendaftar dari kanal lain merupakan **simulasi** (deterministik per dokter & tanggal) karena belum ada backend.
- Jadwal dapat berubah sewaktu-waktu; perbarui `src/data/hospitalData.js` bila RSU merilis jadwal baru.

## Deploy ke Vercel

Push ke GitHub lalu import di Vercel (Framework: **Vite**, build `npm run build`, output `dist`).
`vercel.json` sudah berisi *rewrite* agar semua rute React Router bisa diakses langsung.
