# PRODUCT REQUIREMENTS DOCUMENT

**Sistem Pemantauan Stunting Terintegrasi | Mobile Offline-First + WHO LMS + WebGIS PostGIS**  
**Versi:** 1.0 (Tersinkronisasi dengan Implementasi Frontend WebGIS)  
**Status:** Draft untuk validasi pemangku kepentingan  
**Sumber:** Artikel *"Perencanaan Arsitektur Sistem Pemantauan Stunting Berbasis WebGIS Offline-First, Model WHO LMS, dan Buffer PostGIS"* (`revisi APA7.docx`) serta sinkronisasi kontrak Frontend WebGIS (`src/services/*.js`, `src/constants/roles.js`).

---

## 1. Ringkasan Produk

Produk menghubungkan pencatatan antropometri balita di posyandu tanpa internet, evaluasi otomatis status gizi berdasarkan parameter WHO LMS, dan pemetaan prioritas intervensi berbasis zona layanan posyandu. Sistem mencakup aplikasi Flutter untuk kader dan dashboard React/Leaflet untuk petugas kesehatan dan pengambil keputusan. Ini adalah spesifikasi pengembangan, bukan pernyataan bahwa sistem sudah layak digunakan klinis.

---

## 2. Masalah, Tujuan, dan Indikator

- **Masalah:** Koneksi tidak stabil menghambat pencatatan dan pengiriman data; perhitungan antropometri dan pemetaan intervensi perlu terintegrasi.
- **Tujuan G1:** Kader dapat mencatat dan mengoreksi data tanpa jaringan, kemudian merekonsiliasikannya tanpa kehilangan atau duplikasi.
- **Tujuan G2:** Hasil HAZ/WAZ/WHZ konsisten dengan referensi WHO dan kategori yang berlaku.
- **Tujuan G3:** Petugas dapat melihat agregasi kasus dan prioritas zona tanpa mengungkap identitas balita pada peta publik.
- **Indikator penerimaan awal:** 0 catatan hilang/duplikat pada skenario sinkronisasi; klasifikasi identik terhadap set referensi WHO Anthro; penolakan akses lintas wilayah; metrik median/P95/P99 latensi. Hasil uji bangku dalam jurnal (maksimum selisih z-score `0,00025`; median `38,4 ms` pada 50 catatan) merupakan baseline historis, bukan SLA produksi.

---

## 3. Pemangku Kepentingan dan Peran

| Peran (String Baku Frontend) | Kebutuhan Utama | Batas Akses yang Diusulkan |
| :--- | :--- | :--- |
| `Kader Posyandu` | Registrasi balita, input pengukuran, antrean sinkronisasi (aplikasi mobile Flutter) | Balita di wilayah kerja |
| `Bidan/Koordinator` | Review konflik, validasi pengukuran, tindak lanjut | Wilayah binaan |
| `Kepala Puskesmas` | Monitoring indikator dan rekap posyandu | Wilayah puskesmas |
| `Dinas Kesehatan Kabupaten` | Peta prioritas, parameter zona, kandidat Dapur MBG, rekap kabupaten | Kabupaten yang berwenang |
| `Administrator Sistem` | Kelola pengguna, peran, wilayah, radius default, audit (tanpa akses otomatis data klinis balita) | Sesuai penugasan administratif |

> **Catatan Sinkronisasi:** Jurnal menyebut lima level peran (`0–4`), tetapi pemetaan angka ke peran tidak dijabarkan. Pada implementasi Frontend WebGIS (`src/constants/roles.js`), otorisasi menggunakan **lima string peran baku** di atas. Backend Laravel wajib mengembalikan field `role` dengan nilai string persis sesuai tabel di atas (atau menyediakan pemetaan resmi sebelum integrasi produksi).

---

## 4. Ruang Lingkup

### 4.1 MVP (Wajib)
- Login dan pembatasan akses wilayah; master wilayah, posyandu, balita, dan pengguna.
- Form pengukuran (tanggal, berat, panjang/tinggi, lingkar lengan atas, lokasi bila diizinkan), validasi input, penyimpanan lokal terenkripsi.
- Antrean sinkronisasi, status catatan, retry, idempotensi, riwayat revisi dan review konflik.
- Perhitungan dan klasifikasi HAZ/WAZ/WHZ di backend menggunakan referensi WHO LMS.
- Dashboard agregasi, peta kasus teragregasi, buffer posyandu, prioritas zona, kandidat Dapur MBG.
- Audit log, pengamanan data pribadi, ekspor rekap terotorisasi (usulan produk).

### 4.2 Di Luar MVP
- Prediksi stunting menggunakan *machine learning*.
- Optimasi rute kendaraan dan distribusi MBG.
- Integrasi data pasien nyata lintas instansi sebelum persetujuan tata kelola dan uji keamanan.
- Operasional multi-kabupaten sebelum pengujian skala dan isolasi tenant.

---

## 5. Kebutuhan Fungsional dan Acceptance Criteria

| ID | Fitur | Kriteria Penerimaan Ringkas |
| :--- | :--- | :--- |
| **FR-01** | Autentikasi dan wilayah | Token/sesi tidak valid ditolak `401`; akses di luar cakupan ditolak `403`; daftar balita difilter menurut wilayah. |
| **FR-02** | Master balita dan posyandu | ID unik, data wilayah valid, riwayat perubahan tersedia; duplikasi identitas ditangani melalui review. |
| **FR-03** | Input offline | Form dapat disimpan dalam mode pesawat ke SQLite/SQLCipher; catatan berstatus `pending`. |
| **FR-04** | Sinkronisasi | `POST /api/v1/sync` (mobile) mengirim hanya `pending`; sukses terkonfirmasi mengubah `sync_status` `0` ke `1`; retry tidak menggandakan. |
| **FR-05** | Konflik multi-perangkat | Perbandingan `measured_at` dengan koreksi *clock skew*; simpan revisi kalah; konflik `>1,5 cm` atau `>0,5 kg` ditandai untuk bidan. |
| **FR-06** | WHO LMS | Menghitung HAZ, WAZ, WHZ dari referensi terverifikasi; mempertimbangkan usia, jenis kelamin, mode panjang/tinggi, dan ekstrapolasi ekstrem. |
| **FR-07** | Klasifikasi | Kategori masing-masing indikator ditampilkan terpisah; label stunting hanya dari `HAZ < -2`. |
| **FR-08** | Dashboard WebGIS | Agregasi kasus menurut wilayah, filter periode/posyandu dan heatmap zona tanpa identitas individual. |
| **FR-09** | Zona prioritas | `ST_DWithin` geography dengan radius konfigurabel (awal `2 km` / `2.000 m`); tampilkan jumlah kasus dan dasar peringkat. |
| **FR-10** | Kandidat dapur | Urutkan kandidat Dapur MBG berdasarkan jarak dari posyandu prioritas; batas kandidat `6 km` dan/atau `30 menit` perlu validasi aturan serta data waktu tempuh. |
| **FR-11** | Administrasi | Kelola parameter radius, master wilayah dan akun sesuai kewenangan; perubahan tercatat. |
| **FR-12** | Audit dan privasi | Log akses/perubahan; identitas sensitif terenkripsi/tersamar; data di peta dipseudonimkan atau diagregasi. |

---

## 6. Alur Kerja Utama

### A. Pencatatan Kader (Mobile Offline-First)
1. Masuk dan pilih posyandu sesuai wilayah.
2. Pilih/daftarkan balita; masukkan pengukuran dan tanggal.
3. Validasi; simpan terenkripsi di perangkat dengan `sync_status = 0`.
4. Tampilkan antrean `pending` dan status jaringan.

### B. Sinkronisasi dan Klasifikasi
1. Saat jaringan tersedia, kirim batch `pending` beserta `client_uuid`, `device_id`, `measured_at`, `client_sent_at`, dan versi.
2. Gateway meneruskan ke API; Sanctum memvalidasi sesi/token; pemeriksaan *scope* wilayah.
3. Server melakukan *upsert* idempoten, evaluasi konflik, hitung WHO LMS, dan simpan secara atomik.
4. Respons per catatan diterima; hanya catatan berhasil ditandai `synced`; gagal tetap `pending` untuk retry.

### C. Prioritas Intervensi (WebGIS)
1. Data terklasifikasi dan berkoordinat masuk tabel spasial dengan SRID `4326`.
2. Analisis `ST_DWithin` pada `geography` menghasilkan jumlah kasus per buffer posyandu.
3. Dashboard menampilkan ranking zona dan kandidat Dapur MBG terdekat; keputusan akhir oleh petugas.

---

## 7. Aturan Bisnis dan Validasi

- Umur sasaran `0–60 bulan` sesuai rancangan jurnal; tanggal lahir dan tanggal ukur wajib konsisten.
- Klasifikasi HAZ: `< -3` sangat pendek; `-3` hingga `< -2` pendek; `-2` hingga `+3` normal; `> +3` tinggi.
- WAZ dan WHZ mengikuti kategori terpisah pada tabel antropometri jurnal; implementasi harus diverifikasi ulang terhadap referensi resmi sebelum produksi.
- Catatan dengan waktu masa depan atau *clock skew* di luar toleransi `24 jam` masuk antrean review.
- Kunci komposit `(balita_id, tanggal_ukur)` mengikuti rancangan artikel; risiko dua pengukuran sah pada hari sama harus diselesaikan pada desain data sebelum produksi.
- Peringkat zona harus mendefinisikan penyebut kepadatan (jumlah kasus, per luas, atau per populasi); jurnal belum menetapkan definisi operasional tunggal.

---

## 8. Model Data Konseptual

| Entitas | Atribut Inti (Rancangan) |
| :--- | :--- |
| `users/roles/assignments` | `user_id`, `role` (`role_level`), `wilayah_scope`, `status` |
| `wilayah/posyandu` | kode administratif, hierarki, titik lokasi |
| `balita` | `balita_id`, data pengenal terenkripsi, tanggal lahir, jenis kelamin, wilayah |
| `antropometri` | `measurement_id`, `client_uuid`, `balita_id`, `tanggal_ukur`, `measured_at`, `BB`, `PB/TB`, `LiLA`, koordinat, versi, status |
| `sync_log/revisions` | `device_id`, `client_sent_at`, `server_received_at`, hasil, konflik, riwayat nilai |
| `who_lms_reference` | indikator, jenis kelamin, usia/ukuran, `L`, `M`, `S`, versi referensi |
| `dapur_mbg` | `dapur_id`, koordinat, status, wilayah layanan |
| `zone_analysis` | `posyandu_id`, `radius_m`, periode, kasus, peringkat, timestamp |

---

## 9. Arsitektur dan Kontrak API

### 9.1 Stack Teknologi
Stack sesuai jurnal: **Flutter + SQLite lokal** (mobile); **React 19 + Leaflet** (WebGIS frontend); **Nginx gateway** (port uji `8010`); **Laravel 13 / PHP 8.4 API** (port uji `8011`); **PostgreSQL 15 / PostGIS**; **Redis 7**; **Docker Compose**. Nomor versi dan port adalah rancangan jurnal dan harus divalidasi pada lingkungan implementasi.

### 9.2 Autentikasi WebGIS (Laravel Sanctum Stateful Cookie)
Frontend WebGIS (`src/services/apiClient.js`) menggunakan autentikasi **Laravel Sanctum berbasis cookie stateful** (`credentials: 'include'`) dengan proteksi CSRF (`X-XSRF-TOKEN`) tanpa menyimpan token di `localStorage`:
- Inisialisasi CSRF: `GET /sanctum/csrf-cookie`

### 9.3 Tabel Kontrak Endpoint API (Tersinkronisasi dengan `src/services/*.js`)

| Endpoint Aktual Frontend | Metode | Usulan Awal PRD | Fungsi / Keterangan |
| :--- | :--- | :--- | :--- |
| `/api/v1/sync` | `POST` | `/api/v1/sync` | *(Mobile Flutter)* Sinkronisasi batch offline dengan respons per item. |
| `/api/auth/login` | `POST` | `/api/v1/auth/login` | Autentikasi web (Sanctum stateful session). |
| `/api/auth/logout` | `POST` | — | Pencabutan sesi aktif pengguna web. |
| `/api/auth/me` | `GET` | — | Mengambil profil pengguna aktif, string `role`, dan cakupan wilayah. |
| `/api/referensi/filter` | `GET` | — | Opsi filter wilayah, puskesmas, posyandu, dan periode. |
| `/api/dashboard/ringkasan` | `GET` | — | Ringkasan KPI dashboard pemantauan gizi. |
| `/api/balita` | `GET` | `/api/v1/balita` | Daftar dan detail balita terotorisasi sesuai *scope* wilayah. |
| `/api/balita/{id}/verifikasi` | `POST` | — | Verifikasi pengukuran terbaru balita oleh Bidan/Koordinator. |
| `/api/balita/duplikasi/{id}/putusan` | `POST` | — | Putusan review kandidat duplikasi NIK. |
| `/api/monitoring/status-gizi` | `GET` | `/api/v1/measurements` | Distribusi status gizi terpisah (`HAZ`, `WAZ`, `WHZ`). |
| `/api/konflik-pengukuran` | `GET` | `/api/v1/conflicts` | Daftar antrean konflik sinkronisasi multi-perangkat. |
| `/api/konflik-pengukuran/{id}/selesaikan` | `POST` | `PATCH /api/v1/conflicts` | Penetapan nilai final konflik oleh Bidan/Koordinator. |
| `/api/gis/persebaran-stunting` | `GET` | — | Data GeoJSON batas wilayah, marker agregat posyandu, dan heatmap. |
| `/api/gis/zona-prioritas` | `GET` | `/api/v1/zones` | Agregasi dan pemeringkatan zona prioritas PostGIS. |
| `/api/gis/zona-prioritas/jalankan-ulang` | `POST` | — | Eksekusi ulang analisis buffer dengan `radius_meters` tertentu. |
| `/api/dapur-mbg/kandidat` | `GET` | `/api/v1/mbg-candidates` | Pemeringkatan kandidat Dapur MBG aktif untuk zona prioritas terpilih. |
| `/api/rekapitulasi/wilayah` | `GET` | — | Rekapitulasi indikator per wilayah/puskesmas/posyandu. |
| `/api/administrasi/radius-zona` | `PUT` | `GET/PATCH /api/v1/admin/radius` | Pembaruan parameter radius default buffer PostGIS. |
| `/api/administrasi/wilayah` | `GET` | — | Master data wilayah administratif dan posyandu. |
| `/api/administrasi/pengguna` | `GET` / `POST` | — | Daftar dan pembuatan akun pengguna baru. |
| `/api/administrasi/pengguna/{id}` | `PUT` | — | Pembaruan profil, peran, atau wilayah kerja pengguna. |
| `/api/administrasi/pengguna/{id}/toggle-status` | `PATCH` | — | Aktivasi/nonaktif akun pengguna. |
| `/api/administrasi/audit-logs` | `GET` | — | Log audit aktivitas sistem dan perubahan data. |

---

## 10. Kebutuhan Nonfungsional

- **Keamanan:** TLS `>= 1.2`; AES-256 untuk kolom pengenal; *blind index* HMAC-SHA-256 untuk NIK; SQLCipher; token/kunci di *secure storage* (mobile) atau *httpOnly cookie* (web); backup terenkripsi; rotasi kunci rencana 90 hari.
- **Keandalan:** Retry aman, pemrosesan idempoten, transaksi atomik atau hasil per-item eksplisit, audit konflik, *recovery* setelah *force close*.
- **Kinerja:** Uji batch 1/50/500, concurrency 1/5/10, jaringan 3G emulasi; laporan median/P95/P99. Baseline bukan jaminan produksi.
- **Geospasial:** SRID `4326` untuk titik; operasi jarak pada `geography` dalam meter; indeks GiST; radius awal `2 km` dapat dikonfigurasi.
- **Privasi:** Minimisasi data, kebijakan retensi, persetujuan/pemberitahuan, dan kontrol akses perlu disahkan pengelola sebelum data riil.
- **Ketersediaan dan skalabilitas:** SLA, RPO/RTO, volume pengguna produksi, dan kebijakan backup masih TBD.

---

## 11. Rencana Uji dan Definition of Done

| Area | Skenario Uji |
| :--- | :--- |
| **Offline/sync** | Putus sebelum request; putus sesudah commit sebelum respons; retry duplikat; *force close*; *partial failure*; dua perangkat dengan *clock skew*. |
| **Antropometri** | Data referensi WHO Anthro, 1.000 data sintetis termasuk nilai sekitar batas dan ekstrem; verifikasi klasifikasi. |
| **Akses** | `401` token invalid/expired; `403` wilayah asing; uji kebocoran pada API, ekspor, dan peta. |
| **Spasial** | Uji buffer 1/2/3 km, akurasi hitungan kasus, ranking, kueri 10.000 dan 100.000 titik. |
| **Pengguna** | Uji tugas kader dan petugas di posyandu, keterpakaian, kualitas data, serta penerimaan pengguna. |
| **Keamanan** | Uji TLS, enkripsi, pengelolaan kunci, audit independen sebelum go-live. |

**Definition of Done MVP:** Seluruh FR prioritas wajib lolos pengujian; tidak ada kehilangan/duplikasi pada uji penerimaan; perhitungan diverifikasi oleh tenaga ahli gizi; keamanan dan tata kelola data disetujui; pengguna lapangan menyelesaikan skenario inti; dokumentasi deployment dan rollback tersedia.

---

## 12. Prioritas Pengembangan dan Ketergantungan

| Tahap | Cakupan | Gate |
| :--- | :--- | :--- |
| **P0 Fondasi** | Role/wilayah, master data, autentikasi, desain privasi | Model data dan matriks akses disetujui |
| **P1 Mobile** | Input offline, SQLCipher, antrean sinkronisasi | Uji jaringan dan idempotensi lulus |
| **P2 Klinis** | LMS dan kategori status gizi | Validasi WHO Anthro dan ahli gizi |
| **P3 WebGIS** | Dashboard, zona, ranking, kandidat dapur | Verifikasi geospasial dan definisi kepadatan |
| **P4 Pilot** | Uji lapangan, UX kader, keamanan, kalibrasi radius | Persetujuan operasional |

---

## 13. Risiko, Asumsi, dan Keputusan Terbuka

- Perlu konfirmasi: mapping `role_level` `0–4`, struktur organisasi, hak ekspor, dan alur persetujuan konflik.
- Perlu konfirmasi: definisi kepadatan zona, kasus unik vs pengukuran, periode analisis, penanganan zona tumpang tindih, dan kriteria prioritas.
- Perlu konfirmasi: penggunaan koordinat rumah balita vs titik agregat untuk mengurangi risiko identifikasi ulang.
- Perlu konfirmasi: kebijakan duplikasi pengukuran pada hari sama dan otoritas koreksi data.
- Perlu konfirmasi: data dapur dan waktu tempuh; tanpa jaringan jalan, fitur hanya mengurutkan jarak garis lurus.
- Perlu validasi: tabel LMS, pembulatan usia, pengukuran telentang/berdiri, dan kategori resmi dengan ahli gizi.
- Uji jurnal memakai data sintetis dan jaringan emulasi; pilot nyata, audit independen, kalibrasi radius, dan pengujian multi-kabupaten belum dilakukan.

---

## 14. Matriks Ketertelusuran ke Jurnal

| Bagian Jurnal | Turunan PRD |
| :--- | :--- |
| 2.1 Arsitektur | Bagian 3, 8, 9 |
| 2.2 Offline-first | FR-03 sampai FR-05; Bagian 6 |
| 2.3 WHO LMS | FR-06, FR-07; Bagian 7 |
| 2.4 Keamanan RLS | FR-01, FR-12; Bagian 10 |
| 2.5 Buffer geospasial | FR-08 sampai FR-10; Bagian 6 |
| 2.6 Privasi | Bagian 10 dan 13 |
| 2.7 serta 3.1–3.4 Pengujian | Bagian 2 dan 11 |
| 3.6 Keterbatasan | Bagian 4.2 dan 13 |

---

## 15. Sumber dan Status Dokumen

Sumber utama: dokumen pengguna `revisi APA7.docx`, terutama bagian 2.1–2.7, 3.1–3.6, dan kesimpulan. Persyaratan bertanda "usulan" adalah elaborasi produk, bukan klaim bahwa fitur telah diterapkan atau diuji pada artikel. PRD ini perlu ditinjau oleh *product owner*, tenaga kesehatan, penanggung jawab keamanan, dan pengelola program sebelum digunakan untuk implementasi.
