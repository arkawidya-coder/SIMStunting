import { ROLES } from './roles';

export const PRIMARY_NAV_ITEMS = [
  {
    path: '/dasbor',
    screenId: 'WEB-02',
    label: 'Dasbor Ringkasan',
    icon: 'dashboard',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
      ROLES.ADMINISTRATOR_SISTEM,
    ],
  },
  {
    path: '/monitoring-gizi',
    screenId: 'WEB-03',
    label: 'Monitoring Status Gizi',
    icon: 'monitoring',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
  {
    path: '/balita',
    screenId: 'WEB-04',
    label: 'Data Balita',
    icon: 'balita',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
      ROLES.ADMINISTRATOR_SISTEM, // Dibiarkan terlihat agar pengujian 403 tetap dapat diakses
    ],
  },
  {
    path: '/review-konflik',
    screenId: 'WEB-05',
    label: 'Review Konflik',
    icon: 'konflik',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
  {
    path: '/peta-stunting',
    screenId: 'WEB-06',
    label: 'Peta Persebaran Stunting',
    icon: 'peta',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
  {
    path: '/zona-prioritas',
    screenId: 'WEB-07',
    label: 'Analisis Zona Prioritas',
    icon: 'zona',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
  {
    path: '/kandidat-dapur-mbg',
    screenId: 'WEB-08',
    label: 'Kandidat Dapur MBG',
    icon: 'mbg',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS, // Menampilkan halaman 403 saat dibuka oleh non-Dinkes
    ],
  },
  {
    path: '/rekapitulasi-wilayah',
    screenId: 'WEB-09',
    label: 'Rekapitulasi Wilayah',
    icon: 'rekap',
    allowedRoles: [
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
];

export const ADMIN_NAV_ITEMS = [
  {
    path: '/administrasi/pengguna',
    screenId: 'WEB-10',
    label: 'Manajemen Pengguna',
    icon: 'pengguna',
    allowedRoles: [
      ROLES.ADMINISTRATOR_SISTEM,
      ROLES.DINAS_KESEHATAN_KABUPATEN,
      ROLES.KEPALA_PUSKESMAS,
      ROLES.BIDAN_KOORDINATOR,
    ],
  },
  {
    path: '/administrasi/wilayah',
    screenId: 'WEB-10B',
    label: 'Master Wilayah & Posyandu',
    icon: 'wilayah',
    allowedRoles: [ROLES.ADMINISTRATOR_SISTEM],
  },
  {
    path: '/administrasi/radius',
    screenId: 'WEB-10C',
    label: 'Pengaturan Radius Zona',
    icon: 'radius',
    allowedRoles: [ROLES.ADMINISTRATOR_SISTEM],
  },
  {
    path: '/administrasi/audit',
    screenId: 'WEB-10D',
    label: 'Audit Aktivitas',
    icon: 'audit',
    allowedRoles: [ROLES.ADMINISTRATOR_SISTEM],
  },
];

export const PAGE_METADATA = {
  '/dasbor': {
    title: 'Dasbor Ringkasan',
    subtitle: 'Ringkasan pemantauan status gizi balita berdasarkan wilayah kerja',
  },
  '/monitoring-gizi': {
    title: 'Monitoring Status Gizi Balita',
    subtitle:
      'Distribusi indeks TB/U (HAZ), BB/U (WAZ), dan BB/TB (WHZ) hasil backend WHO LMS secara terpisah',
  },
  '/balita': {
    title: 'Daftar & Detail Balita',
    subtitle:
      'Inspeksi data balita terotorisasi, hasil WHO LMS terpisah, dan tinjauan potensi duplikasi NIK',
  },
  '/review-konflik': {
    title: 'Review Konflik Pengukuran',
    subtitle:
      'Tinjauan konflik sinkronisasi multi-perangkat dan penetapan nilai final oleh Bidan/Koordinator',
  },
  '/peta-stunting': {
    title: 'Peta Persebaran Stunting',
    subtitle:
      'Visualisasi WebGIS Leaflet teragregasi tingkat posyandu dan wilayah kerja (SRID 4326, bebas PII balita)',
  },
  '/zona-prioritas': {
    title: 'Analisis Zona Prioritas',
    subtitle:
      'Visualisasi poligon buffer spasial PostGIS (ST_Buffer / ST_DWithin SRID 4326) dan peringkat zona posyandu',
  },
  '/kandidat-dapur-mbg': {
    title: 'Kandidat Dapur MBG',
    subtitle:
      'Pemeringkatan kandidat dapur MBG aktif berdasarkan jarak garis lurus PostGIS dari zona prioritas',
  },
  '/rekapitulasi-wilayah': {
    title: 'Rekapitulasi Wilayah',
    subtitle:
      'Laporan tabular agregat capaian penimbangan dan distribusi status gizi per desa dan posyandu',
  },
  '/administrasi/pengguna': {
    title: 'Manajemen Pengguna',
    subtitle:
      'Pengelolaan akun, penugasan 5 peran baku, cakupan wilayah, dan pencabutan token sesi',
  },
  '/administrasi/wilayah': {
    title: 'Master Wilayah & Posyandu',
    subtitle: 'Referensi hierarki kecamatan, puskesmas pembina, desa, dan unit posyandu',
  },
  '/administrasi/radius': {
    title: 'Pengaturan Radius Zona',
    subtitle: 'Parameter rancangan radius buffer PostGIS (radius awal 2.000 m, dapat dikalibrasi)',
  },
  '/administrasi/audit': {
    title: 'Audit Aktivitas',
    subtitle: 'Catatan audit_logs perubahan akun, verifikasi klinis, resolusi konflik, dan konfigurasi',
  },
};
