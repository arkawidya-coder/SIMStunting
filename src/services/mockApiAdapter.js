import { ROLES, getPermissionsForRole } from '../constants/roles';
import { getCurrentWibTimestamp } from '../utils/formatters';
import { ApiError } from './apiClient';

/**
 * Adapter simulasi backend Laravel + PostgreSQL/PostGIS untuk mode pratinjau lokal
 * saat VITE_API_BASE_URL belum dikonfigurasi.
 *
 * Catatan arsitektur:
 * - Seluruh nilai Z-Score WHO LMS (HAZ, WAZ, WHZ) dan poligon buffer PostGIS
 *   dihasilkan di sisi adapter ini sebagai simulasi respons backend.
 * - Frontend tidak melakukan kalkulasi WHO LMS atau geometri buffer secara mandiri.
 */

function simulateDelay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createGeoJsonCirclePolygon(lat, lng, radiusMeters, steps = 36) {
  const earthRadius = 6378137;
  const latRad = (lat * Math.PI) / 180;
  const coords = [];

  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * 2 * Math.PI;
    const dLat = (radiusMeters * Math.cos(angle)) / earthRadius;
    const dLng = (radiusMeters * Math.sin(angle)) / (earthRadius * Math.cos(latRad));
    const ptLat = lat + (dLat * 180) / Math.PI;
    const ptLng = lng + (dLng * 180) / Math.PI;
    coords.push([Number(ptLng.toFixed(6)), Number(ptLat.toFixed(6))]);
  }

  return {
    type: 'Polygon',
    coordinates: [coords],
  };
}

// =========================================================================
// ENTITAS KONSEPTUAL: wilayah (SRID 4326 GeoJSON batas wilayah kerja)
// =========================================================================
const WILAYAH_LIST = [
  {
    id: 'wil-bojongsoang',
    kode: '320408',
    nama: 'Kec. Bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    desaList: ['Desa Lengkong', 'Desa Cipagalo', 'Desa Buahbatu'],
    jumlahPosyandu: 4,
    statusAktif: true,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [107.618, -6.962],
          [107.664, -6.962],
          [107.664, -6.989],
          [107.618, -6.989],
          [107.618, -6.962],
        ],
      ],
    },
  },
  {
    id: 'wil-dayeuhkolot',
    kode: '320412',
    nama: 'Kec. Dayeuhkolot',
    puskesmas: 'Puskesmas Dayeuhkolot',
    desaList: ['Desa Citeureup', 'Desa Cangkuang Wetan'],
    jumlahPosyandu: 3,
    statusAktif: true,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [107.594, -6.972],
          [107.624, -6.972],
          [107.624, -7.002],
          [107.594, -7.002],
          [107.594, -6.972],
        ],
      ],
    },
  },
  {
    id: 'wil-baleendah',
    kode: '320432',
    nama: 'Kec. Baleendah',
    puskesmas: 'Puskesmas Baleendah',
    desaList: ['Kel. Baleendah', 'Desa Bojongmalaka'],
    jumlahPosyandu: 3,
    statusAktif: true,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [107.615, -6.989],
          [107.662, -6.989],
          [107.662, -7.018],
          [107.615, -7.018],
          [107.615, -6.989],
        ],
      ],
    },
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: posyandu (agregasi spasial - bebas PII & koordinat rumah)
// =========================================================================
const POSYANDU_RECORDS = [
  {
    id: 'pos-melati-04',
    nama: 'Posyandu Melati 04',
    desa: 'Desa Lengkong',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    latitude: -6.9742,
    longitude: 107.6412,
    sasaranBalita: 138,
    balitaDiukur: 132,
    stuntingCount: 28, // HAZ < -2
    severelyStuntedCount: 7, // HAZ < -3
    underweightCount: 21, // WAZ < -2
    wastingCount: 12, // WHZ < -2
    priorityLevel: 'Tinggi',
    koordinatAnomali: false,
    updateTerakhir: '24 Feb 2026, 09:15 WIB',
  },
  {
    id: 'pos-mawar-02',
    nama: 'Posyandu Mawar 02',
    desa: 'Desa Cipagalo',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    latitude: -6.9798,
    longitude: 107.6305,
    sasaranBalita: 118,
    balitaDiukur: 114,
    stuntingCount: 22,
    severelyStuntedCount: 5,
    underweightCount: 16,
    wastingCount: 9,
    priorityLevel: 'Tinggi',
    koordinatAnomali: false,
    updateTerakhir: '24 Feb 2026, 08:42 WIB',
  },
  {
    id: 'pos-anggrek-07',
    nama: 'Posyandu Anggrek 07',
    desa: 'Desa Citeureup',
    kecamatan: 'Kec. Dayeuhkolot',
    wilayahId: 'wil-dayeuhkolot',
    puskesmas: 'Puskesmas Dayeuhkolot',
    latitude: -6.9865,
    longitude: 107.6114,
    sasaranBalita: 130,
    balitaDiukur: 121,
    stuntingCount: 21,
    severelyStuntedCount: 4,
    underweightCount: 18,
    wastingCount: 11,
    priorityLevel: 'Tinggi',
    koordinatAnomali: true,
    catatanAnomali: 'Koordinat GPS posyandu sempat bergeser 380 m dari batas RT pada sinkronisasi 21 Feb.',
    updateTerakhir: '23 Feb 2026, 16:20 WIB',
  },
  {
    id: 'pos-kenanga-01',
    nama: 'Posyandu Kenanga 01',
    desa: 'Kel. Baleendah',
    kecamatan: 'Kec. Baleendah',
    wilayahId: 'wil-baleendah',
    puskesmas: 'Puskesmas Baleendah',
    latitude: -7.0012,
    longitude: 107.6338,
    sasaranBalita: 115,
    balitaDiukur: 108,
    stuntingCount: 14,
    severelyStuntedCount: 2,
    underweightCount: 11,
    wastingCount: 7,
    priorityLevel: 'Sedang',
    koordinatAnomali: false,
    updateTerakhir: '23 Feb 2026, 15:10 WIB',
  },
  {
    id: 'pos-flamboyan-05',
    nama: 'Posyandu Flamboyan 05',
    desa: 'Desa Bojongmalaka',
    kecamatan: 'Kec. Baleendah',
    wilayahId: 'wil-baleendah',
    puskesmas: 'Puskesmas Baleendah',
    latitude: -7.0074,
    longitude: 107.6485,
    sasaranBalita: 104,
    balitaDiukur: 97,
    stuntingCount: 12,
    severelyStuntedCount: 2,
    underweightCount: 10,
    wastingCount: 6,
    priorityLevel: 'Sedang',
    koordinatAnomali: false,
    updateTerakhir: '23 Feb 2026, 13:55 WIB',
  },
  {
    id: 'pos-dahlia-03',
    nama: 'Posyandu Dahlia 03',
    desa: 'Desa Buahbatu',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    latitude: -6.9685,
    longitude: 107.6531,
    sasaranBalita: 102,
    balitaDiukur: 99,
    stuntingCount: 8,
    severelyStuntedCount: 1,
    underweightCount: 7,
    wastingCount: 4,
    priorityLevel: 'Rendah',
    koordinatAnomali: false,
    updateTerakhir: '22 Feb 2026, 11:30 WIB',
  },
  {
    id: 'pos-cempaka-06',
    nama: 'Posyandu Cempaka 06',
    desa: 'Desa Cangkuang Wetan',
    kecamatan: 'Kec. Dayeuhkolot',
    wilayahId: 'wil-dayeuhkolot',
    puskesmas: 'Puskesmas Dayeuhkolot',
    latitude: -6.9922,
    longitude: 107.6032,
    sasaranBalita: 96,
    balitaDiukur: 91,
    stuntingCount: 6,
    severelyStuntedCount: 0,
    underweightCount: 5,
    wastingCount: 3,
    priorityLevel: 'Rendah',
    koordinatAnomali: true,
    catatanAnomali: 'Perlu verifikasi titik koordinat gedung posyandu baru.',
    updateTerakhir: '22 Feb 2026, 10:15 WIB',
  },
  {
    id: 'pos-teratai-08',
    nama: 'Posyandu Teratai 08',
    desa: 'Desa Cipagalo',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    latitude: -6.9838,
    longitude: 107.6512,
    sasaranBalita: 84,
    balitaDiukur: 82,
    stuntingCount: 0,
    severelyStuntedCount: 0,
    underweightCount: 2,
    wastingCount: 1,
    priorityLevel: 'Nol',
    koordinatAnomali: false,
    updateTerakhir: '24 Feb 2026, 07:50 WIB',
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: balita + antropometri (nilai WHO LMS dari backend)
// =========================================================================
const INITIAL_BALITA = [
  {
    id: 'blt-001',
    kodeLokal: 'BLT-BDG-2026-0142',
    nama: 'Alya Putri Ramadhani',
    nikMasked: '3204********0012',
    jenisKelamin: 'Perempuan',
    usiaBulan: 24,
    tanggalLahir: '14 Feb 2024',
    namaIbu: 'Siti Aminah',
    posyanduId: 'pos-melati-04',
    posyandu: 'Posyandu Melati 04',
    desa: 'Desa Lengkong',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    statusVerifikasi: 'Perlu Verifikasi',
    whoLmsRefVersion: 'WHO Child Growth Standards 2006 (LMS Backend v2.1)',
    pengukuranTerakhir: {
      tanggal: '22 Feb 2026',
      beratKg: 9.4,
      tinggiCm: 79.1,
      haz: -2.48,
      hazStatus: 'Pendek (Stunting)',
      waz: -1.92,
      wazStatus: 'Berat Badan Normal',
      whz: -0.84,
      whzStatus: 'Gizi Baik',
      kaderPencatat: 'Rina Kusuma (Kader Posyandu)',
    },
    riwayatPengukuran: [
      { bulan: 'Sep 25', tanggal: '18 Sep 2025', usiaBulan: 19, beratKg: 8.6, tinggiCm: 76.2, haz: -2.21, waz: -1.88, whz: -0.95 },
      { bulan: 'Okt 25', tanggal: '19 Okt 2025', usiaBulan: 20, beratKg: 8.8, tinggiCm: 76.9, haz: -2.29, waz: -1.85, whz: -0.91 },
      { bulan: 'Nov 25', tanggal: '20 Nov 2025', usiaBulan: 21, beratKg: 9.0, tinggiCm: 77.4, haz: -2.35, waz: -1.89, whz: -0.88 },
      { bulan: 'Des 25', tanggal: '18 Des 2025', usiaBulan: 22, beratKg: 9.1, tinggiCm: 78.0, haz: -2.41, waz: -1.94, whz: -0.89 },
      { bulan: 'Jan 26', tanggal: '21 Jan 2026', usiaBulan: 23, beratKg: 9.2, tinggiCm: 78.5, haz: -2.45, waz: -1.93, whz: -0.86 },
      { bulan: 'Feb 26', tanggal: '22 Feb 2026', usiaBulan: 24, beratKg: 9.4, tinggiCm: 79.1, haz: -2.48, waz: -1.92, whz: -0.84 },
    ],
  },
  {
    id: 'blt-002',
    kodeLokal: 'BLT-BDG-2026-0148',
    nama: 'Muhammad Rayyan Pratama',
    nikMasked: '3204********0087',
    jenisKelamin: 'Laki-laki',
    usiaBulan: 18,
    tanggalLahir: '10 Agu 2024',
    namaIbu: 'Nani Suryani',
    posyanduId: 'pos-mawar-02',
    posyandu: 'Posyandu Mawar 02',
    desa: 'Desa Cipagalo',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    puskesmas: 'Puskesmas Bojongsoang',
    statusVerifikasi: 'Perlu Verifikasi',
    whoLmsRefVersion: 'WHO Child Growth Standards 2006 (LMS Backend v2.1)',
    pengukuranTerakhir: {
      tanggal: '23 Feb 2026',
      beratKg: 8.1,
      tinggiCm: 74.2,
      haz: -3.14,
      hazStatus: 'Sangat Pendek (Stunting Berat)',
      waz: -2.61,
      wazStatus: 'Berat Badan Kurang',
      whz: -1.55,
      whzStatus: 'Gizi Baik',
      kaderPencatat: 'Yuni Kartika (Kader Posyandu)',
    },
    riwayatPengukuran: [
      { bulan: 'Sep 25', tanggal: '15 Sep 2025', usiaBulan: 13, beratKg: 7.4, tinggiCm: 71.1, haz: -2.85, waz: -2.40, whz: -1.42 },
      { bulan: 'Okt 25', tanggal: '16 Okt 2025', usiaBulan: 14, beratKg: 7.5, tinggiCm: 71.8, haz: -2.92, waz: -2.48, whz: -1.48 },
      { bulan: 'Nov 25', tanggal: '17 Nov 2025', usiaBulan: 15, beratKg: 7.7, tinggiCm: 72.4, haz: -2.99, waz: -2.51, whz: -1.50 },
      { bulan: 'Des 25', tanggal: '16 Des 2025', usiaBulan: 16, beratKg: 7.8, tinggiCm: 73.0, haz: -3.05, waz: -2.55, whz: -1.52 },
      { bulan: 'Jan 26', tanggal: '18 Jan 2026', usiaBulan: 17, beratKg: 7.9, tinggiCm: 73.6, haz: -3.10, waz: -2.59, whz: -1.54 },
      { bulan: 'Feb 26', tanggal: '23 Feb 2026', usiaBulan: 18, beratKg: 8.1, tinggiCm: 74.2, haz: -3.14, waz: -2.61, whz: -1.55 },
    ],
  },
  {
    id: 'blt-003',
    kodeLokal: 'BLT-BDG-2026-0155',
    nama: 'Nadine Azzahra',
    nikMasked: '3204********0129',
    jenisKelamin: 'Perempuan',
    usiaBulan: 30,
    tanggalLahir: '05 Agu 2023',
    namaIbu: 'Lilis Kurniasih',
    posyanduId: 'pos-anggrek-07',
    posyandu: 'Posyandu Anggrek 07',
    desa: 'Desa Citeureup',
    kecamatan: 'Kec. Dayeuhkolot',
    wilayahId: 'wil-dayeuhkolot',
    puskesmas: 'Puskesmas Dayeuhkolot',
    statusVerifikasi: 'Terverifikasi',
    whoLmsRefVersion: 'WHO Child Growth Standards 2006 (LMS Backend v2.1)',
    pengukuranTerakhir: {
      tanggal: '21 Feb 2026',
      beratKg: 10.2,
      tinggiCm: 84.0,
      haz: -2.18,
      hazStatus: 'Pendek (Stunting)',
      waz: -2.06,
      wazStatus: 'Berat Badan Kurang',
      whz: -1.24,
      whzStatus: 'Gizi Baik',
      kaderPencatat: 'Euis Rohayati (Kader Posyandu)',
    },
    riwayatPengukuran: [
      { bulan: 'Sep 25', tanggal: '12 Sep 2025', usiaBulan: 25, beratKg: 9.5, tinggiCm: 81.4, haz: -2.30, waz: -2.12, whz: -1.30 },
      { bulan: 'Okt 25', tanggal: '14 Okt 2025', usiaBulan: 26, beratKg: 9.6, tinggiCm: 82.0, haz: -2.27, waz: -2.10, whz: -1.28 },
      { bulan: 'Nov 25', tanggal: '15 Nov 2025', usiaBulan: 27, beratKg: 9.8, tinggiCm: 82.5, haz: -2.25, waz: -2.09, whz: -1.26 },
      { bulan: 'Des 25', tanggal: '14 Des 2025', usiaBulan: 28, beratKg: 9.9, tinggiCm: 83.0, haz: -2.23, waz: -2.08, whz: -1.25 },
      { bulan: 'Jan 26', tanggal: '18 Jan 2026', usiaBulan: 29, beratKg: 10.1, tinggiCm: 83.5, haz: -2.20, waz: -2.07, whz: -1.24 },
      { bulan: 'Feb 26', tanggal: '21 Feb 2026', usiaBulan: 30, beratKg: 10.2, tinggiCm: 84.0, haz: -2.18, waz: -2.06, whz: -1.24 },
    ],
  },
  {
    id: 'blt-004',
    kodeLokal: 'BLT-BDG-2026-0161',
    nama: 'Raffa Alfarizi',
    nikMasked: '3204********0194',
    jenisKelamin: 'Laki-laki',
    usiaBulan: 14,
    tanggalLahir: '19 Des 2024',
    namaIbu: 'Wulan Dari',
    posyanduId: 'pos-kenanga-01',
    posyandu: 'Posyandu Kenanga 01',
    desa: 'Kel. Baleendah',
    kecamatan: 'Kec. Baleendah',
    wilayahId: 'wil-baleendah',
    puskesmas: 'Puskesmas Baleendah',
    statusVerifikasi: 'Terverifikasi',
    whoLmsRefVersion: 'WHO Child Growth Standards 2006 (LMS Backend v2.1)',
    pengukuranTerakhir: {
      tanggal: '23 Feb 2026',
      beratKg: 9.8,
      tinggiCm: 77.6,
      haz: -0.32,
      hazStatus: 'Normal',
      waz: -0.25,
      wazStatus: 'Berat Badan Normal',
      whz: -0.14,
      whzStatus: 'Gizi Baik',
      kaderPencatat: 'Tuti Haryati (Kader Posyandu)',
    },
    riwayatPengukuran: [
      { bulan: 'Sep 25', tanggal: '16 Sep 2025', usiaBulan: 9, beratKg: 8.6, tinggiCm: 72.0, haz: -0.40, waz: -0.31, whz: -0.18 },
      { bulan: 'Okt 25', tanggal: '17 Okt 2025', usiaBulan: 10, beratKg: 8.9, tinggiCm: 73.2, haz: -0.38, waz: -0.30, whz: -0.16 },
      { bulan: 'Nov 25', tanggal: '18 Nov 2025', usiaBulan: 11, beratKg: 9.1, tinggiCm: 74.3, haz: -0.37, waz: -0.28, whz: -0.15 },
      { bulan: 'Des 25', tanggal: '17 Des 2025', usiaBulan: 12, beratKg: 9.3, tinggiCm: 75.4, haz: -0.35, waz: -0.27, whz: -0.15 },
      { bulan: 'Jan 26', tanggal: '19 Jan 2026', usiaBulan: 13, beratKg: 9.6, tinggiCm: 76.5, haz: -0.33, waz: -0.26, whz: -0.14 },
      { bulan: 'Feb 26', tanggal: '23 Feb 2026', usiaBulan: 14, beratKg: 9.8, tinggiCm: 77.6, haz: -0.32, waz: -0.25, whz: -0.14 },
    ],
  },
  {
    id: 'blt-005',
    kodeLokal: 'BLT-BDG-2026-0174',
    nama: 'Salsabila Khairunnisa',
    nikMasked: '3204********0245',
    jenisKelamin: 'Perempuan',
    usiaBulan: 36,
    tanggalLahir: '11 Feb 2023',
    namaIbu: 'Dewi Rahmawati',
    posyanduId: 'pos-flamboyan-05',
    posyandu: 'Posyandu Flamboyan 05',
    desa: 'Desa Bojongmalaka',
    kecamatan: 'Kec. Baleendah',
    wilayahId: 'wil-baleendah',
    puskesmas: 'Puskesmas Baleendah',
    statusVerifikasi: 'Perlu Verifikasi',
    whoLmsRefVersion: 'WHO Child Growth Standards 2006 (LMS Backend v2.1)',
    pengukuranTerakhir: {
      tanggal: '23 Feb 2026',
      beratKg: 10.6,
      tinggiCm: 91.2,
      haz: -1.12,
      hazStatus: 'Normal',
      waz: -2.28,
      wazStatus: 'Berat Badan Kurang',
      whz: -2.41,
      whzStatus: 'Gizi Kurang (Wasting)',
      kaderPencatat: 'Tuti Haryati (Kader Posyandu)',
    },
    riwayatPengukuran: [
      { bulan: 'Sep 25', tanggal: '11 Sep 2025', usiaBulan: 31, beratKg: 10.3, tinggiCm: 88.2, haz: -1.18, waz: -2.14, whz: -2.18 },
      { bulan: 'Okt 25', tanggal: '12 Okt 2025', usiaBulan: 32, beratKg: 10.4, tinggiCm: 88.8, haz: -1.17, waz: -2.17, whz: -2.22 },
      { bulan: 'Nov 25', tanggal: '14 Nov 2025', usiaBulan: 33, beratKg: 10.4, tinggiCm: 89.4, haz: -1.15, waz: -2.20, whz: -2.28 },
      { bulan: 'Des 25', tanggal: '15 Des 2025', usiaBulan: 34, beratKg: 10.5, tinggiCm: 90.0, haz: -1.14, waz: -2.22, whz: -2.33 },
      { bulan: 'Jan 26', tanggal: '17 Jan 2026', usiaBulan: 35, beratKg: 10.5, tinggiCm: 90.6, haz: -1.13, waz: -2.25, whz: -2.37 },
      { bulan: 'Feb 26', tanggal: '23 Feb 2026', usiaBulan: 36, beratKg: 10.6, tinggiCm: 91.2, haz: -1.12, waz: -2.28, whz: -2.41 },
    ],
  },
];

// Potensi duplikasi NIK (blind index hash HMAC di backend - tanpa membuka NIK asli)
const INITIAL_DUPLICATES = [
  {
    id: 'dup-01',
    blindIndexPrefix: 'hmac_sha256:9f84c2...e10a',
    nikMasked: '3204********0012',
    recordA: {
      kode: 'BLT-BDG-2026-0142',
      nama: 'Alya Putri Ramadhani',
      posyandu: 'Posyandu Melati 04',
      terakhirUkur: '22 Feb 2026',
    },
    recordB: {
      kode: 'BLT-BDG-2026-0199',
      nama: 'Alya P. Ramadhani',
      posyandu: 'Posyandu Mawar 02',
      terakhirUkur: '10 Jan 2026',
    },
    status: 'Menunggu Tinjauan',
  },
  {
    id: 'dup-02',
    blindIndexPrefix: 'hmac_sha256:4a17d9...7b3f',
    nikMasked: '3204********0129',
    recordA: {
      kode: 'BLT-BDG-2026-0155',
      nama: 'Nadine Azzahra',
      posyandu: 'Posyandu Anggrek 07',
      terakhirUkur: '21 Feb 2026',
    },
    recordB: {
      kode: 'BLT-BDG-2026-0211',
      nama: 'Nadin Azahra',
      posyandu: 'Posyandu Cempaka 06',
      terakhirUkur: '15 Des 2025',
    },
    status: 'Menunggu Tinjauan',
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: measurement_revisions & konflik sinkronisasi offline
// =========================================================================
const INITIAL_CONFLICTS = [
  {
    id: 'knf-001',
    kodeKonflik: 'KNF-2026-041',
    balitaId: 'blt-001',
    namaBalita: 'Alya Putri Ramadhani',
    nikMasked: '3204********0012',
    posyandu: 'Posyandu Melati 04',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    tanggalPengukuran: '22 Feb 2026',
    jenisKonflik: 'Perbedaan Tinggi Badan > 1,5 cm (Multi-Perangkat)',
    status: 'Menunggu Keputusan',
    versiLama: {
      sumber: 'Perangkat Kader A (Flutter Offline #DEV-04)',
      waktuCatat: '22 Feb 2026, 08:25 WIB',
      waktuSinkron: '22 Feb 2026, 09:10 WIB',
      beratKg: 9.4,
      tinggiCm: 79.1,
      haz: -2.48,
      hazStatus: 'Pendek (Stunting)',
      waz: -1.92,
      whz: -0.84,
    },
    versiBaru: {
      sumber: 'Perangkat Kader B (Flutter Offline #DEV-11)',
      waktuCatat: '22 Feb 2026, 08:40 WIB',
      waktuSinkron: '22 Feb 2026, 10:05 WIB',
      beratKg: 9.5,
      tinggiCm: 81.2,
      haz: -1.78,
      hazStatus: 'Normal',
      waz: -1.84,
      whz: -1.16,
    },
    revisiLog: [
      {
        waktu: '22 Feb 2026, 10:05 WIB',
        aktor: 'Sistem Sinkronisasi Laravel',
        aksi: 'Deteksi konflik sinkronisasi pada entitas antropometri (selisih TB 2,1 cm). Nilai aktif ditahan untuk verifikasi Bidan.',
      },
    ],
  },
  {
    id: 'knf-002',
    kodeKonflik: 'KNF-2026-042',
    balitaId: 'blt-002',
    namaBalita: 'Muhammad Rayyan Pratama',
    nikMasked: '3204********0087',
    posyandu: 'Posyandu Mawar 02',
    kecamatan: 'Kec. Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    tanggalPengukuran: '23 Feb 2026',
    jenisKonflik: 'Perbedaan Berat Badan > 0,8 kg (Sinkronisasi Tertunda)',
    status: 'Menunggu Keputusan',
    versiLama: {
      sumber: 'Perangkat Kader C (Flutter Offline #DEV-07)',
      waktuCatat: '23 Feb 2026, 09:05 WIB',
      waktuSinkron: '23 Feb 2026, 09:20 WIB',
      beratKg: 8.1,
      tinggiCm: 74.2,
      haz: -3.14,
      hazStatus: 'Sangat Pendek (Stunting Berat)',
      waz: -2.61,
      whz: -1.55,
    },
    versiBaru: {
      sumber: 'Perangkat Kader D (Flutter Offline #DEV-15)',
      waktuCatat: '23 Feb 2026, 09:18 WIB',
      waktuSinkron: '23 Feb 2026, 11:42 WIB',
      beratKg: 9.0,
      tinggiCm: 74.5,
      haz: -3.02,
      hazStatus: 'Sangat Pendek (Stunting Berat)',
      waz: -1.89,
      whz: -0.45,
    },
    revisiLog: [
      {
        waktu: '23 Feb 2026, 11:42 WIB',
        aktor: 'Sistem Sinkronisasi Laravel',
        aksi: 'Deteksi konflik sinkronisasi (selisih BB 0,9 kg). Status pengukuran ditandai memerlukan tinjauan Bidan/Koordinator.',
      },
    ],
  },
  {
    id: 'knf-003',
    kodeKonflik: 'KNF-2026-039',
    balitaId: 'blt-003',
    namaBalita: 'Nadine Azzahra',
    nikMasked: '3204********0129',
    posyandu: 'Posyandu Anggrek 07',
    kecamatan: 'Kec. Dayeuhkolot',
    wilayahId: 'wil-dayeuhkolot',
    tanggalPengukuran: '21 Feb 2026',
    jenisKonflik: 'Revisi Pengukuran Ulang oleh Bidan',
    status: 'Terselesaikan',
    versiLama: {
      sumber: 'Perangkat Kader E (Flutter Offline #DEV-19)',
      waktuCatat: '21 Feb 2026, 08:15 WIB',
      waktuSinkron: '21 Feb 2026, 08:40 WIB',
      beratKg: 10.2,
      tinggiCm: 82.4,
      haz: -2.68,
      hazStatus: 'Pendek (Stunting)',
      waz: -2.06,
      whz: -0.92,
    },
    versiBaru: {
      sumber: 'Pengukuran Ulang Bidan (Stadiometer Terkalibrasi)',
      waktuCatat: '21 Feb 2026, 10:15 WIB',
      waktuSinkron: '21 Feb 2026, 10:16 WIB',
      beratKg: 10.2,
      tinggiCm: 84.0,
      haz: -2.18,
      hazStatus: 'Pendek (Stunting)',
      waz: -2.06,
      whz: -1.24,
    },
    keputusanFinal: {
      pilihan: 'Versi Baru',
      alasan: 'Pengukuran ulang dengan stadiometer terkalibrasi tanpa alas kaki menunjukkan 84,0 cm.',
      diputuskanOleh: 'Bd. Ratna Dewi, S.Tr.Keb',
      waktuKeputusan: '21 Feb 2026, 10:30 WIB',
    },
    revisiLog: [
      {
        waktu: '21 Feb 2026, 10:16 WIB',
        aktor: 'Sistem Sinkronisasi Laravel',
        aksi: 'Konflik selisih TB 1,6 cm tercatat pada measurement_revisions.',
      },
      {
        waktu: '21 Feb 2026, 10:30 WIB',
        aktor: 'Bd. Ratna Dewi, S.Tr.Keb (Bidan/Koordinator)',
        aksi: 'Menetapkan Versi Baru sebagai nilai aktif dan memicu hitung ulang WHO LMS backend.',
      },
    ],
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: dapur_mbg (aktif saja, jarak garis lurus PostGIS)
// =========================================================================
const DAPUR_MBG_LIST = [
  {
    id: 'mbg-01',
    nama: 'Dapur MBG Bojongsoang Sentral',
    alamat: 'Jl. Raya Bojongsoang No. 114, Kab. Bandung',
    kecamatan: 'Kec. Bojongsoang',
    latitude: -6.9768,
    longitude: 107.6365,
    statusOperasional: 'Aktif',
    kapasitasPorsiHarian: 3200,
    terpakaiPorsi: 2150,
    penanggungJawab: 'SPPG Bojongsoang 01',
    jarakPerZonaMeters: {
      'pos-melati-04': 595,
      'pos-mawar-02': 740,
      'pos-anggrek-07': 2970,
      'pos-kenanga-01': 2730,
      'pos-flamboyan-05': 3650,
    },
  },
  {
    id: 'mbg-02',
    nama: 'Dapur MBG Dayeuhkolot Mandiri',
    alamat: 'Jl. Moch. Toha KM 8, Dayeuhkolot, Kab. Bandung',
    kecamatan: 'Kec. Dayeuhkolot',
    latitude: -6.9852,
    longitude: 107.6194,
    statusOperasional: 'Aktif',
    kapasitasPorsiHarian: 2800,
    terpakaiPorsi: 1840,
    penanggungJawab: 'SPPG Dayeuhkolot 02',
    jarakPerZonaMeters: {
      'pos-melati-04': 2700,
      'pos-mawar-02': 1365,
      'pos-anggrek-07': 895,
      'pos-kenanga-01': 2390,
      'pos-flamboyan-05': 4050,
    },
  },
  {
    id: 'mbg-03',
    nama: 'Dapur MBG Baleendah Sejahtera',
    alamat: 'Jl. Adipati Agung No. 42, Baleendah, Kab. Bandung',
    kecamatan: 'Kec. Baleendah',
    latitude: -7.0021,
    longitude: 107.6382,
    statusOperasional: 'Aktif',
    kapasitasPorsiHarian: 3000,
    terpakaiPorsi: 1920,
    penanggungJawab: 'SPPG Baleendah 01',
    jarakPerZonaMeters: {
      'pos-melati-04': 3120,
      'pos-mawar-02': 2620,
      'pos-anggrek-07': 3430,
      'pos-kenanga-01': 495,
      'pos-flamboyan-05': 1280,
    },
  },
  {
    id: 'mbg-04',
    nama: 'Dapur MBG Buahbatu Ciganitri',
    alamat: 'Jl. Ciganitri Raya No. 18, Bojongsoang, Kab. Bandung',
    kecamatan: 'Kec. Bojongsoang',
    latitude: -6.9708,
    longitude: 107.6498,
    statusOperasional: 'Aktif',
    kapasitasPorsiHarian: 2500,
    terpakaiPorsi: 1610,
    penanggungJawab: 'SPPG Buahbatu 03',
    jarakPerZonaMeters: {
      'pos-melati-04': 1020,
      'pos-mawar-02': 2350,
      'pos-anggrek-07': 4590,
      'pos-kenanga-01': 3820,
      'pos-flamboyan-05': 4070,
    },
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: users, roles, user_wilayah_assignments
// =========================================================================
const INITIAL_USERS = [
  {
    id: 'usr-dinkes',
    nama: 'dr. Ratna Sari, M.KM',
    email: 'ratna.sari@dinkes.bandungkab.go.id',
    role: ROLES.DINAS_KESEHATAN_KABUPATEN,
    wilayah: 'Kabupaten Bandung (Seluruh Wilayah)',
    wilayahId: 'semua',
    status: 'Aktif',
    loginTerakhir: '24 Feb 2026, 08:12 WIB',
    perangkat: 'Web Browser (Sanctum Session)',
  },
  {
    id: 'usr-kapus',
    nama: 'dr. Hendra Wijaya',
    email: 'hendra.wijaya@puskesmas-bojongsoang.go.id',
    role: ROLES.KEPALA_PUSKESMAS,
    wilayah: 'Puskesmas Bojongsoang',
    wilayahId: 'wil-bojongsoang',
    status: 'Aktif',
    loginTerakhir: '24 Feb 2026, 07:48 WIB',
    perangkat: 'Web Browser (Sanctum Session)',
  },
  {
    id: 'usr-bidan',
    nama: 'Bd. Ratna Dewi, S.Tr.Keb',
    email: 'ratna.dewi@puskesmas-bojongsoang.go.id',
    role: ROLES.BIDAN_KOORDINATOR,
    wilayah: 'Puskesmas Bojongsoang (Desa Lengkong & Cipagalo)',
    wilayahId: 'wil-bojongsoang',
    status: 'Aktif',
    loginTerakhir: '24 Feb 2026, 08:30 WIB',
    perangkat: 'Web Browser (Sanctum Session)',
  },
  {
    id: 'usr-admin',
    nama: 'Budi Santoso, S.Kom',
    email: 'budi.santoso@diskominfo.bandungkab.go.id',
    role: ROLES.ADMINISTRATOR_SISTEM,
    wilayah: 'Administrasi Sistem Kabupaten Bandung',
    wilayahId: 'semua',
    status: 'Aktif',
    loginTerakhir: '24 Feb 2026, 08:05 WIB',
    perangkat: 'Web Browser (Sanctum Session)',
  },
  {
    id: 'usr-kader-1',
    nama: 'Rina Kusuma',
    email: 'rina.kusuma@posyandu-melati04.id',
    role: ROLES.KADER_POSYANDU,
    wilayah: 'Posyandu Melati 04 (Desa Lengkong)',
    wilayahId: 'wil-bojongsoang',
    status: 'Aktif',
    loginTerakhir: '24 Feb 2026, 09:05 WIB',
    perangkat: 'Aplikasi Mobile Flutter Offline-First',
  },
  {
    id: 'usr-kader-2',
    nama: 'Euis Rohayati',
    email: 'euis.rohayati@posyandu-anggrek07.id',
    role: ROLES.KADER_POSYANDU,
    wilayah: 'Posyandu Anggrek 07 (Desa Citeureup)',
    wilayahId: 'wil-dayeuhkolot',
    status: 'Nonaktif',
    loginTerakhir: '12 Jan 2026, 11:20 WIB',
    perangkat: 'Aplikasi Mobile Flutter Offline-First (Token Dicabut)',
  },
];

// =========================================================================
// ENTITAS KONSEPTUAL: sync_logs & audit_logs
// =========================================================================
const SYNC_LOGS = [
  {
    id: 'syn-01',
    posyandu: 'Posyandu Melati 04',
    kader: 'Rina Kusuma',
    jumlahRekaman: 34,
    status: 'Berhasil',
    konflikTerdeteksi: 1,
    waktu: '24 Feb 2026, 09:15 WIB',
  },
  {
    id: 'syn-02',
    posyandu: 'Posyandu Mawar 02',
    kader: 'Yuni Kartika',
    jumlahRekaman: 29,
    status: 'Berhasil (Ada Konflik)',
    konflikTerdeteksi: 1,
    waktu: '24 Feb 2026, 08:42 WIB',
  },
  {
    id: 'syn-03',
    posyandu: 'Posyandu Anggrek 07',
    kader: 'Euis Rohayati',
    jumlahRekaman: 27,
    status: 'Berhasil',
    konflikTerdeteksi: 0,
    waktu: '23 Feb 2026, 16:20 WIB',
  },
];

const INITIAL_AUDIT_LOGS = [
  {
    id: 'aud-01',
    waktu: '24 Feb 2026, 08:32 WIB',
    aktor: 'dr. Ratna Sari, M.KM',
    peran: ROLES.DINAS_KESEHATAN_KABUPATEN,
    entitas: 'zone_analysis',
    aksi: 'Menjalankan ulang analisis zona prioritas PostGIS (radius 2.000 m).',
    status: 'Berhasil',
  },
  {
    id: 'aud-02',
    waktu: '23 Feb 2026, 15:40 WIB',
    aktor: 'Budi Santoso, S.Kom',
    peran: ROLES.ADMINISTRATOR_SISTEM,
    entitas: 'users',
    aksi: 'Menonaktifkan akun Kader Posyandu (usr-kader-2) dan mencabut token Sanctum.',
    status: 'Berhasil',
  },
  {
    id: 'aud-03',
    waktu: '21 Feb 2026, 10:30 WIB',
    aktor: 'Bd. Ratna Dewi, S.Tr.Keb',
    peran: ROLES.BIDAN_KOORDINATOR,
    entitas: 'measurement_revisions',
    aksi: 'Menetapkan nilai final KNF-2026-039 (Versi Baru) dan memicu hitung ulang WHO LMS.',
    status: 'Berhasil',
  },
  {
    id: 'aud-04',
    waktu: '20 Feb 2026, 09:12 WIB',
    aktor: 'Budi Santoso, S.Kom',
    peran: ROLES.ADMINISTRATOR_SISTEM,
    entitas: 'balita',
    aksi: 'Percobaan akses data individu balita ditolak oleh kebijakan privasi backend (HTTP 403).',
    status: 'Ditolak (403)',
  },
];

// Mutable in-memory store (session lives in memory, never localStorage)
const state = {
  currentUser: INITIAL_USERS[0], // Default preview: Dinas Kesehatan Kabupaten
  balita: INITIAL_BALITA.map((item) => ({ ...item })),
  duplicates: INITIAL_DUPLICATES.map((item) => ({ ...item })),
  conflicts: INITIAL_CONFLICTS.map((item) => ({ ...item, revisiLog: [...item.revisiLog] })),
  users: INITIAL_USERS.map((item) => ({ ...item })),
  auditLogs: INITIAL_AUDIT_LOGS.map((item) => ({ ...item })),
  radiusMeters: 2000,
  lastZoneRunAt: '24 Feb 2026, 08:32 WIB',
};

function assertAuthenticated() {
  if (!state.currentUser) {
    throw new ApiError('Sesi Anda telah berakhir. Silakan masuk kembali.', 401, 'UNAUTHENTICATED');
  }
  return state.currentUser;
}

function assertRolePermission(permissionKey, customMessage) {
  const user = assertAuthenticated();
  const perms = getPermissionsForRole(user.role);
  if (!perms[permissionKey]) {
    throw new ApiError(
      customMessage || 'Anda tidak memiliki hak akses untuk mengakses fitur atau data ini.',
      403,
      'FORBIDDEN'
    );
  }
  return user;
}

function filterPosyanduByParams(params = {}) {
  let list = [...POSYANDU_RECORDS];
  if (params.wilayah && params.wilayah !== 'semua') {
    list = list.filter((p) => p.wilayahId === params.wilayah || p.kecamatan === params.wilayah);
  }
  if (params.puskesmas && params.puskesmas !== 'semua') {
    list = list.filter((p) => p.puskesmas === params.puskesmas);
  }
  if (params.posyandu && params.posyandu !== 'semua') {
    list = list.filter((p) => p.id === params.posyandu || p.nama === params.posyandu);
  }
  return list;
}

function buildZoneAnalysisPayload(radiusMeters, params = {}) {
  const posList = filterPosyanduByParams(params);
  // Simulasi backend PostGIS: ST_Buffer / ST_DWithin SRID 4326
  const scaleFactor = radiusMeters / 2000;
  const zones = posList
    .filter((p) => p.stuntingCount > 0)
    .map((p, idx) => {
      const kasusDalamBuffer = Math.round(p.stuntingCount * (0.85 + 0.15 * scaleFactor));
      const prevalensiPct = Number(((p.stuntingCount / p.balitaDiukur) * 100).toFixed(1));
      const skorPrioritas = Number(
        (prevalensiPct * 2.1 + kasusDalamBuffer * 1.35 + (p.severelyStuntedCount || 0) * 3.2).toFixed(1)
      );
      return {
        id: `zona-${p.id}`,
        peringkat: idx + 1,
        posyanduId: p.id,
        namaZona: `Zona ${p.nama}`,
        posyandu: p.nama,
        desa: p.desa,
        kecamatan: p.kecamatan,
        wilayahId: p.wilayahId,
        puskesmas: p.puskesmas,
        latitude: p.latitude,
        longitude: p.longitude,
        radiusMeters,
        balitaDiukur: p.balitaDiukur,
        kasusStunting: p.stuntingCount,
        kasusDalamBuffer,
        prevalensiPct,
        skorPrioritas,
        priorityLevel: p.priorityLevel,
        bufferGeoJson: createGeoJsonCirclePolygon(p.latitude, p.longitude, radiusMeters),
        dapurTerdekatCount: DAPUR_MBG_LIST.filter(
          (d) => (d.jarakPerZonaMeters[p.id] || 9999) <= 6000
        ).length,
      };
    })
    .sort((a, b) => b.skorPrioritas - a.skorPrioritas)
    .map((z, idx) => ({ ...z, peringkat: idx + 1 }));

  return {
    radiusMeters,
    srid: 4326,
    metodeSpasial: 'PostGIS ST_Buffer / ST_DWithin (Geografi WGS84)',
    lastUpdatedAt: state.lastZoneRunAt,
    wilayahGeoJson: WILAYAH_LIST,
    zones,
  };
}

export const mockApiAdapter = {
  async login({ email, password }) {
    await simulateDelay(260);
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (normalizedEmail === 'offline@test.id') {
      throw new ApiError('Tidak dapat terhubung ke server API. Periksa koneksi jaringan Anda.', 0, 'NETWORK_ERROR');
    }

    const matched = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!matched || password !== 'Stunting2026!') {
      throw new ApiError('Email atau kata sandi yang Anda masukkan tidak sesuai.', 401, 'INVALID_CREDENTIALS');
    }

    if (matched.status !== 'Aktif') {
      throw new ApiError('Akun Anda saat ini berstatus Nonaktif. Hubungi Administrator Sistem.', 403, 'ACCOUNT_INACTIVE');
    }

    if (matched.role === ROLES.KADER_POSYANDU) {
      throw new ApiError(
        'Akun Kader Posyandu digunakan pada Aplikasi Mobile Flutter Offline-First, bukan pada WebGIS Dashboard.',
        403,
        'MOBILE_ONLY_ROLE'
      );
    }

    state.currentUser = { ...matched, loginTerakhir: getCurrentWibTimestamp() };
    return { user: state.currentUser };
  },

  async logout() {
    await simulateDelay(120);
    state.currentUser = null;
    return { message: 'Berhasil keluar dari sesi.' };
  },

  async getCurrentUser() {
    await simulateDelay(80);
    return state.currentUser ? { user: state.currentUser } : null;
  },

  async switchPreviewRole(roleName) {
    await simulateDelay(100);
    const matched = state.users.find((u) => u.role === roleName && u.status === 'Aktif');
    if (!matched) {
      throw new ApiError('Peran pratinjau tidak ditemukan.', 404, 'ROLE_NOT_FOUND');
    }
    state.currentUser = { ...matched };
    return { user: state.currentUser };
  },

  async getFilterOptions() {
    return {
      wilayah: WILAYAH_LIST.map((w) => ({ id: w.id, nama: w.nama, puskesmas: w.puskesmas })),
      puskesmas: [...new Set(POSYANDU_RECORDS.map((p) => p.puskesmas))],
      posyandu: POSYANDU_RECORDS.map((p) => ({
        id: p.id,
        nama: p.nama,
        wilayahId: p.wilayahId,
        puskesmas: p.puskesmas,
      })),
      periode: ['Februari 2026', 'Januari 2026', 'Desember 2025', 'Triwulan I 2026'],
    };
  },

  async getDashboardSummary(params = {}) {
    await simulateDelay();
    const user = assertRolePermission('canViewDashboard');
    const posList = filterPosyanduByParams(params);
    const totalDiukur = posList.reduce((acc, p) => acc + p.balitaDiukur, 0);
    const totalSasaran = posList.reduce((acc, p) => acc + p.sasaranBalita, 0);
    const totalStunting = posList.reduce((acc, p) => acc + p.stuntingCount, 0);
    const totalSevereStunting = posList.reduce((acc, p) => acc + p.severelyStuntedCount, 0);
    const totalUnderweight = posList.reduce((acc, p) => acc + p.underweightCount, 0);
    const totalWasting = posList.reduce((acc, p) => acc + p.wastingCount, 0);
    const pendingConflicts = state.conflicts.filter((c) => c.status === 'Menunggu Keputusan').length;
    const zoneData = buildZoneAnalysisPayload(state.radiusMeters, params);

    return {
      role: user.role,
      cakupanWilayah: user.wilayah,
      radiusMeters: state.radiusMeters,
      kpi: {
        totalBalitaDiukur: totalDiukur,
        totalSasaranBalita: totalSasaran,
        totalKasusStunting: totalStunting,
        prevalensiStuntingPct: totalDiukur ? Number(((totalStunting / totalDiukur) * 100).toFixed(1)) : 0,
        zonaPrioritasTinggi: zoneData.zones.filter((z) => z.priorityLevel === 'Tinggi').length,
        konflikMenunggu: pendingConflicts,
      },
      whoSummary: {
        haz: {
          label: 'TB/U (HAZ — Stunting)',
          sangatPendek: totalSevereStunting,
          pendek: Math.max(0, totalStunting - totalSevereStunting),
          normal: Math.max(0, totalDiukur - totalStunting),
          totalKasus: totalStunting,
          totalDiukur,
        },
        waz: {
          label: 'BB/U (WAZ — Berat Badan)',
          kurang: totalUnderweight,
          normal: Math.max(0, totalDiukur - totalUnderweight),
          totalKasus: totalUnderweight,
          totalDiukur,
        },
        whz: {
          label: 'BB/TB (WHZ — Wasting)',
          giziKurang: totalWasting,
          giziBaik: Math.max(0, totalDiukur - totalWasting),
          totalKasus: totalWasting,
          totalDiukur,
        },
      },
      posyanduList: posList,
      wilayahGeoJson: WILAYAH_LIST,
      topZones: zoneData.zones.slice(0, 5),
      syncLogs: SYNC_LOGS,
      adminStats: {
        totalPengguna: state.users.length,
        penggunaAktif: state.users.filter((u) => u.status === 'Aktif').length,
        totalWilayah: WILAYAH_LIST.length,
        totalPosyandu: POSYANDU_RECORDS.length,
      },
    };
  },

  async getMonitoringGizi(params = {}) {
    await simulateDelay();
    assertRolePermission('canViewMonitoring');
    if (params.simulateEmpty) {
      return {
        whoLmsSource: 'WHO Child Growth Standards 2006 (Perhitungan Backend)',
        summary: { totalDiukur: 0, hazStunting: 0, hazSevere: 0, wazUnderweight: 0, whzWasting: 0 },
        rows: [],
      };
    }

    const posList = filterPosyanduByParams(params);
    const totalDiukur = posList.reduce((acc, p) => acc + p.balitaDiukur, 0);
    const hazStunting = posList.reduce((acc, p) => acc + p.stuntingCount, 0);
    const hazSevere = posList.reduce((acc, p) => acc + p.severelyStuntedCount, 0);
    const wazUnderweight = posList.reduce((acc, p) => acc + p.underweightCount, 0);
    const whzWasting = posList.reduce((acc, p) => acc + p.wastingCount, 0);

    return {
      whoLmsSource: 'WHO Child Growth Standards 2006 (Perhitungan Backend)',
      summary: { totalDiukur, hazStunting, hazSevere, wazUnderweight, whzWasting },
      rows: posList,
    };
  },

  async getBalitaList(params = {}) {
    await simulateDelay();
    assertRolePermission(
      'canViewBalita',
      'Akses ditolak (HTTP 403): Administrator Sistem tidak memiliki hak akses otomatis terhadap data klinis individu balita sesuai kebijakan privasi kesehatan.'
    );

    let list = [...state.balita];
    if (params.wilayah && params.wilayah !== 'semua') {
      list = list.filter((b) => b.wilayahId === params.wilayah);
    }
    if (params.puskesmas && params.puskesmas !== 'semua') {
      list = list.filter((b) => b.puskesmas === params.puskesmas);
    }
    if (params.posyandu && params.posyandu !== 'semua') {
      list = list.filter((b) => b.posyanduId === params.posyandu);
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (b) =>
          b.nama.toLowerCase().includes(q) ||
          b.kodeLokal.toLowerCase().includes(q) ||
          b.posyandu.toLowerCase().includes(q)
      );
    }

    return {
      items: list,
      duplicates: state.duplicates,
    };
  },

  async verifyBalitaMeasurement(balitaId) {
    await simulateDelay(200);
    const user = assertRolePermission(
      'canVerifyBalita',
      'Hanya Bidan/Koordinator yang berwenang melakukan verifikasi klinis pengukuran balita.'
    );
    const idx = state.balita.findIndex((b) => b.id === balitaId);
    if (idx === -1) {
      throw new ApiError('Data balita tidak ditemukan.', 404, 'NOT_FOUND');
    }
    state.balita[idx] = { ...state.balita[idx], statusVerifikasi: 'Terverifikasi' };
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: user.nama,
      peran: user.role,
      entitas: 'antropometri',
      aksi: `Memverifikasi pengukuran terbaru balita ${state.balita[idx].kodeLokal}.`,
      status: 'Berhasil',
    });
    return { item: state.balita[idx] };
  },

  async resolveDuplicateCandidate(duplicateId, actionLabel) {
    await simulateDelay(200);
    const user = assertRolePermission(
      'canVerifyBalita',
      'Hanya Bidan/Koordinator yang berwenang memutuskan kandidat duplikasi NIK.'
    );
    const idx = state.duplicates.findIndex((d) => d.id === duplicateId);
    if (idx === -1) {
      throw new ApiError('Kandidat duplikasi tidak ditemukan.', 404, 'NOT_FOUND');
    }
    state.duplicates[idx] = { ...state.duplicates[idx], status: actionLabel };
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: user.nama,
      peran: user.role,
      entitas: 'balita',
      aksi: `Menandai kandidat duplikasi ${duplicateId} sebagai "${actionLabel}".`,
      status: 'Berhasil',
    });
    return { item: state.duplicates[idx] };
  },

  async getConflicts(params = {}) {
    await simulateDelay();
    assertRolePermission('canViewKonflik');
    let list = [...state.conflicts];
    if (params.wilayah && params.wilayah !== 'semua') {
      list = list.filter((c) => c.wilayahId === params.wilayah);
    }
    return {
      items: list,
      pendingCount: state.conflicts.filter((c) => c.status === 'Menunggu Keputusan').length,
    };
  },

  async resolveConflict(conflictId, { pilihan, alasan }) {
    await simulateDelay(220);
    const user = assertRolePermission(
      'canResolveKonflik',
      'Hanya Bidan/Koordinator yang berwenang menetapkan keputusan final konflik pengukuran.'
    );
    const idx = state.conflicts.findIndex((c) => c.id === conflictId);
    if (idx === -1) {
      throw new ApiError('Data konflik tidak ditemukan.', 404, 'NOT_FOUND');
    }
    const now = getCurrentWibTimestamp();
    const updated = {
      ...state.conflicts[idx],
      status: 'Terselesaikan',
      keputusanFinal: {
        pilihan,
        alasan,
        diputuskanOleh: user.nama,
        waktuKeputusan: now,
      },
      revisiLog: [
        ...state.conflicts[idx].revisiLog,
        {
          waktu: now,
          aktor: `${user.nama} (${user.role})`,
          aksi: `Menetapkan ${pilihan} sebagai nilai aktif. Alasan: ${alasan}`,
        },
      ],
    };
    state.conflicts[idx] = updated;
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: now,
      aktor: user.nama,
      peran: user.role,
      entitas: 'measurement_revisions',
      aksi: `Menyelesaikan konflik ${updated.kodeKonflik} dengan pilihan ${pilihan}.`,
      status: 'Berhasil',
    });
    return {
      item: updated,
      pendingCount: state.conflicts.filter((c) => c.status === 'Menunggu Keputusan').length,
    };
  },

  async getStuntingMapData(params = {}) {
    await simulateDelay();
    assertRolePermission('canViewPeta');
    if (params.simulateError) {
      throw new ApiError(
        'Gagal memuat lapisan spasial PostGIS dari server. Coba muat ulang halaman.',
        503,
        'GIS_LAYER_UNAVAILABLE'
      );
    }
    if (params.simulateEmpty) {
      return {
        srid: 4326,
        wilayahGeoJson: WILAYAH_LIST,
        posyanduMarkers: [],
      };
    }

    return {
      srid: 4326,
      wilayahGeoJson: WILAYAH_LIST,
      posyanduMarkers: filterPosyanduByParams(params),
    };
  },

  async getZoneAnalysis(params = {}) {
    await simulateDelay();
    assertRolePermission('canViewZona');
    const radius = params.radiusMeters ? Number(params.radiusMeters) : state.radiusMeters;
    return buildZoneAnalysisPayload(radius, params);
  },

  async rerunZoneAnalysis(radiusMeters) {
    await simulateDelay(260);
    const user = assertRolePermission(
      'canManageZona',
      'Hanya Dinas Kesehatan Kabupaten yang berwenang mengubah parameter dan menjalankan ulang analisis zona prioritas.'
    );
    state.radiusMeters = Number(radiusMeters);
    state.lastZoneRunAt = getCurrentWibTimestamp();
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: state.lastZoneRunAt,
      aktor: user.nama,
      peran: user.role,
      entitas: 'zone_analysis',
      aksi: `Menjalankan ulang analisis zona prioritas PostGIS dengan radius ${state.radiusMeters} m.`,
      status: 'Berhasil',
    });
    return buildZoneAnalysisPayload(state.radiusMeters);
  },

  async updateRadiusSetting(radiusMeters) {
    await simulateDelay(200);
    const user = assertRolePermission(
      'canManageUsers',
      'Hanya Administrator Sistem yang berwenang mengubah parameter sistem global.'
    );
    state.radiusMeters = Number(radiusMeters);
    state.lastZoneRunAt = getCurrentWibTimestamp();
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: state.lastZoneRunAt,
      aktor: user.nama,
      peran: user.role,
      entitas: 'zone_analysis',
      aksi: `Memperbarui radius default zona buffer PostGIS menjadi ${state.radiusMeters} m.`,
      status: 'Berhasil',
    });
    return { radiusMeters: state.radiusMeters, updatedAt: state.lastZoneRunAt };
  },

  async getMbgCandidates(params = {}) {
    await simulateDelay();
    assertRolePermission(
      'canViewMbg',
      'Akses ditolak (HTTP 403): Halaman Kandidat Dapur MBG hanya dapat diakses oleh Dinas Kesehatan Kabupaten.'
    );

    const zoneData = buildZoneAnalysisPayload(state.radiusMeters);
    const selectedZoneId = params.zonePosyanduId || zoneData.zones[0]?.posyanduId || 'pos-melati-04';
    const activeZone =
      zoneData.zones.find((z) => z.posyanduId === selectedZoneId) || zoneData.zones[0];

    if (params.simulateEmpty) {
      return {
        activeZone,
        zones: zoneData.zones,
        maxServiceRadiusMeters: 6000,
        candidates: [],
      };
    }

    const candidates = DAPUR_MBG_LIST.filter((d) => d.statusOperasional === 'Aktif')
      .map((d) => {
        const jarakMeters = d.jarakPerZonaMeters[activeZone.posyanduId] || 4250;
        const sisaKapasitas = d.kapasitasPorsiHarian - d.terpakaiPorsi;
        return {
          ...d,
          jarakMeters,
          sisaKapasitas,
          dalamRadiusLayanan: jarakMeters <= 6000,
          metodeJarak: 'PostGIS ST_Distance (Garis Lurus / Geodesik)',
        };
      })
      .sort((a, b) => a.jarakMeters - b.jarakMeters)
      .map((item, idx) => ({ ...item, peringkat: idx + 1 }));

    return {
      activeZone,
      zones: zoneData.zones,
      maxServiceRadiusMeters: 6000,
      candidates,
    };
  },

  async getRekapitulasiWilayah(params = {}) {
    await simulateDelay();
    assertRolePermission('canViewRekap');
    if (params.simulateEmpty) {
      return { level: params.level || 'posyandu', rows: [], totals: null };
    }

    const posList = filterPosyanduByParams(params);
    const level = params.level || 'posyandu';

    let rows = [];
    if (level === 'desa') {
      const grouped = new Map();
      posList.forEach((p) => {
        const key = `${p.desa}|${p.kecamatan}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            id: key,
            nama: p.desa,
            induk: p.kecamatan,
            puskesmas: p.puskesmas,
            jumlahPosyandu: 0,
            sasaranBalita: 0,
            balitaDiukur: 0,
            stuntingCount: 0,
            severelyStuntedCount: 0,
            underweightCount: 0,
            wastingCount: 0,
          });
        }
        const entry = grouped.get(key);
        entry.jumlahPosyandu += 1;
        entry.sasaranBalita += p.sasaranBalita;
        entry.balitaDiukur += p.balitaDiukur;
        entry.stuntingCount += p.stuntingCount;
        entry.severelyStuntedCount += p.severelyStuntedCount;
        entry.underweightCount += p.underweightCount;
        entry.wastingCount += p.wastingCount;
      });
      rows = Array.from(grouped.values());
    } else {
      rows = posList.map((p) => ({
        id: p.id,
        nama: p.nama,
        induk: `${p.desa}, ${p.kecamatan}`,
        puskesmas: p.puskesmas,
        jumlahPosyandu: 1,
        sasaranBalita: p.sasaranBalita,
        balitaDiukur: p.balitaDiukur,
        stuntingCount: p.stuntingCount,
        severelyStuntedCount: p.severelyStuntedCount,
        underweightCount: p.underweightCount,
        wastingCount: p.wastingCount,
      }));
    }

    const totals = rows.reduce(
      (acc, r) => ({
        sasaranBalita: acc.sasaranBalita + r.sasaranBalita,
        balitaDiukur: acc.balitaDiukur + r.balitaDiukur,
        stuntingCount: acc.stuntingCount + r.stuntingCount,
        severelyStuntedCount: acc.severelyStuntedCount + r.severelyStuntedCount,
        underweightCount: acc.underweightCount + r.underweightCount,
        wastingCount: acc.wastingCount + r.wastingCount,
      }),
      {
        sasaranBalita: 0,
        balitaDiukur: 0,
        stuntingCount: 0,
        severelyStuntedCount: 0,
        underweightCount: 0,
        wastingCount: 0,
      }
    );

    return { level, rows, totals };
  },

  async getUsers() {
    await simulateDelay();
    assertRolePermission(
      'canManageUsers',
      'Akses ditolak (HTTP 403): Manajemen Pengguna hanya dapat diakses oleh Administrator Sistem.'
    );
    return { items: [...state.users] };
  },

  async createUser(payload) {
    await simulateDelay(200);
    const actor = assertRolePermission('canManageUsers');
    const exists = state.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new ApiError('Email tersebut sudah terdaftar pada sistem.', 422, 'DUPLICATE_EMAIL');
    }
    const newUser = {
      id: `usr-${Date.now()}`,
      nama: payload.nama.trim(),
      email: payload.email.trim(),
      role: payload.role,
      wilayah: payload.wilayah.trim(),
      wilayahId: 'wil-bojongsoang',
      status: 'Aktif',
      loginTerakhir: 'Belum pernah masuk',
      perangkat:
        payload.role === ROLES.KADER_POSYANDU
          ? 'Aplikasi Mobile Flutter Offline-First'
          : 'Web Browser (Sanctum Session)',
    };
    state.users.unshift(newUser);
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'users',
      aksi: `Menambahkan pengguna baru (${newUser.role}) dengan cakupan ${newUser.wilayah}.`,
      status: 'Berhasil',
    });
    return { item: newUser };
  },

  async updateUser(userId, payload) {
    await simulateDelay(200);
    const actor = assertRolePermission('canManageUsers');
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new ApiError('Pengguna tidak ditemukan.', 404, 'NOT_FOUND');
    }
    state.users[idx] = {
      ...state.users[idx],
      nama: payload.nama.trim(),
      email: payload.email.trim(),
      role: payload.role,
      wilayah: payload.wilayah.trim(),
    };
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'user_wilayah_assignments',
      aksi: `Memperbarui peran dan penugasan wilayah pengguna ${state.users[idx].nama}.`,
      status: 'Berhasil',
    });
    return { item: state.users[idx] };
  },

  async toggleUserStatus(userId) {
    await simulateDelay(200);
    const actor = assertRolePermission('canManageUsers');
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new ApiError('Pengguna tidak ditemukan.', 404, 'NOT_FOUND');
    }
    const nextStatus = state.users[idx].status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    state.users[idx] = {
      ...state.users[idx],
      status: nextStatus,
      perangkat:
        nextStatus === 'Nonaktif'
          ? 'Semua Token Sanctum Dicabut'
          : state.users[idx].role === ROLES.KADER_POSYANDU
            ? 'Aplikasi Mobile Flutter Offline-First'
            : 'Web Browser (Sanctum Session)',
    };
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'users',
      aksi:
        nextStatus === 'Nonaktif'
          ? `Menonaktifkan pengguna ${state.users[idx].nama} dan mencabut seluruh token Laravel Sanctum.`
          : `Mengaktifkan kembali pengguna ${state.users[idx].nama}.`,
      status: 'Berhasil',
    });
    return { item: state.users[idx] };
  },

  async getMasterWilayah() {
    await simulateDelay();
    assertRolePermission('canManageUsers');
    return {
      wilayah: WILAYAH_LIST,
      posyandu: POSYANDU_RECORDS,
    };
  },

  async getAuditLogs() {
    await simulateDelay();
    assertRolePermission('canManageUsers');
    return { items: [...state.auditLogs] };
  },

  getCurrentRadiusSync() {
    return state.radiusMeters;
  },
};
