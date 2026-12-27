# SPESIFIKASI TEKNIS FRONTEND WEBGIS

**Nama Sistem:** Sistem Pemantauan Stunting Terintegrasi Berbasis WebGIS Offline-First, WHO LMS, dan PostGIS  
**Subsistem:** Frontend Dashboard WebGIS (React + Vite + Tailwind CSS + Leaflet)  
**Versi Dokumen:** 1.0 (Baseline Spesifikasi Implementasi)  
**Tanggal Penyusunan:** 27 Desember 2026  

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Dokumen ini menetapkan spesifikasi teknis resmi untuk pengembangan **Frontend Dashboard WebGIS** pada Sistem Pemantauan Stunting Terintegrasi. Spesifikasi ini menjadi rujukan tunggal bagi pengembang frontend dalam menyusun struktur proyek, arsitektur komponen, perutean (*routing*), pengendalian hak akses berbasis peran (*Role-Based Access Control* / RBAC), pengelolaan *state*, kontrak integrasi REST API Laravel, visualisasi spasial WebGIS berbasis Leaflet, serta rencana implementasi bertahap.

### 1.2 Ruang Lingkup
Ruang lingkup spesifikasi ini dibatasi secara tegas pada aplikasi **WebGIS Dashboard** berbasis peramban (*browser*) menggunakan **React, Vite, Tailwind CSS, React Router, dan Leaflet**.
- **Termasuk dalam ruang lingkup:** Autentikasi web, ringkasan pemantauan gizi, penelusuran data balita terotorisasi, tinjauan konflik pengukuran sinkronisasi, peta persebaran stunting agregat, analisis zona prioritas spasial, pemeringkatan kandidat Dapur MBG, rekapitulasi wilayah, serta administrasi pengguna, wilayah, radius zona, dan log audit.
- **Di luar ruang lingkup:** Aplikasi mobile pencatatan lapangan Kader Posyandu (**Flutter + SQLite + SQLCipher Offline-First**) dikembangkan sebagai repositori proyek terpisah. Perhitungan kurva **WHO LMS** resmi (`HAZ`, `WAZ`, `WHZ`) dan kalkulasi geometri spasial **PostGIS** (`ST_Buffer`, `ST_DWithin`, `ST_Distance`) sepenuhnya menjadi tanggung jawab backend **Laravel REST API + PostgreSQL/PostGIS + Redis**.

### 1.3 Status Dokumen Referensi dan Pemetaan Screen Inventory
Secara prinsip, spesifikasi ini diselaraskan dengan SRS, PRD Implementasi, Design System, dan prototipe Google Stitch. Pada saat penyusunan dokumen ini, pemeriksaan direktori repositori mencatat kondisi faktual berikut:

| Referensi | Lokasi Target | Status Ketersediaan di Repositori | Catatan Sinkronisasi |
| :--- | :--- | :--- | :--- |
| SRS Pemantauan Stunting | `docs/02_srs_pemantauan_stunting.md` | **Belum tersedia secara fisik** | Kode FR dan kontrak entitas menggunakan baseline domain yang ditetapkan dalam prompt teknis dan wajib diverifikasi ulang setelah berkas SRS final diunggah. |
| PRD Pemantauan Stunting | `docs/03_prd_pemantauan_stunting.md` | **Tersedia (Tersinkronisasi)** | Dikonversi dari dokumen PRD final dan diselaraskan dengan kontrak endpoint `src/services/*.js` serta 5 string peran baku di `src/constants/roles.js`. |
| Design System | `docs/04_design_system.md` | **Belum tersedia secara fisik** | Token visual merujuk pada *Clean Minimalist Healthcare Dashboard* (Light Mode: Primary `#2563EB`, Background `#F8FAFC`, Surface `#FFFFFF`, Border `#E2E8F0`, radius kartu `8px`) yang telah selaras dengan artefak Stitch. |
| Prototipe Google Stitch | `design/*.html` | **Tersedia (10 berkas HTML)** | Tersedia `MOB-01` dan `WEB-02` s.d. `WEB-10`. Perbedaan terhadap baseline `WEB-01` s.d. `WEB-13` dicatat pada tabel di bawah. |

**Catatan Perbedaan Artefak `/design/` terhadap Baseline `WEB-01` s.d. `WEB-13`:**
1. **`WEB-01` (Login Web):** Direktori `/design/` menyediakan `MOB-01__Login_Kader_Posyandu.html`. Pada WebGIS Dashboard, layar ini diadaptasi menjadi `WEB-01 Login` khusus pengguna web (sementara Kader Posyandu diarahkan menggunakan aplikasi mobile Flutter).
2. **`WEB-02` s.d. `WEB-10`:** Seluruh 9 layar tersedia langsung sebagai berkas HTML terpisah di `/design/`.
3. **`WEB-11` (Manajemen Wilayah & Posyandu), `WEB-12` (Pengaturan Radius Zona), dan `WEB-13` (Audit Aktivitas):** Pada prototipe `WEB-10`, ketiga modul tersebut muncul sebagai tautan navigasi sub-administrasi. Spesifikasi ini memetakannya sebagai tiga layar dan rute tersendiri (`WEB-11`, `WEB-12`, `WEB-13`) sesuai baseline Screen Inventory.

### 1.4 Prinsip Domain dan Kepatuhan Privasi Kesehatan
1. **Lima Peran Baku:** Sistem hanya menggunakan peran `Kader Posyandu`, `Bidan/Koordinator`, `Kepala Puskesmas`, `Dinas Kesehatan Kabupaten`, dan `Administrator Sistem`. Penamaan inventaris seperti `admin`, `staff`, atau `viewer` dilarang.
2. **Pemisahan Indikator Antropometri:** Indeks `TB/U (HAZ)`, `BB/U (WAZ)`, dan `BB/TB (WHZ)` wajib ditampilkan secara terpisah. Penetapan status *stunting* hanya merujuk pada hasil `HAZ < -2 SD` dari backend (`who_lms_references`).
3. **Kerahasiaan Data Kesehatan (PII):** Frontend dilarang menampilkan NIK utuh (wajib tersamar, misalnya `3204********0012`), dilarang menampilkan koordinat rumah individu balita pada peta WebGIS, dilarang menyimpan token autentikasi pada `localStorage`, dan dilarang mencatat data sensitif ke `console.log`.

---

## 2. Arsitektur Frontend

### 2.1 Gaya dan Pola Arsitektur
Frontend WebGIS dirancang sebagai **React Single Page Application (SPA)** berbasis **Component-Based Architecture** dengan JavaScript ES Modules (`ESM`) dan pemisahan tanggung jawab berlapis (*Layered Frontend Architecture*):

1. **React Single Page Application (SPA):** Seluruh perpindahan antarmuka berlangsung di sisi klien menggunakan *Client-Side Routing* tanpa memuat ulang seluruh dokumen HTML, sehingga transisi antar modul pemantauan dan peta WebGIS berlangsung cepat.
2. **Component-Based Architecture:** Antarmuka dipecah menjadi komponen atomik/reusable (kartu KPI, tabel, lencana status, filter, dialog konfirmasi) dan komponen kontainer halaman (*Page Components*) yang hanya mengorkestrasi data.
3. **React Router:** Menggunakan `react-router-dom` dengan rute bersarang (*nested routes*) berbasis layout (`AuthLayout` dan `DashboardLayout`) serta penjaga rute (`ProtectedRoute` dan `RoleGuard`).
4. **REST API Integration:** Komunikasi asinkron ke backend Laravel dilakukan melalui satu klien HTTP terpusat (`fetch` dengan `credentials: 'include'`) yang mendukung autentikasi *stateful cookie* Laravel Sanctum dan proteksi CSRF (`X-XSRF-TOKEN`).
5. **Authentication Context:** Sesi pengguna, profil, peran aktif, cakupan wilayah kerja (`user_wilayah_assignments`), dan status kedaluwarsa sesi (`HTTP 401`) dikelola terpusat pada memori aplikasi melalui `AuthContext`.
6. **Role-Based Navigation:** Menu navigasi samping (*sidebar*) dirender secara dinamis sesuai peran pengguna aktif untuk kenyamanan UX, sementara penegakan akses sesungguhnya tetap dijalankan oleh middleware & policy Laravel.
7. **WebGIS Map Components:** Komponen peta Leaflet diisolasi dalam modul khusus (`components/maps/`) yang menerima data spasial GeoJSON/koordinat agregat siap pakai dari backend (SRID 4326 / WGS84).

### 2.2 Pemisahan Lapisan Arsitektur (4-Layer Separation)

```text
+-------------------------------------------------------------------------+
| 1. PRESENTATION LAYER                                                   |
|    src/pages/*  |  src/layouts/*  |  src/components/*                   |
|    - Rendering UI, formulir, tabel, peta Leaflet, loading/error/403     |
+------------------------------------+------------------------------------+
                                     | memanggil hooks & membaca state
                                     v
+-------------------------------------------------------------------------+
| 2. APPLICATION STATE LAYER                                              |
|    src/contexts/AuthContext.jsx  |  src/hooks/useAuth.js, useAsyncData  |
|    - Sesi autentikasi (in-memory), peran, wilayah kerja, filter UI      |
+------------------------------------+------------------------------------+
                                     | memanggil domain services
                                     v
+-------------------------------------------------------------------------+
| 3. SERVICE LAYER                                                        |
|    src/services/{auth,monitoring,spatial,administration}/*              |
|    - Abstraksi kontrak endpoint domain & normalisasi payload respons    |
+------------------------------------+------------------------------------+
                                     | memanggil HTTP client terpusat
                                     v
+-------------------------------------------------------------------------+
| 4. API INTEGRATION LAYER                                                |
|    src/services/api/httpClient.js  |  src/lib/env.js                    |
|    - VITE_API_BASE_URL, CSRF cookie Sanctum, timeout, normalisasi error |
+------------------------------------+------------------------------------+
                                     | HTTPS / JSON / GeoJSON
                                     v
          [ Backend: Laravel REST API + Sanctum + PostgreSQL/PostGIS ]
```

### 2.3 Batas Tanggung Jawab Frontend vs Backend
| Aspek | Tanggung Jawab Frontend (React + Leaflet) | Tanggung Jawab Backend (Laravel + PostGIS) |
| :--- | :--- | :--- |
| **Autentikasi & Otorisasi** | Pengalihan UX rute, penyembunyian aksi *read-only*, penanganan respons `401`/`403`. | Penerbitan & pencabutan sesi/token Sanctum, penegakan middleware RBAC dan cakupan `user_wilayah_assignments`. |
| **Status Gizi WHO LMS** | Menampilkan nilai Z-Score (`HAZ`, `WAZ`, `WHZ`) dan kategori klinis secara terpisah. | Perhitungan resmi WHO LMS berbasis tabel `who_lms_references` dan penyimpanan di `antropometri`. |
| **Analisis Spasial GIS** | Merender GeoJSON batas wilayah, poligon buffer, marker agregat Posyandu, dan garis jarak MBG. | Kalkulasi `ST_Buffer`, `ST_DWithin`, `ST_Distance` (SRID 4326), agregasi privasi, dan peringkat `zone_analysis`. |
| **Privasi & Keamanan** | Validasi masukan UI, mencegah kebocoran PII di log/error UI, tidak menyimpan token di `localStorage`. | Enkripsi/masking NIK, *blind index* HMAC duplikasi, audit mutasi pada `audit_logs` & `measurement_revisions`. |

---

## 3. Struktur Direktori

Struktur folder berikut bersifat modular dan memisahkan tanggung jawab secara tegas. Berkas `src/app/App.jsx` hanya bertugas menyusun *provider* global dan *router* utama, tanpa memuat logika bisnis atau antarmuka halaman.

```text
src/
├── main.jsx                              # Titik masuk DOM React & impor stylesheet global
├── app/
│   ├── App.jsx                           # Komposisi BrowserRouter, AuthProvider, ToastProvider, AppRoutes
│   └── providers.jsx                     # Pembungkus gabungan provider konteks aplikasi
├── styles/
│   └── index.css                         # Impor Tailwind CSS, Leaflet CSS, dan token Design System
├── constants/
│   ├── roles.js                          # Definisi 5 peran baku & matriks kapabilitas UX
│   ├── routes.js                         # Konstanta path URL terpusat (WEB-01 s.d. WEB-13)
│   ├── navigation.js                     # Definisi item sidebar & metadata judul halaman
│   ├── statusMaps.js                     # Pemetaan badge status klinis, prioritas, konflik, dan akun
│   └── errorMessages.js                  # Kamus pesan kesalahan baku Bahasa Indonesia
├── lib/
│   ├── env.js                            # Pembacaan aman variabel publik import.meta.env.VITE_*
│   └── leafletConfig.js                  # Konfigurasi pusat koordinat WGS84, tile OSM, dan warna spasial
├── utils/
│   ├── formatters.js                     # Pemformat angka id-ID, persentase, Z-Score, meter/km, WIB
│   ├── validators.js                     # Validasi form (email, sandi, alasan klinis, radius meter)
│   └── csvExport.js                      # Utilitas ekspor data tabel agregat ke format CSV
├── contexts/
│   ├── AuthContext.jsx                   # Manajemen sesi autentikasi in-memory, profil, peran, wilayah
│   └── ToastContext.jsx                  # Manajemen notifikasi toast non-blocking
├── hooks/
│   ├── useAuth.js                        # Akses cepat AuthContext
│   ├── useAsyncData.js                   # Orkestrasi fetch asinkron (loading, error, 403, 401, reload)
│   ├── useDashboardFilters.js            # Sinkronisasi filter wilayah, puskesmas, posyandu, periode
│   └── useToast.js                       # Pemicu ToastNotification global
├── layouts/
│   ├── AuthLayout.jsx                    # Tata letak terpusat untuk halaman login (WEB-01)
│   └── DashboardLayout.jsx               # Tata letak AppSidebar + AppTopbar + Outlet (WEB-02 s.d. WEB-13)
├── routes/
│   ├── AppRoutes.jsx                     # Deklarasi seluruh rute WEB-01 s.d. WEB-13 & fallback
│   ├── ProtectedRoute.jsx                # Guard autentikasi (pengalihan ke /login bila belum login/401)
│   └── RoleGuard.jsx                     # Guard peran UX (menampilkan UnauthorizedState HTTP 403)
├── services/
│   ├── api/
│   │   ├── httpClient.js                 # Pembungkus fetch (credentials: include, CSRF, timeout, error)
│   │   └── errorNormalizer.js            # Konversi respons HTTP/jaringan menjadi ApiError standar
│   ├── auth/
│   │   └── authService.js                # Login, logout, CSRF cookie Sanctum, profil sesi aktif
│   ├── monitoring/
│   │   ├── monitoringService.js          # Ringkasan dashboard & distribusi WHO LMS (HAZ/WAZ/WHZ)
│   │   ├── balitaService.js              # Daftar/detail balita terotorisasi, verifikasi, duplikasi NIK
│   │   └── conflictService.js            # Antrean konflik sinkronisasi & resolusi Bidan
│   ├── spatial/
│   │   ├── spatialService.js             # Peta persebaran stunting, buffer PostGIS, analisis zona
│   │   └── mbgService.js                 # Pemeringkatan kandidat Dapur MBG aktif & jarak garis lurus
│   └── administration/
│       ├── wilayahService.js             # Master wilayah, posyandu, dan rekapitulasi laporan wilayah
│       ├── userService.js                # Manajemen akun pengguna, peran baku, dan pencabutan token
│       └── auditService.js               # Pembacaan log audit aktivitas sistem (audit_logs)
├── components/
│   ├── common/
│   │   ├── AppSidebar.jsx                # Navigasi samping adaptif peran & lencana antrean konflik
│   │   ├── AppTopbar.jsx                 # Header atas 72px: judul, konteks wilayah, aksi akun
│   │   ├── PageHeader.jsx                # Header konten halaman & tombol aksi kontekstual
│   │   └── StatusBadge.jsx               # Lencana status semantik (warna + teks eksplisit)
│   ├── dashboard/
│   │   └── KPICard.jsx                   # Kartu metrik utama dengan angka tabular & sub-keterangan
│   ├── forms/
│   │   ├── FilterPanel.jsx               # Filter hirarki Wilayah, Puskesmas, Posyandu, Periode
│   │   └── ConfirmDialog.jsx             # Modal konfirmasi aksi kritis (mis. nonaktifkan akun)
│   ├── tables/
│   │   ├── DataTable.jsx                 # Tabel data reusable dengan penyortiran, footer total, & responsif
│   │   └── PriorityTable.jsx             # Tabel peringkat zona prioritas terhubung ke seleksi peta
│   ├── maps/
│   │   ├── MapContainer.jsx              # Pembungkus peta Leaflet (base map OSM, kontrol zoom/reset)
│   │   ├── PosyanduMarker.jsx            # Marker agregat tingkat Posyandu (tanpa PII/koordinat rumah)
│   │   ├── BufferLayer.jsx               # Lapisan poligon GeoJSON buffer PostGIS & garis jarak MBG
│   │   ├── MapLegend.jsx                 # Legenda warna tingkat prioritas & indikator privasi SRID 4326
│   │   ├── MapFilterPanel.jsx            # Kontrol toggle lapisan peta (batas, marker, intensitas, anomali)
│   │   └── ZoneDetailPanel.jsx           # Panel samping detail metrik zona/posyandu terpilih
│   └── feedback/
│       ├── LoadingState.jsx              # Indikator pemuatan data standar
│       ├── EmptyState.jsx                # Tampilan data kosong + tombol atur ulang filter
│       ├── ErrorState.jsx                # Tampilan kegagalan memuat data + tombol coba lagi
│       ├── UnauthorizedState.jsx         # Tampilan penolakan akses HTTP 403
│       └── ToastNotification.jsx         # Notifikasi umpan balik aksi sementara
└── pages/
    ├── auth/
    │   └── LoginPage.jsx                 # WEB-01
    ├── dashboard/
    │   └── DashboardPage.jsx             # WEB-02
    ├── monitoring/
    │   └── MonitoringGiziPage.jsx        # WEB-03
    ├── balita/
    │   └── BalitaListDetailPage.jsx      # WEB-04
    ├── conflicts/
    │   └── ConflictReviewPage.jsx        # WEB-05
    ├── webgis/
    │   └── StuntingMapPage.jsx           # WEB-06
    ├── zones/
    │   └── PriorityZonePage.jsx          # WEB-07
    ├── mbg/
    │   └── MbgCandidatePage.jsx          # WEB-08
    ├── reports/
    │   └── RegionalRecapPage.jsx         # WEB-09
    └── administration/
        ├── UserManagementPage.jsx        # WEB-10
        ├── WilayahManagementPage.jsx     # WEB-11
        ├── ZoneRadiusSettingPage.jsx     # WEB-12
        └── AuditLogPage.jsx              # WEB-13
```

### 3.1 Ringkasan Tanggung Jawab Direktori Utama
| Direktori | Tanggung Jawab Utama |
| :--- | :--- |
| `src/app/` | Merakit *root component*, *router*, dan *context providers* tanpa memuat logika fitur. |
| `src/components/` | Menyimpan seluruh komponen antarmuka yang dapat dipakai ulang (*presentational* dan *map primitives*). |
| `src/pages/` | Menyimpan komponen halaman untuk masing-masing layar `WEB-01` s.d. `WEB-13` yang mengoordinasikan *hooks*, *services*, dan komponen UI. |
| `src/layouts/` | Menyediakan kerangka tata letak persisten (`AuthLayout` dan `DashboardLayout`). |
| `src/routes/` | Mengatur pemetaan URL, penjaga sesi autentikasi, dan penjaga peran UX. |
| `src/hooks/` | Menyediakan *custom hooks* untuk akses konteks, pemuatan data asinkron, dan sinkronisasi filter. |
| `src/contexts/` | Menyimpan *application state* lintas halaman yang minimal (autentikasi & notifikasi). |
| `src/services/` | Mengenkapsulasi seluruh komunikasi REST API Laravel beserta normalisasi kesalahan. |
| `src/lib/` | Menampung konfigurasi teknis lingkungan publik (`VITE_*`) dan pustaka pihak ketiga (Leaflet). |
| `src/utils/` | Fungsi murni (*pure functions*) untuk pemformatan, validasi input, dan ekspor CSV. |
| `src/constants/` | Menyimpan konstanta peran baku, URL, pemetaan status, dan kamus pesan kesalahan. |
| `src/styles/` | Menyimpan konfigurasi Tailwind CSS, token warna/tipografi Design System, dan penyesuaian gaya Leaflet. |

---

## 4. Routing

> **Catatan Status URL, FR, dan User Story:** Karena dokumen `docs/02_srs_pemantauan_stunting.md` dan `docs/03_prd_pemantauan_stunting.md` belum tersedia secara fisik di repositori, pola URL di bawah mengikuti konvensi usulan yang konsisten, sedangkan kode `FR-xx` dan `US-xx` merupakan pemetaan **Usulan Baseline** yang wajib disinkronkan dengan penomoran final PRD/SRS.

### 4.1 Tabel Pemetaan Rute Lengkap (`WEB-01` s.d. `WEB-13`)

| Screen ID | URL (Usulan) | Page Component | Layout | Peran Diizinkan | FR (Usulan Baseline) | User Story (Usulan Baseline) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WEB-01** | `/login` | `LoginPage` | `AuthLayout` | Publik (Belum Terautentikasi) | `FR-01` Autentikasi & Manajemen Sesi | `US-01` Masuk ke sistem dengan kredensial resmi |
| **WEB-02** | `/dashboard` | `DashboardPage` | `DashboardLayout` | Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten, Administrator Sistem (tampilan administratif) | `FR-02` Ringkasan Pemantauan & KPI Stunting | `US-02` Melihat ringkasan capaian & prevalensi wilayah kerja |
| **WEB-03** | `/monitoring` | `MonitoringGiziPage` | `DashboardLayout` | Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten | `FR-03` Distribusi Status Gizi WHO LMS Terpisah | `US-03` Memantau distribusi HAZ, WAZ, dan WHZ per posyandu |
| **WEB-04** | `/balita` | `BalitaListDetailPage` | `DashboardLayout` | Bidan/Koordinator (Verifikasi), Kepala Puskesmas (Hanya Baca), Dinas Kesehatan Kabupaten (Terotorisasi/Hanya Baca) | `FR-04` Profil Klinis Balita & Deteksi Duplikasi NIK | `US-04` Memeriksa riwayat balita & memverifikasi pengukuran |
| **WEB-05** | `/konflik` | `ConflictReviewPage` | `DashboardLayout` | Bidan/Koordinator (Resolusi), Kepala Puskesmas (Hanya Baca), Dinas Kesehatan Kabupaten (Hanya Baca) | `FR-05` Resolusi Konflik Sinkronisasi Offline | `US-05` Menetapkan nilai final konflik pengukuran multi-perangkat |
| **WEB-06** | `/peta` | `StuntingMapPage` | `DashboardLayout` | Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten | `FR-06` Visualisasi WebGIS Persebaran Stunting | `US-06` Melihat peta sebaran agregat posyandu & anomali koordinat |
| **WEB-07** | `/zona-prioritas` | `PriorityZonePage` | `DashboardLayout` | Dinas Kesehatan Kabupaten (Kelola & Jalankan Ulang), Kepala Puskesmas (Hanya Baca), Bidan/Koordinator (Hanya Baca) | `FR-07` Analisis Spasial Buffer Zona Prioritas PostGIS | `US-07` Menganalisis poligon buffer & peringkat zona prioritas |
| **WEB-08** | `/dapur-mbg` | `MbgCandidatePage` | `DashboardLayout` | Dinas Kesehatan Kabupaten | `FR-08` Pemeringkatan Kandidat Dapur MBG Aktif | `US-08` Menentukan kandidat dapur MBG terdekat dari zona prioritas |
| **WEB-09** | `/rekap-wilayah` | `RegionalRecapPage` | `DashboardLayout` | Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten | `FR-09` Rekapitulasi Laporan Wilayah & Ekspor | `US-09` Mengunduh rekapitulasi agregat per desa/posyandu |
| **WEB-10** | `/admin/pengguna` | `UserManagementPage` | `DashboardLayout` | Administrator Sistem | `FR-10` Manajemen Akun, 5 Peran Baku & Token | `US-10` Mengelola akun pengguna dan mencabut sesi/token |
| **WEB-11** | `/admin/wilayah` | `WilayahManagementPage` | `DashboardLayout` | Administrator Sistem | `FR-11` Pengelolaan Master Wilayah & Posyandu | `US-11` Mengelola referensi kecamatan, puskesmas, desa, dan posyandu |
| **WEB-12** | `/admin/radius` | `ZoneRadiusSettingPage` | `DashboardLayout` | Administrator Sistem | `FR-12` Konfigurasi Parameter Radius Buffer Global | `US-12` Mengatur radius bawaan analisis buffer PostGIS (default 2.000 m) |
| **WEB-13** | `/admin/audit` | `AuditLogPage` | `DashboardLayout` | Administrator Sistem | `FR-13` Pemantauan Jejak Audit Sistem | `US-13` Memeriksa catatan `audit_logs` keamanan dan operasional |

### 4.2 Rute Pendukung & Verifikasi Integritas Rute
- **Rute Root (`/`):** Dialihkan (*redirect*) ke `/dashboard` jika terautentikasi, atau `/login` jika belum terautentikasi.
- **Rute Penolakan (`/403`):** Merender `UnauthorizedState` di dalam `DashboardLayout`.
- **Rute Fallback (`*`):** Mengarahkan jalur tidak dikenal ke `/dashboard` (bagi pengguna terautentikasi) atau `/login`.
- **Verifikasi Kepatuhan:** Seluruh 13 layar (`WEB-01` s.d. `WEB-13`) terpetakan satu-ke-satu, bebas duplikasi URL, setiap rute terikat ke komponen halaman konkret, dan seluruh rute terproteksi memiliki aturan akses eksplisit melalui kombinasi `ProtectedRoute` dan `RoleGuard`.

---

## 5. Role-Based Access

### 5.1 Lima Peran Baku Sistem
1. **Kader Posyandu:** Petugas pencatatan lapangan yang beroperasi menggunakan **aplikasi mobile Flutter Offline-First**. Secara bawaan tidak diberikan akses ke WebGIS Dashboard kecuali ditetapkan secara eksplisit pada PRD final.
2. **Bidan/Koordinator:** Pelaksana verifikasi klinis pengukuran, tinjauan duplikasi NIK (*blind index*), dan penetapan keputusan final konflik sinkronisasi pada wilayah puskesmas/desa binaannya.
3. **Kepala Puskesmas:** Pemantau kinerja penimbangan, status gizi, konflik, peta, dan zona prioritas dalam batas wilayah kerja puskesmasnya (bersifat *read-only* terhadap tindakan verifikasi klinis/resolusi konflik dan kalibrasi radius kabupaten).
4. **Dinas Kesehatan Kabupaten:** Pengambil keputusan strategis tingkat kabupaten dengan akses lintas wilayah kerja, kalibrasi/eksekusi ulang analisis zona prioritas, serta akses eksklusif ke pemeringkatan **Kandidat Dapur MBG**.
5. **Administrator Sistem:** Pengelola teknis akun pengguna, penugasan wilayah (`user_wilayah_assignments`), master wilayah/posyandu, parameter radius sistem, dan pemantauan `audit_logs`. **Tidak memiliki akses otomatis terhadap data klinis individu balita maupun peta klinis** demi kepatuhan privasi kesehatan.

### 5.2 Matriks Kontrol Akses Rute

Keterangan nilai:
- **Allow:** Akses penuh sesuai cakupan peran.
- **Deny:** Akses ditolak (UX menampilkan `UnauthorizedState` HTTP 403; backend mengembalikan `HTTP 403 Forbidden`).
- **Conditional:** Akses diberikan dengan pembatasan tertentu (cakupan wilayah `user_wilayah_assignments`, mode *read-only*, atau syarat khusus PRD).

| Route | Screen ID | Kader Posyandu | Bidan/Koordinator | Kepala Puskesmas | Dinas Kesehatan Kabupaten | Administrator Sistem |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/login` | WEB-01 | Conditional¹ | Allow | Allow | Allow | Allow |
| `/dashboard` | WEB-02 | Deny² | Conditional³ | Conditional³ | Allow | Conditional⁴ |
| `/monitoring` | WEB-03 | Deny | Conditional³ | Conditional³ | Allow | Deny |
| `/balita` | WEB-04 | Deny | Conditional⁵ | Conditional⁶ | Conditional⁶ | Deny⁷ |
| `/konflik` | WEB-05 | Deny | Conditional⁵ | Conditional⁶ | Conditional⁶ | Deny |
| `/peta` | WEB-06 | Deny | Conditional³ | Conditional³ | Allow | Deny |
| `/zona-prioritas` | WEB-07 | Deny | Conditional⁶ | Conditional⁶ | Allow | Deny |
| `/dapur-mbg` | WEB-08 | Deny | Deny | Deny | Allow | Deny |
| `/rekap-wilayah` | WEB-09 | Deny | Conditional³ | Conditional³ | Allow | Deny |
| `/admin/pengguna` | WEB-10 | Deny | Deny | Deny | Deny | Allow |
| `/admin/wilayah` | WEB-11 | Deny | Deny | Deny | Deny | Allow |
| `/admin/radius` | WEB-12 | Deny | Deny | Deny | Deny | Allow |
| `/admin/audit` | WEB-13 | Deny | Deny | Deny | Deny | Allow |

**Penjelasan Kondisi (*Conditional Rules*):**
1. **Conditional¹ (`/login` — Kader Posyandu):** Form login dapat dibuka, namun jika kredensial Kader Posyandu dikirim ke WebGIS Dashboard, backend menolak sesi web (`HTTP 403`) dan UI menampilkan pesan panduan bahwa pencatatan Kader dilaksanakan melalui aplikasi mobile Flutter Offline-First.
2. **Deny² (Dashboard Web — Kader Posyandu):** Kader menggunakan platform mobile; akses web hanya dibuka apabila PRD final secara eksplisit menambahkan modul web khusus kader.
3. **Conditional³ (Cakupan Wilayah):** Data yang ditampilkan dibatasi oleh backend sesuai entitas `user_wilayah_assignments` (wilayah puskesmas/posyandu binaan).
4. **Conditional⁴ (`/dashboard` — Administrator Sistem):** Hanya menampilkan ringkasan statistik administratif (jumlah akun, wilayah, posyandu, radius sistem) tanpa metrik klinis individu balita.
5. **Conditional⁵ (`/balita` & `/konflik` — Bidan/Koordinator):** Diizinkan membaca dan mengeksekusi aksi tulis (verifikasi pengukuran, tinjauan duplikasi NIK, resolusi konflik) terbatas pada wilayah kerjanya.
6. **Conditional⁶ (Mode *Read-Only*):** Diizinkan melihat data sesuai cakupan wilayah tanpa tombol mutasi (verifikasi/resolusi konflik/eksekusi ulang zona disembunyikan di UI dan ditolak `403` oleh backend).
7. **Deny⁷ (`/balita` — Administrator Sistem):** Penegakan prinsip pemisahan tugas (*separation of duties*); percobaan akses langsung ke endpoint `/balita` ditolak `HTTP 403` oleh backend dan dicatat pada `audit_logs`.

> **Penegasan Keamanan:** Penyembunyian menu dan `RoleGuard` pada React semata-mata untuk pengalaman pengguna (UX). Otorisasi dan isolasi data wilayah wajib ditegakkan secara otoritatif pada middleware, Gate/Policy Laravel, dan query terfilter di PostgreSQL.

---

## 6. Reusable Components

### 6.1 Komponen Antarmuka Inti

| Nama Komponen | Fungsi | Props Utama | State Internal | Layar Pengguna | Ketergantungan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`AppSidebar`** | Navigasi utama kiri responsif (drawer pada layar kecil), menampilkan menu terfilter peran dan lencana jumlah konflik menunggu. | `role`, `pendingConflictsCount`, `isOpen`, `onClose`, `onLogout` | Tidak ada (dikendalikan layout) | WEB-02 s.d. WEB-13 | `react-router-dom`, `lucide-react`, `constants/navigation.js` |
| **`AppTopbar`** | Bilah header tetap (`72px`) menampilkan judul halaman, subjudul, tombol menu mobile, dan indikator cakupan wilayah aktif. | `title`, `subtitle`, `user`, `onOpenMenu` | Tidak ada | WEB-02 s.d. WEB-13 | `lucide-react`, `useAuth` |
| **`PageHeader`** | Header area konten untuk aksi tingkat halaman (ekspor CSV, tambah data, segarkan) dengan konsistensi spasi. | `title`, `description`, `actions` | Tidak ada | WEB-02 s.d. WEB-13 | Tailwind CSS |
| **`KPICard`** | Menampilkan satu metrik kunci (`tabular-nums`), ikon semantik, persentase/delta, dan tautan aksi opsional. | `label`, `value`, `subtext`, `icon`, `tone`, `onAction` | Tidak ada | WEB-02, WEB-03, WEB-09, WEB-10 | `lucide-react` |
| **`StatusBadge`** | Menampilkan status klinis, prioritas zona, konflik, atau status akun dengan kombinasi warna kontras + teks eksplisit (tidak mengandalkan warna saja). | `variant` (`primary`/`success`/`warning`/`danger`/`info`/`neutral`), `label`, `icon` | Tidak ada | WEB-02 s.d. WEB-13 | `constants/statusMaps.js` |
| **`DataTable`** | Tabel data responsif dengan dukungan *horizontal scroll*, status kosong terintegrasi, seleksi baris, dan baris footer total. | `columns`, `rows`, `keyField`, `selectedRowId`, `onRowClick`, `footerRow`, `emptyConfig` | `sortField`, `sortDirection` | WEB-02, WEB-03, WEB-04, WEB-09, WEB-10, WEB-11, WEB-13 | `EmptyState` |
| **`FilterPanel`** | Panel penyaring berjenjang (Kecamatan, Puskesmas, Posyandu, Periode) dengan *cascading reset* dan slot aksi tambahan. | `filters`, `options`, `onChange`, `onReset`, `showPosyandu`, `showPeriode`, `extraActions` | Tidak ada (*controlled component*) | WEB-02, WEB-03, WEB-04, WEB-06, WEB-09 | `lucide-react` |
| **`LoadingState`** | Menampilkan *spinner* dan pesan proses pemuatan yang seragam saat permintaan API sedang berlangsung. | `message`, `minHeight` | Tidak ada | WEB-01 s.d. WEB-13 | `lucide-react` |
| **`EmptyState`** | Menampilkan kondisi data kosong yang informatif beserta tombol pemulihan (mis. atur ulang filter). | `title`, `description`, `actionLabel`, `onAction` | Tidak ada | WEB-03 s.d. WEB-13 | `lucide-react` |
| **`ErrorState`** | Menampilkan pesan kesalahan aman Bahasa Indonesia dengan tombol muat ulang saat permintaan API gagal. | `title`, `message`, `onRetry` | Tidak ada | WEB-02 s.d. WEB-13 | `lucide-react` |
| **`UnauthorizedState`** | Menampilkan halaman penolakan akses `HTTP 403 Forbidden`, peran aktif, penjelasan kebijakan privasi, dan tombol kembali ke Dasbor. | `title`, `description`, `roleName`, `policyNote` | Tidak ada | WEB-03 s.d. WEB-13, `/403` | `react-router-dom`, `lucide-react` |
| **`ConfirmDialog`** | Modal konfirmasi untuk aksi berdampak tinggi (nonaktifkan akun + pencabutan token Sanctum, penetapan resolusi konflik). | `isOpen`, `title`, `message`, `confirmLabel`, `tone`, `isLoading`, `onConfirm`, `onCancel` | Tidak ada | WEB-05, WEB-10, WEB-12 | `lucide-react` |
| **`ToastNotification`** | Umpan balik singkat non-blocking di pojok layar untuk hasil aksi sukses, peringatan, atau gagal. | `toasts`, `onDismiss` | Timer *auto-dismiss* | WEB-01 s.d. WEB-13 | `ToastContext`, `lucide-react` |
| **`ProtectedRoute`** | Penjaga rute yang memastikan sesi autentikasi valid sebelum merender layout; mengalihkan ke `/login` saat `unauthenticated` atau `session_expired`. | `children` / `<Outlet />` | Membaca `status` dari `AuthContext` | WEB-02 s.d. WEB-13 | `react-router-dom`, `useAuth`, `LoadingState` |

### 6.2 Komponen WebGIS

| Nama Komponen | Fungsi | Props Utama | State Internal | Layar Pengguna | Ketergantungan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`MapContainer`** | Menginisialisasi kanvas peta Leaflet (SRID 4326 / WGS84), ubin dasar OpenStreetMap, kontrol zoom/reset kustom, penanda privasi, dan peringatan *tile offline*. | `center`, `zoom`, `heightClass`, `boundsPoints`, `children` | `tileError` (`boolean`) | WEB-02, WEB-06, WEB-07, WEB-08, WEB-11 | `leaflet` (dan `react-leaflet` v5 opsional), `lib/leafletConfig.js` |
| **`PosyanduMarker`** | Merender titik agregat tingkat Posyandu dengan warna prioritas, radius proporsional jumlah kasus stunting, tooltip ringkas, dan indikator anomali koordinat. | `posyandu`, `isSelected`, `showAnomalyRing`, `onSelect` | Tidak ada | WEB-02, WEB-06, WEB-11 | `leaflet`, `utils/formatters.js` |
| **`BufferLayer`** | Merender poligon GeoJSON batas wilayah (`wilayah`), poligon buffer PostGIS (`zone_analysis`), serta garis lurus `ST_Distance` dan radius layanan 6 km Dapur MBG. | `wilayahGeoJson`, `zoneBuffers`, `mbgOverlay`, `selectedId`, `onSelectZone`, `onSelectMbg` | Tidak ada | WEB-02, WEB-06, WEB-07, WEB-08 | `leaflet`, `lib/leafletConfig.js` |
| **`MapLegend`** | Menampilkan legenda warna tingkat prioritas (`Tinggi`, `Sedang`, `Rendah`, `0 Kasus`), simbol anomali, dan pernyataan kepatuhan privasi spasial. | `items`, `showMbgLegend`, `sridLabel` | Tidak ada | WEB-06, WEB-07, WEB-08 | `lucide-react` |
| **`MapFilterPanel`** | Menyediakan kontrol *checkbox* untuk menyalakan/mematikan lapisan peta (`boundaries`, `markers`, `heatmap`, `anomalies`) beserta jumlah anomali terdeteksi. | `layers`, `anomalyCount`, `onToggleLayer` | Tidak ada | WEB-06 | `lucide-react` |
| **`ZoneDetailPanel`** | Panel samping yang menampilkan rincian statistik Posyandu atau Zona Prioritas terpilih (prevalensi HAZ, kasus dalam buffer, skor prioritas, tautan ke Dapur MBG). | `selectedEntity`, `mode` (`posyandu` / `zone`), `canViewMbg`, `onNavigateMbg` | Tidak ada | WEB-06, WEB-07 | `StatusBadge`, `utils/formatters.js` |
| **`PriorityTable`** | Tabel peringkat zona prioritas hasil `zone_analysis` yang tersinkronisasi dua arah dengan seleksi poligon pada `MapContainer`. | `zones`, `selectedZoneId`, `onSelectZone` | Tidak ada | WEB-02, WEB-07 | `DataTable`, `StatusBadge` |

---

## 7. State Management

Frontend menggunakan pendekatan manajemen *state* sederhana berbasis **React Context, Custom Hooks, dan Local Component State**. Penambahan pustaka besar seperti Redux, MobX, atau Zustand tidak diperlukan karena sebagian besar data bersifat *server-driven* per halaman dengan kompleksitas *client-side mutation* yang terbatas.

### 7.1 Pemetaan Kategori State dan Penyimpanannya

| Kategori State | Lokasi Penyimpanan | Lingkup | Kebijakan Persistensi & Keamanan |
| :--- | :--- | :--- | :--- |
| **Authentication (`status`, `isAuthenticated`)** | `AuthContext` | Global | Disimpan di memori React (*in-memory*). Sesi persisten ditangani oleh **HTTP-Only Cookie Laravel Sanctum**, bukan `localStorage` atau `sessionStorage`. |
| **User Profile (`id`, `nama`, `email`)** | `AuthContext` | Global | Diambil ulang dari endpoint `/api/auth/me` saat inisialisasi aplikasi (*bootstrap*). |
| **Role (`role`, `permissions`)** | `AuthContext` | Global | Diturunkan secara deterministik dari profil pengguna backend menggunakan `constants/roles.js`. |
| **Wilayah Kerja (`wilayah`, `wilayahId`)** | `AuthContext` | Global | Berasal dari `user_wilayah_assignments` pada respons profil; menentukan cakupan bawaan filter. |
| **Filter Dashboard (`wilayah`, `puskesmas`, `posyandu`, `periode`)** | `useDashboardFilters` / URL `searchParams` | Per Halaman | Dapat disinkronkan dengan *query string* URL agar filter tetap terjaga saat navigasi antar layar terkait (mis. `WEB-07` ke `WEB-08`). |
| **Data Monitoring & Tabel (`items`, `summary`, `totals`)** | `useAsyncData` (Local Hook State) | Per Halaman | Dimuat sesuai perubahan filter/peran dan dibersihkan otomatis saat komponen *unmount*. |
| **Data WebGIS (`wilayahGeoJson`, `markers`, `zones`, `layers`, `selectedId`)** | Local Component State pada halaman WebGIS | Per Halaman | *Toggle* lapisan dan entitas terpilih dikelola lokal agar tidak memicu *re-render* global. |
| **Loading & Error (`loading`, `error`, `isForbidden`)** | `useAsyncData` + Local Submit State | Per Permintaan | Menjamin setiap pemanggilan API memiliki siklus `idle -> loading -> success/error/empty/403/401`. |

---

## 8. API Integration

### 8.1 Konfigurasi Lingkungan dan Klien HTTP
Seluruh permintaan HTTP membaca alamat dasar API melalui variabel lingkungan publik Vite:

```js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
```

**Aturan Keamanan Konfigurasi:**
- File `.env.example` hanya mencantumkan `VITE_API_BASE_URL=""`.
- Dilarang keras menempatkan `APP_KEY` Laravel, kredensial basis data, kunci enkripsi NIK, atau token Sanctum statis ke dalam variabel `VITE_*`.
- Seluruh permintaan ke Laravel menggunakan `credentials: 'include'`, header `Accept: application/json`, `X-Requested-With: XMLHttpRequest`, serta menyertakan header `X-XSRF-TOKEN` dari cookie `XSRF-TOKEN` pada metode mutasi (`POST`, `PUT`, `PATCH`, `DELETE`).

### 8.2 Spesifikasi Layanan API (`src/services/`)

> **Status Endpoint:** Endpoint `/sanctum/csrf-cookie` merupakan standar resmi Laravel Sanctum. Seluruh path `/api/...` lainnya bertanda **[Usulan]** karena dokumen spesifikasi kontrak API backend belum tersedia di repositori; penamaan akhir wajib mengikuti dokumentasi kontrak API Laravel.

#### 1. `authService` (`services/auth/authService.js`)
- **Tanggung Jawab:** Menginisialisasi proteksi CSRF Sanctum, autentikasi pengguna web, pembacaan sesi aktif, dan pengakhiran sesi (*logout*).
- **Endpoint & Method:**
  - `GET /sanctum/csrf-cookie` **[Standar Sanctum]**
  - `POST /api/auth/login` **[Usulan]**
  - `GET /api/auth/me` **[Usulan]**
  - `POST /api/auth/logout` **[Usulan]**
- **Input:** `{ email, password }` untuk login; cookie sesi untuk `/me` dan `/logout`.
- **Output:** `{ user: { id, nama, email, role, wilayah, wilayah_id, status } }`.
- **Error Handling:** `401` (kredensial salah/sesi habis), `403` (akun nonaktif atau peran Kader Posyandu diarahkan ke aplikasi mobile), `422` (validasi format email/sandi), `0` (jaringan terputus).
- **Hak Akses:** Publik untuk login; terautentikasi untuk `/me` dan `/logout`.

#### 2. `monitoringService` (`services/monitoring/monitoringService.js`)
- **Tanggung Jawab:** Mengambil ringkasan KPI dasbor, log sinkronisasi terbaru (`sync_logs`), dan distribusi agregat indeks WHO LMS (`HAZ`, `WAZ`, `WHZ`) terpisah.
- **Endpoint & Method:**
  - `GET /api/dashboard/ringkasan` **[Usulan]**
  - `GET /api/monitoring/status-gizi` **[Usulan]**
- **Input:** Query params `{ wilayah_id?, puskesmas_id?, posyandu_id?, periode? }`.
- **Output:** Agregat KPI, blok terpisah `haz`/`waz`/`whz` beserta versi `who_lms_references`, daftar agregat per posyandu, dan ringkasan `sync_logs`.
- **Error Handling:** `401` (redirect login), `403` (tampilan 403 bila peran tidak berwenang), `500`/network error (`ErrorState` + retry), data kosong (`EmptyState`).
- **Hak Akses:** Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten (terfilter wilayah); Administrator Sistem hanya menerima blok statistik administratif pada `/dashboard/ringkasan` dan ditolak `403` pada `/monitoring/status-gizi`.

#### 3. `balitaService` (`services/monitoring/balitaService.js`)
- **Tanggung Jawab:** Mengambil daftar & detail profil balita terotorisasi (NIK tersamar), riwayat `antropometri`, verifikasi pengukuran, serta tinjauan kandidat duplikasi NIK berbasis *blind index*.
- **Endpoint & Method:**
  - `GET /api/balita` **[Usulan]**
  - `GET /api/balita/{id}` **[Usulan]**
  - `POST /api/balita/{id}/verifikasi` **[Usulan]**
  - `GET /api/balita/duplikasi` **[Usulan]**
  - `POST /api/balita/duplikasi/{duplicateId}/putusan` **[Usulan]**
- **Input:** Query filter/pencarian untuk `GET`; `{ keputusan }` untuk putusan duplikasi.
- **Output:** Objek balita dengan `nik_masked`, hasil Z-Score backend (`haz`, `waz`, `whz`), riwayat pengukuran 6 bulan, dan daftar pasangan kandidat duplikasi *blind index*.
- **Error Handling:** `403` eksplisit bagi Administrator Sistem dan aksi mutasi non-Bidan, `404` bila balita di luar cakupan wilayah, `422` bila payload putusan tidak valid.
- **Hak Akses:** Baca untuk Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten sesuai wilayah; aksi verifikasi & putusan duplikasi khusus **Bidan/Koordinator**; **Administrator Sistem ditolak (`403`)**.

#### 4. `conflictService` (`services/monitoring/conflictService.js`)
- **Tanggung Jawab:** Memuat antrean konflik pengukuran lintas perangkat offline dan mengirim penetapan nilai final beserta alasan klinis ke tabel `measurement_revisions`.
- **Endpoint & Method:**
  - `GET /api/konflik-pengukuran` **[Usulan]**
  - `POST /api/konflik-pengukuran/{id}/selesaikan` **[Usulan]**
- **Input:** `{ pilihan_versi, alasan_klinis }` untuk resolusi.
- **Output:** Daftar konflik beserta perbandingan versi lama vs versi baru (lengkap dengan Z-Score backend), `pending_count`, dan log `measurement_revisions`.
- **Error Handling:** `422` (alasan klinis kosong/terlalu pendek), `403` (non-Bidan mencoba menyelesaikan konflik), `409` (konflik telah diselesaikan pengguna lain).
- **Hak Akses:** Baca untuk Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten; aksi resolusi eksklusif **Bidan/Koordinator**.

#### 5. `spatialService` (`services/spatial/spatialService.js`)
- **Tanggung Jawab:** Mengambil GeoJSON batas wilayah, marker agregat Posyandu, anomali koordinat, poligon buffer `zone_analysis` dari PostGIS, serta memicu eksekusi ulang analisis zona dan pembaruan radius default.
- **Endpoint & Method:**
  - `GET /api/gis/persebaran-stunting` **[Usulan]**
  - `GET /api/gis/zona-prioritas` **[Usulan]**
  - `POST /api/gis/zona-prioritas/jalankan-ulang` **[Usulan]**
  - `PUT /api/administrasi/radius-zona` **[Usulan]**
- **Input:** Filter wilayah/periode untuk `GET`; `{ radius_meters }` (`500`–`10000`) untuk eksekusi ulang dan pengaturan radius.
- **Output:** Koleksi GeoJSON `SRID 4326`, array agregat Posyandu (tanpa koordinat rumah balita), poligon buffer PostGIS, dan peringkat zona prioritas.
- **Error Handling:** `422` (radius di luar rentang), `403` (non-Dinkes menjalankan ulang zona atau non-Admin mengubah radius global), `503`/timeout (lapisan spasial gagal dimuat).
- **Hak Akses:** Baca peta & zona untuk Bidan/Koordinator, Kepala Puskesmas, Dinas Kesehatan Kabupaten; eksekusi ulang zona eksklusif **Dinas Kesehatan Kabupaten**; pengaturan radius global eksklusif **Administrator Sistem**.

#### 6. `mbgService` (`services/spatial/mbgService.js`)
- **Tanggung Jawab:** Mengambil daftar kandidat `dapur_mbg` berstatus aktif yang diurutkan berdasarkan jarak garis lurus PostGIS (`ST_Distance`) dari pusat zona prioritas terpilih.
- **Endpoint & Method:**
  - `GET /api/dapur-mbg/kandidat` **[Usulan]**
- **Input:** Query `{ zone_posyandu_id }`.
- **Output:** Detail zona acuan, radius layanan (mis. `6.000 m`), dan daftar dapur MBG aktif beserta jarak dalam meter/km serta sisa kapasitas porsi harian.
- **Error Handling:** `403` untuk seluruh peran selain Dinas Kesehatan Kabupaten; `EmptyState` jika tidak ada dapur aktif dalam cakupan.
- **Hak Akses:** Eksklusif **Dinas Kesehatan Kabupaten**.

#### 7. `wilayahService` (`services/administration/wilayahService.js`)
- **Tanggung Jawab:** Menyediakan referensi dropdown filter wilayah, laporan rekapitulasi tabular (per Posyandu atau per Desa/Kelurahan), dan pengelolaan master `wilayah` & `posyandu`.
- **Endpoint & Method:**
  - `GET /api/referensi/filter` **[Usulan]**
  - `GET /api/rekapitulasi/wilayah` **[Usulan]**
  - `GET /api/administrasi/wilayah` **[Usulan]**
  - `POST /api/administrasi/wilayah` & `PUT /api/administrasi/wilayah/{id}` **[Usulan]**
- **Input:** `{ level: 'posyandu' | 'desa', wilayah_id?, puskesmas_id?, periode? }` untuk rekapitulasi; payload master wilayah/posyandu untuk mutasi Admin.
- **Output:** Baris rekapitulasi agregat beserta ringkasan total, atau daftar master kecamatan/puskesmas/desa/posyandu beserta geometri SRID 4326.
- **Error Handling:** `403`, `422`, dan penanganan data kosong pada laporan rekapitulasi.
- **Hak Akses:** Referensi filter untuk semua pengguna web terautentikasi; rekapitulasi wilayah untuk Bidan, Kepala Puskesmas, dan Dinas Kesehatan Kabupaten; pengelolaan master wilayah eksklusif **Administrator Sistem**.

#### 8. `userService` (`services/administration/userService.js`)
- **Tanggung Jawab:** Mengelola entitas `users`, penugasan `roles` (5 peran baku), `user_wilayah_assignments`, serta aktivasi/penonaktifan akun disertai pencabutan token Laravel Sanctum.
- **Endpoint & Method:**
  - `GET /api/administrasi/pengguna` **[Usulan]**
  - `POST /api/administrasi/pengguna` **[Usulan]**
  - `PUT /api/administrasi/pengguna/{id}` **[Usulan]**
  - `PATCH /api/administrasi/pengguna/{id}/toggle-status` **[Usulan]**
- **Input:** `{ nama, email, role, wilayah_id, ... }`.
- **Output:** Daftar akun pengguna atau entitas akun yang baru diperbarui.
- **Error Handling:** `403` bagi non-Administrator Sistem, `422` (email duplikat atau peran di luar 5 peran baku).
- **Hak Akses:** Eksklusif **Administrator Sistem**.

#### 9. `auditService` (`services/administration/auditService.js`)
- **Tanggung Jawab:** Mengambil catatan `audit_logs` yang tidak dapat diubah (*immutable*) terkait perubahan akun, verifikasi klinis, resolusi konflik, perubahan radius, dan upaya akses `403`.
- **Endpoint & Method:**
  - `GET /api/administrasi/audit-logs` **[Usulan]**
- **Input:** Query `{ entitas?, status?, tanggal_mulai?, tanggal_selesai?, page? }`.
- **Output:** Daftar catatan audit lengkap dengan stempel waktu WIB, aktor, peran, entitas target, deskripsi aksi, dan status hasil.
- **Error Handling:** `403` bagi non-Administrator Sistem, `500`/network error.
- **Hak Akses:** Eksklusif **Administrator Sistem**.

---

## 9. WebGIS Integration

Modul WebGIS dirancang untuk menyajikan wawasan epidemiologi spasial yang cepat, akurat, dan patuh terhadap kerahasiaan data pasien.

### 9.1 Komponen Fungsional Peta
1. **Base Map (`MapContainer`):** Menggunakan ubin *tile* OpenStreetMap (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) pada sistem koordinat **WGS84 (`SRID 4326`)** dengan kontrol *zoom in*, *zoom out*, dan *reset view* kustom. Apabila koneksi ke server ubin terganggu, peta menampilkan banner peringatan non-blocking sementara lapisan vektor GeoJSON tetap dapat diinteraksikan.
2. **Posyandu Markers (`PosyanduMarker`):** Menampilkan `L.circleMarker` pada koordinat resmi unit Posyandu. Ukuran dan warna marker merepresentasikan beban kasus dan tingkat prioritas (`Tinggi` `#DC2626`, `Sedang` `#D97706`, `Rendah` `#16A34A`, `0 Kasus` `#64748B`).
3. **Spatial Buffer Layer (`BufferLayer`):** Merender langsung geometri `GeoJSON Polygon` hasil kueri `ST_Buffer` / `ST_DWithin` dari PostGIS. Saat radius dikalibrasi oleh Dinas Kesehatan Kabupaten pada `WEB-07`, frontend mengirim permintaan ke backend dan merender poligon baru yang dikembalikan server.
4. **Aggregated Case Layer & Anomali (`MapFilterPanel`):** Menyediakan lapisan opsional *heatmap* intensitas stunting (berbasis lingkaran agregat Posyandu) serta penanda cincin putus-putus warna peringatan untuk Posyandu dengan deteksi anomali koordinat GPS.
5. **Visualisasi Kandidat Dapur MBG (`WEB-08`):** Merender titik pusat zona prioritas, lingkaran batas layanan 6 km, garis lurus (`L.polyline`) berdasarkan hasil `ST_Distance` PostGIS ke setiap Dapur MBG aktif, dan marker peringkat bernomor (`#1`, `#2`, dst.).
6. **Legend (`MapLegend`), Filter (`FilterPanel` + `MapFilterPanel`), dan Zone Detail (`ZoneDetailPanel`):** Tersinkronisasi dua arah; mengklik poligon zona atau marker Posyandu langsung memperbarui panel detail di sisi kanan dan menyorot baris terkait pada `PriorityTable`.

### 9.2 Aturan Kepatuhan Spasial & Privasi
- **Sumber Tunggal PostGIS:** Frontend dilarang menghitung poligon buffer resmi atau jarak geodesik resmi sebagai sumber kebenaran; seluruh angka jarak, skor prioritas, dan poligon buffer wajib berasal dari respons API PostGIS.
- **Perlindungan Koordinat Individu:** Peta WebGIS dilarang menampilkan titik lokasi rumah balita, nama balita, ataupun NIK pada tooltip/popup peta. Seluruh titik yang dipetakan adalah agregasi fasilitas Posyandu, batas administratif wilayah, dan lokasi unit Dapur MBG aktif.

---

## 10. Dependensi

Hasil audit dependensi ini menyederhanakan daftar paket frontend **React + Vite + Tailwind CSS + Leaflet** agar proyek ringan, bebas tumpang tindih fungsi, mudah dipelajari, dan mudah dipelihara. Seluruh paket utilitas yang sudah dapat ditangani secara natif oleh **React Hooks** atau **Browser API** (seperti `fetch`, `AbortController`, `Intl.NumberFormat`, `URLSearchParams`, dan `Blob`) tidak memerlukan pustaka tambahan.

### 10.1 Daftar Dependensi Final Hasil Audit

Total dependensi frontend WebGIS yang dipertahankan adalah **10 paket** (**6 `dependencies`** runtime + **4 `devDependencies`** tooling build):

| Paket | Fungsi | Kategori | Alasan | Status |
| :--- | :--- | :--- | :--- | :--- |
| `react` (`^19.0.1`) | Pustaka inti antarmuka berbasis Functional Components, Hooks, dan Context. | `dependencies` | Fondasi utama seluruh komponen UI, *state* lokal, dan `AuthContext`. | **Inti (Wajib)** |
| `react-dom` (`^19.0.1`) | Renderer React ke DOM peramban (*browser*). | `dependencies` | Wajib untuk *mounting* aplikasi SPA React ke elemen `#root`. | **Inti (Wajib)** |
| `react-router-dom` (`^7.18.8`) | Pengelolaan *client-side routing*, nested layout (`Outlet`), dan navigasi terproteksi (`WEB-01`–`WEB-13`). | `dependencies` | Diperlukan untuk 13 rute halaman, *query string* filter, serta `ProtectedRoute`/`RoleGuard`. | **Inti (Wajib)** |
| `lucide-react` (`^0.546.0`) | Pustaka ikon SVG tunggal bergaya garis bersih (*tree-shakeable*). | `dependencies` | Menyediakan ikon konsisten untuk navigasi, KPI, status, dan kontrol peta tanpa menggandakan pustaka ikon. | **Inti (Wajib)** |
| `leaflet` (`^1.9.4`) | Mesin pemetaan WebGIS sumber terbuka (SRID 4326, GeoJSON, marker, polyline, ubin OSM). | `dependencies` | Inti visualisasi peta persebaran stunting, poligon buffer PostGIS, dan jarak garis lurus Dapur MBG. | **Inti (Wajib)** |
| `react-leaflet` (`v5.x`, `>=5.0.0`) | Pembungkus komponen deklaratif React untuk peta dan lapisan Leaflet. | `dependencies` | Menyederhanakan komposisi deklaratif komponen peta (`MapContainer`, `GeoJSON`, `CircleMarker`, `Polyline`) dan resmi kompatibel dengan React 19 + Leaflet `^1.9.x` (ESM murni). | **Inti WebGIS** |
| `vite` (`^8.3.0`) | Server pengembangan ESM dan *production bundler*. | `devDependencies` | Tooling build inti sesuai arsitektur React + Vite dengan waktu muat dan kompilasi cepat. | **Inti (Wajib)** |
| `@vitejs/plugin-react` (`^6.1.1`) | Plugin resmi Vite untuk kompilasi JSX dan optimasi React. | `devDependencies` | Diperlukan oleh Vite agar sintaks `.jsx` React dapat dikompilasi dan dibundel secara resmi. | **Konfigurasi Tooling (Wajib)** |
| `tailwindcss` (`^4.3.3`) | Kerangka kerja CSS *utility-first* untuk menerapkan token Design System kesehatan. | `devDependencies` | Sistem styling tunggal tanpa pustaka komponen UI eksternal yang berat. | **Inti (Wajib)** |
| `@tailwindcss/vite` (`^4.3.3`) | Plugin integrasi resmi Tailwind CSS v4 dengan Vite. | `devDependencies` | Konfigurasi minimal resmi Tailwind CSS v4 di Vite; menghilangkan kebutuhan paket `postcss` dan `autoprefixer` terpisah. | **Konfigurasi Tooling (Wajib)** |

> **Catatan Verifikasi Versi:** Versi `react`, `react-dom`, `react-router-dom`, `lucide-react`, `leaflet`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, dan `@tailwindcss/vite` diverifikasi langsung dari berkas `package.json` proyek saat ini. Kompatibilitas `react-leaflet` `v5.x` (`>=5.0.0`) terhadap React 19 dan Leaflet `^1.9.x` diverifikasi melalui dokumentasi resmi React-Leaflet v5 (format ES Modules penuh; tidak lagi menggunakan prop v4 seperti `whenCreated` atau `MapConsumer`).

### 10.2 Analisis Alternatif Tanpa Library (Pemanfaatan Native API & React Hooks)

| Kebutuhan Fungsional | Solusi Tanpa Library Tambahan | Pustaka yang Dihindari |
| :--- | :--- | :--- |
| **HTTP Client & Timeout** | Browser `fetch` API + `AbortController` + `URLSearchParams` (dikelola di `httpClient.js`). | `axios`, `ky`, `got` |
| **State Management Global** | React `Context` + `useState` / `useReducer` / Custom Hooks (`useAuth`, `useAsyncData`). | `redux`, `@reduxjs/toolkit`, `zustand`, `mobx` |
| **Validasi Formulir** | Fungsi murni JavaScript pada `src/utils/validators.js` + validasi atribut HTML5. | `formik`, `yup`, `zod` *(tidak wajib untuk skala form saat ini)* |
| **Format Angka, Persentase & Tanggal** | `Intl.NumberFormat('id-ID')` dan `Date` API pada `src/utils/formatters.js`. | `moment`, `dayjs`, `date-fns`, `numeral` |
| **Utilitas Array / Objek** | ES2022+ natif (`Array.prototype.map/filter/reduce`, `Map`, `Set`, `Object.entries`). | `lodash`, `ramda`, `underscore` |
| **Ekspor Laporan CSV** | Browser `Blob` + `URL.createObjectURL` pada `src/utils/csvExport.js`. | `papaparse`, `file-saver`, `xlsx` |
| **Pembungkus Leaflet Alternatif** | Jika tim memilih tidak memasang `react-leaflet` v5, `leaflet` (`^1.9.4`) dapat diintegrasikan langsung menggunakan `useRef` dan `useEffect` (seperti pada implementasi pratinjau `LeafletMap.jsx`). | Pustaka peta tambahan (`mapbox-gl`, `ol`, `google-maps`) |

### 10.3 Audit Paket yang Dihapus / Dilarang pada Repositori Frontend Produksi

1. **Dependensi Berlebih yang Dilarang Ditambahkan:**
   - *State management* berat: `redux`, `@reduxjs/toolkit`, `mobx`.
   - Sistem UI ganda: `@mui/material`, `antd`, `@chakra-ui/react`, `bootstrap`.
   - Pustaka ikon ganda: `react-icons`, `@heroicons/react`, `font-awesome` (cukup `lucide-react`).
   - Pustaka pemetaan ganda: `mapbox-gl`, `ol` (OpenLayers), `@react-google-maps/api` (cukup `leaflet` + `react-leaflet`).
   - Backend non-arsitektur: `@supabase/supabase-js`.
2. **Temuan Audit Artefak Template pada `package.json` Lingkungan Pratinjau:**
   Berdasarkan audit berkas `package.json` lingkungan pratinjau saat ini, paket-paket berikut merupakan bawaan *starter template* / backend runtime dan **wajib dihapus (tidak ikut dipasang)** saat memisahkan repositori produksi frontend WebGIS:
   - `express`, `@types/express` *(library server backend Node.js — bukan frontend)*.
   - `dotenv` *(tidak diperlukan di frontend; Vite membaca `import.meta.env.VITE_*` secara natif)*.
   - `@google/genai` *(SDK AI server-side — tidak digunakan oleh WebGIS Dashboard)*.
   - `autoprefixer` *(tidak diperlukan karena Tailwind CSS v4 + `@tailwindcss/vite` sudah menanganinya secara internal)*.
   - `typescript`, `tsx`, `@types/node`, `@types/react`, `@types/react-dom`, `esbuild` *(tidak diperlukan pada repositori frontend murni JavaScript ES Modules; `esbuild` sudah dibundel internal oleh Vite)*.

### 10.4 Contoh Perintah Instalasi Minimal Terverifikasi

Untuk repositori frontend WebGIS mandiri (React 19 + Vite + Tailwind CSS v4 + Leaflet + React-Leaflet v5):

```bash
# 1. Instalasi dependensi runtime (dependencies)
npm install react react-dom react-router-dom lucide-react leaflet react-leaflet

# 2. Instalasi dependensi build dan styling (devDependencies)
npm install -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite
```

> **Catatan:** Apabila proyek memilih pembungkus langsung `leaflet` menggunakan `useRef`/`useEffect` tanpa `react-leaflet`, hapus `react-leaflet` dari perintah baris pertama. Tidak ada paket backend maupun variabel rahasia (*secret*) yang dipasang atau dikonfigurasi di frontend; konfigurasi lingkungan hanya memuat `VITE_API_BASE_URL` pada `.env`.

### 10.5 Validasi Audit Dependensi
1. **Tanpa Tumpang Tindih:** Satu pustaka routing (`react-router-dom`), satu sistem styling (`tailwindcss`), satu pustaka ikon (`lucide-react`), satu mesin peta (`leaflet` + pembungkus `react-leaflet`).
2. **Tujuan Jelas:** Setiap dari 10 paket terikat langsung pada kebutuhan inti arsitektur dan *build*.
3. **Kompatibilitas React 19 Terverifikasi:** Seluruh paket utama (`react-router-dom` v7, `lucide-react`, `react-leaflet` v5, `@vitejs/plugin-react` v6, Tailwind CSS v4) mendukung React 19 dan ES Modules.
4. **Cakupan Fungsional Penuh:** Mencukupi kebutuhan routing (`WEB-01`–`WEB-13`), styling Design System, ikonografi, dan WebGIS Leaflet.
5. **Bebas Library Backend:** Paket backend (`express`, `dotenv`, SDK server) dikeluarkan dari spesifikasi frontend.
6. **Bebas Secret di Frontend:** Hanya `import.meta.env.VITE_API_BASE_URL` yang digunakan pada konfigurasi browser.

---

## 11. Error Handling

Penanganan kesalahan dilakukan secara terpusat pada `services/api/errorNormalizer.js` dan `hooks/useAsyncData.js`. Seluruh pesan kesalahan wajib menggunakan **bahasa Indonesia baku yang santun**, membantu pengguna mengambil tindakan lanjutan, dan **tidak pernah mengekspos *stack trace*, struktur SQL, nama file internal, maupun data sensitif**.

### 11.1 Matriks Penanganan Kesalahan Standar

| Kondisi / Kode | Penyebab Umum | Tindakan Teknis Sistem | Pesan Baku kepada Pengguna |
| :--- | :--- | :--- | :--- |
| **HTTP 400** | Permintaan tidak valid / parameter rusak. | Tolak proses, tampilkan umpan balik pada form atau `ErrorState`. | *"Permintaan tidak dapat diproses karena format parameter tidak sesuai. Periksa kembali masukan Anda."* |
| **HTTP 401** | Sesi Laravel Sanctum berakhir atau belum terautentikasi. | Picu callback `handleSessionExpired` di `AuthContext`, bersihkan state sesi in-memory, alihkan ke `/login` dengan banner sesi berakhir. | *"Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan."* |
| **HTTP 403** | Peran atau cakupan wilayah tidak berwenang (mis. Admin membuka `/balita`, non-Dinkes membuka `/dapur-mbg`). | Set `isForbidden = true` pada `useAsyncData`, tampilkan `UnauthorizedState` tanpa pengalihan paksa ke `/login`. | *"Anda tidak memiliki hak akses untuk melihat atau mengubah sumber daya ini."* |
| **HTTP 404** | ID balita, konflik, atau zona tidak ditemukan / di luar cakupan wilayah. | Tampilkan `EmptyState` atau `ErrorState` dengan tombol kembali ke daftar. | *"Data yang diminta tidak ditemukan atau berada di luar cakupan wilayah kerja Anda."* |
| **HTTP 422** | Validasi server gagal (mis. email duplikat, alasan konflik < 10 karakter, radius di luar rentang). | Petakan pesan validasi field ke formulir terkait tanpa menghapus isian pengguna. | *"Data masukan belum memenuhi ketentuan. Periksa kembali kolom yang ditandai."* |
| **HTTP 500 / 503** | Gangguan internal server Laravel, database PostgreSQL/PostGIS, atau Redis. | Catat kode status secara aman tanpa PII, tampilkan `ErrorState` + tombol **Muat Ulang Data**. | *"Terjadi gangguan sementara pada layanan server. Silakan coba beberapa saat lagi."* |
| **Network Error** | Perangkat pengguna luring (*offline*), DNS gagal, atau CORS/koneksi terputus. | Deteksi `TypeError` pada `fetch`, tampilkan peringatan jaringan + tombol coba ulang. | *"Tidak dapat terhubung ke server API. Periksa koneksi jaringan Anda."* |
| **Timeout** | Permintaan melebihi batas waktu (`AbortController`, mis. `15.000 ms` untuk REST biasa dan `30.000 ms` untuk analisis PostGIS). | Batalkan permintaan aktif (`abort()`), tampilkan `ErrorState` dengan saran menyaring wilayah lebih spesifik. | *"Waktu permintaan habis karena server memerlukan waktu terlalu lama. Silakan coba kembali."* |
| **Empty Response** | Permintaan `HTTP 200` berhasil namun array hasil kosong (`[]`). | Render komponen `EmptyState` kontekstual lengkap dengan tombol **Atur Ulang Filter**. | *"Tidak ada data yang sesuai dengan filter wilayah atau periode yang dipilih."* |

---

## 12. Rencana Implementasi

Implementasi dilakukan secara bertahap dan inkremental agar setiap modul dapat diuji keterhubungannya sebelum melanjutkan ke tahap berikutnya.

| Tahap | Nama Tahap | Ruang Lingkup Deliverables Utama | Dependensi Tahap Sebelumnya | Kriteria Selesai (*Definition of Done*) |
| :--- | :--- | :--- | :--- | :--- |
| **Tahap 1** | Setup React + Vite | Inisialisasi proyek Vite ESM, struktur direktori `src/`, konfigurasi `env.js`, dan `.env.example` (`VITE_API_BASE_URL`). | — *(Tahap awal)* | `npm run dev` dan `npm run build` berjalan bersih tanpa error. |
| **Tahap 2** | Setup Tailwind CSS | Instalasi `tailwindcss` + `@tailwindcss/vite`, konfigurasi token Design System (Light Mode, warna, tipografi, `8px` radius) di `src/styles/index.css`. | Tahap 1 | Seluruh token warna, font, dan gaya dasar Leaflet aktif. |
| **Tahap 3** | Routing dan Layout | Implementasi `AuthLayout`, `DashboardLayout`, `AppSidebar`, `AppTopbar`, `AppRoutes` (`WEB-01` s.d. `WEB-13`), serta konstanta rute & navigasi. | Tahap 1, Tahap 2 | Seluruh 13 rute dapat dinavigasi dengan layout responsif desktop & mobile. |
| **Tahap 4** | Authentication Context | Implementasi `AuthContext`, `useAuth`, `ProtectedRoute`, `RoleGuard`, `authService`, `LoginPage` (`WEB-01`), dan alur `HTTP 401/403`. | Tahap 3 | Alur masuk, keluar, sesi habis (`401`), penolakan peran (`403`), dan pesan khusus Kader berfungsi. |
| **Tahap 5** | Reusable Components | Pembangunan seluruh komponen inti (`KPICard`, `StatusBadge`, `DataTable`, `FilterPanel`, `ConfirmDialog`, `ToastNotification`, `Loading/Empty/Error/UnauthorizedState`) & `useAsyncData`. | Tahap 2, Tahap 4 | Komponen terdokumentasi props-nya dan lolos pengujian tampilan status. |
| **Tahap 6** | Dashboard Ringkasan | Implementasi `WEB-02` (`DashboardPage`): 4 KPI utama, 3 ringkasan indeks WHO LMS terpisah, pratinjau peta, top 5 zona, `sync_logs`, dan tampilan khusus Administrator. | Tahap 5 | Data ringkasan terfilter wilayah tampil akurat untuk seluruh peran web. |
| **Tahap 7** | Monitoring Status Gizi | Implementasi `WEB-03` (`MonitoringGiziPage`), `WEB-04` (`BalitaListDetailPage` + tab duplikasi NIK), `WEB-05` (`ConflictReviewPage`), dan `WEB-09` (`RegionalRecapPage` + ekspor CSV). | Tahap 5, Tahap 6 | Pemisahan HAZ/WAZ/WHZ, masking NIK, verifikasi/resolusi khusus Bidan, dan 403 bagi Admin terpenuhi. |
| **Tahap 8** | WebGIS | Pembangunan komponen `MapContainer`, `PosyanduMarker`, `BufferLayer`, `MapLegend`, `MapFilterPanel`, `ZoneDetailPanel`, serta halaman `WEB-06` (`StuntingMapPage`). | Tahap 5 | Peta Leaflet SRID 4326 menampilkan 4 toggle lapisan, detail Posyandu, tanpa PII balita. |
| **Tahap 9** | Analisis Zona | Implementasi `WEB-07` (`PriorityZonePage` + `PriorityTable` + kalibrasi radius Dinkes) dan `WEB-08` (`MbgCandidatePage` + garis lurus PostGIS + 403 non-Dinkes). | Tahap 7, Tahap 8 | Poligon buffer & kandidat Dapur MBG sinkron dua arah dengan tabel dan seleksi zona. |
| **Tahap 10** | Administrasi | Implementasi `WEB-10` (`UserManagementPage` + modal & dialog cabut token), `WEB-11` (`WilayahManagementPage`), `WEB-12` (`ZoneRadiusSettingPage`), dan `WEB-13` (`AuditLogPage`). | Tahap 5, Tahap 8 | Seluruh rute `/admin/*` eksklusif Administrator Sistem dan mendukung validasi form lengkap. |
| **Tahap 11** | Integrasi API | Penyambungan penuh seluruh 9 *service* ke Laravel REST API nyata (`VITE_API_BASE_URL`), verifikasi cookie Sanctum, CSRF, CORS, dan kontrak payload PostGIS/WHO LMS. | Tahap 6 s.d. Tahap 10 | Seluruh fitur bekerja terhadap backend Laravel nyata tanpa mode simulasi. |
| **Tahap 12** | Testing dan Refinement | Uji fungsional 5 peran, uji privasi (NIK tersamar, tidak ada koordinat rumah, tidak ada token di `localStorage`), uji responsif, uji kondisi error/offline, dan optimasi performa *bundle*. | Tahap 11 | Daftar validasi RBAC, privasi, error handling, dan build produksi lulus 100%. |

### 12.1 Diagram Ketergantungan Antar Tahap
```text
[Tahap 1: React+Vite] -> [Tahap 2: Tailwind] -> [Tahap 3: Routing & Layout] -> [Tahap 4: Auth Context]
                                                                                        |
                                                                                        v
                                                                         [Tahap 5: Reusable Components]
                                                                          /             |            \
                                                                         v              v             v
                                                          [Tahap 6: Dashboard]   [Tahap 8: WebGIS]  [Tahap 10: Admin]
                                                                   |                /        \             |
                                                                   v               /          v            |
                                                          [Tahap 7: Monitoring] <-+    [Tahap 9: Zona & MBG]
                                                                   \                   /                   |
                                                                    v                 v                    v
                                                                  [Tahap 11: Integrasi API Laravel + PostGIS]
                                                                                        |
                                                                                        v
                                                                       [Tahap 12: Testing & Refinement]
```

---

## 13. Requirements Traceability

### 13.1 Matriks Keterlacakan Lengkap (`WEB-01` s.d. `WEB-13`)

| Screen ID | Route | Page Component | FR (Baseline) | User Story (Baseline) | API Service |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **WEB-01** | `/login` | `LoginPage` | `FR-01` | `US-01` | `authService` |
| **WEB-02** | `/dashboard` | `DashboardPage` | `FR-02` | `US-02` | `monitoringService`, `spatialService`, `wilayahService` |
| **WEB-03** | `/monitoring` | `MonitoringGiziPage` | `FR-03` | `US-03` | `monitoringService`, `wilayahService` |
| **WEB-04** | `/balita` | `BalitaListDetailPage` | `FR-04` | `US-04` | `balitaService`, `wilayahService` |
| **WEB-05** | `/konflik` | `ConflictReviewPage` | `FR-05` | `US-05` | `conflictService` |
| **WEB-06** | `/peta` | `StuntingMapPage` | `FR-06` | `US-06` | `spatialService`, `wilayahService` |
| **WEB-07** | `/zona-prioritas` | `PriorityZonePage` | `FR-07` | `US-07` | `spatialService` |
| **WEB-08** | `/dapur-mbg` | `MbgCandidatePage` | `FR-08` | `US-08` | `mbgService`, `spatialService` |
| **WEB-09** | `/rekap-wilayah` | `RegionalRecapPage` | `FR-09` | `US-09` | `wilayahService` |
| **WEB-10** | `/admin/pengguna` | `UserManagementPage` | `FR-10` | `US-10` | `userService` |
| **WEB-11** | `/admin/wilayah` | `WilayahManagementPage` | `FR-11` | `US-11` | `wilayahService`, `spatialService` |
| **WEB-12** | `/admin/radius` | `ZoneRadiusSettingPage` | `FR-12` | `US-12` | `spatialService` |
| **WEB-13** | `/admin/audit` | `AuditLogPage` | `FR-13` | `US-13` | `auditService` |

### 13.2 Checklist Validasi Spesifikasi
1. **Kelengkapan Layar:** Seluruh `WEB-01` s.d. `WEB-13` terpetakan penuh beserta catatan perbedaan terhadap `/design/`.
2. **Integritas Rute:** Setiap rute memiliki komponen halaman, layout, dan aturan akses yang eksplisit tanpa duplikasi.
3. **Kepatuhan RBAC & Wilayah:** Lima peran baku terdefinisi lengkap; Kader diarahkan ke aplikasi mobile Flutter; Administrator Sistem ditolak mengakses data klinis individu balita.
4. **Modularitas Struktur:** Seluruh 12 direktori wajib dan subdirektori tanggung jawab terpisah rapi dari `App.jsx`.
5. **Minimalisme Dependensi:** Menggunakan React, Vite, Tailwind CSS, React Router DOM, Lucide React, dan Leaflet (+ opsi React-Leaflet v5 yang terverifikasi kompatibel dengan React 19) tanpa pustaka UI/state berlebih.
6. **Kejelasan Integrasi Laravel:** Seluruh 9 *service* terdokumentasi lengkap dengan pemisahan jelas antara standar Sanctum dan endpoint usulan, menggunakan `import.meta.env.VITE_API_BASE_URL` tanpa secret di frontend.
7. **Perlindungan Privasi Kesehatan:** Masking NIK, bebas koordinat rumah balita pada WebGIS, tanpa token di `localStorage`, dan sanitasi pesan kesalahan.
8. **Kesiapan Implementasi:** Spesifikasi dan rencana 12 tahap siap digunakan sebagai dasar pengembangan dan sinkronisasi langsung dengan tim backend Laravel/PostGIS.
