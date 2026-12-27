import { ROLES, getPermissionsForRole } from '../constants/roles';
import { supabase } from '../lib/supabaseClient';
import {
  deriveHazStatus,
  deriveWazStatus,
  deriveWhzStatus,
  formatBulanPendek,
  formatTanggalIndo,
  maskNik,
} from '../utils/anthropometry';
import { getCurrentWibTimestamp } from '../utils/formatters';
import { ApiError } from './apiClient';

function assertClient() {
  if (!supabase) {
    throw new ApiError('Klien Supabase belum dikonfigurasi.', 500, 'SUPABASE_NOT_CONFIGURED');
  }
  return supabase;
}

function throwApiError(error, fallback = 'Terjadi kesalahan pada layanan Supabase.') {
  if (error instanceof ApiError) throw error;
  const status = error?.status || (error?.code === 'PGRST301' ? 401 : 500);
  throw new ApiError(error?.message || fallback, status, error?.code || 'SUPABASE_ERROR');
}

function mapWilayahRow(row) {
  return {
    id: row.id,
    kode: row.kode,
    nama: row.nama,
    puskesmas: row.puskesmas,
    desaList: row.desa_list || [],
    jumlahPosyandu: row.jumlah_posyandu,
    statusAktif: row.status_aktif,
    geometry: row.geometry_geojson,
  };
}

function mapPosyanduRow(row) {
  return {
    id: row.id,
    nama: row.nama,
    desa: row.desa,
    kecamatan: row.kecamatan,
    wilayahId: row.wilayah_id,
    puskesmas: row.puskesmas,
    latitude: row.latitude,
    longitude: row.longitude,
    sasaranBalita: row.sasaran_balita,
    balitaDiukur: row.balita_diukur,
    stuntingCount: row.stunting_count,
    severelyStuntedCount: row.severely_stunted_count,
    underweightCount: row.underweight_count,
    wastingCount: row.wasting_count,
    priorityLevel: row.priority_level,
    koordinatAnomali: row.koordinat_anomali,
    catatanAnomali: row.catatan_anomali,
    updateTerakhir: row.update_terakhir,
  };
}

function mapBalitaRow(row) {
  return {
    id: row.id,
    kodeLokal: row.kode_lokal,
    nama: row.nama,
    nikMasked: row.nik_masked,
    jenisKelamin: row.jenis_kelamin,
    usiaBulan: row.usia_bulan,
    tanggalLahir: row.tanggal_lahir,
    namaIbu: row.nama_ibu,
    posyanduId: row.posyandu_id,
    posyandu: row.posyandu,
    desa: row.desa,
    kecamatan: row.kecamatan,
    wilayahId: row.wilayah_id,
    puskesmas: row.puskesmas,
    statusVerifikasi: row.status_verifikasi,
    whoLmsRefVersion: row.who_lms_ref_version,
    pengukuranTerakhir: row.pengukuran_terakhir,
    riwayatPengukuran: row.riwayat_pengukuran || [],
  };
}

function mapDuplicateRow(row) {
  return {
    id: row.id,
    blindIndexPrefix: row.blind_index_prefix,
    nikMasked: row.nik_masked,
    recordA: row.record_a,
    recordB: row.record_b,
    status: row.status,
  };
}

function mapConflictRow(row) {
  return {
    id: row.id,
    kodeKonflik: row.kode_konflik,
    balitaId: row.balita_id,
    namaBalita: row.nama_balita,
    nikMasked: row.nik_masked,
    posyandu: row.posyandu,
    kecamatan: row.kecamatan,
    wilayahId: row.wilayah_id,
    tanggalPengukuran: row.tanggal_pengukuran,
    jenisKonflik: row.jenis_konflik,
    status: row.status,
    versiLama: row.versi_lama,
    versiBaru: row.versi_baru,
    keputusanFinal: row.keputusan_final,
    revisiLog: row.revisi_log || [],
  };
}

function mapUserRow(row) {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    role: row.role,
    wilayah: row.wilayah,
    wilayahId: row.wilayah_id,
    status: row.status,
    loginTerakhir: row.login_terakhir,
    perangkat: row.perangkat,
  };
}

async function getActiveProfileOrThrow() {
  const client = assertClient();
  const { data: userRes, error: authErr } = await client.auth.getUser();
  if (authErr || !userRes?.user) {
    throw new ApiError('Sesi Anda telah berakhir. Silakan masuk kembali.', 401, 'UNAUTHORIZED');
  }
  const authUser = userRes.user;
  const { data: profile, error: profErr } = await client
    .from('app_users')
    .select('*')
    .or(`auth_user_id.eq.${authUser.id},email.ilike.${authUser.email}`)
    .limit(1)
    .maybeSingle();

  if (profErr) throwApiError(profErr);
  if (!profile) {
    throw new ApiError('Profil pengguna tidak ditemukan pada sistem.', 403, 'PROFILE_NOT_FOUND');
  }
  if (profile.status !== 'Aktif') {
    throw new ApiError('Akun Anda berstatus Nonaktif. Hubungi Administrator Sistem.', 403, 'ACCOUNT_INACTIVE');
  }
  return mapUserRow(profile);
}

async function assertPermission(permissionKey, customMsg) {
  const user = await getActiveProfileOrThrow();
  const perms = getPermissionsForRole(user.role);
  if (!perms[permissionKey]) {
    throw new ApiError(
      customMsg || `Akses ditolak (HTTP 403): Peran ${user.role} tidak berwenang untuk aksi ini.`,
      403,
      'FORBIDDEN_ROLE'
    );
  }
  return user;
}

async function getRadiusSetting() {
  const client = assertClient();
  const { data } = await client.from('app_settings').select('value_json').eq('key', 'radius_meters').maybeSingle();
  return {
    radiusMeters: data?.value_json?.radiusMeters || 2000,
    lastZoneRunAt: data?.value_json?.lastZoneRunAt || '24 Feb 2026, 08:32 WIB',
  };
}

function filterPosyandu(list, params = {}) {
  let out = [...list];
  if (params.wilayah && params.wilayah !== 'semua') {
    out = out.filter((p) => p.wilayahId === params.wilayah || p.kecamatan === params.wilayah);
  }
  if (params.puskesmas && params.puskesmas !== 'semua') {
    out = out.filter((p) => p.puskesmas === params.puskesmas);
  }
  if (params.posyandu && params.posyandu !== 'semua') {
    out = out.filter((p) => p.id === params.posyandu || p.nama === params.posyandu);
  }
  return out;
}

async function fetchZoneRows(radiusMeters, params = {}) {
  const client = assertClient();
  const { data, error } = await client.rpc('get_zone_analysis', {
    p_radius_meters: Number(radiusMeters || 2000),
    p_wilayah: params.wilayah || 'semua',
    p_puskesmas: params.puskesmas || 'semua',
    p_posyandu: params.posyandu || 'semua',
  });
  if (error) throwApiError(error);
  return (data || []).map((z, idx) => ({
    id: z.id,
    peringkat: idx + 1,
    posyanduId: z.posyandu_id,
    namaZona: z.nama_zona,
    posyandu: z.posyandu,
    desa: z.desa,
    kecamatan: z.kecamatan,
    wilayahId: z.wilayah_id,
    puskesmas: z.puskesmas,
    latitude: z.latitude,
    longitude: z.longitude,
    radiusMeters: z.radius_meters,
    balitaDiukur: z.balita_diukur,
    kasusStunting: z.kasus_stunting,
    kasusDalamBuffer: z.kasus_dalam_buffer,
    prevalensiPct: Number(z.prevalensi_pct),
    skorPrioritas: Number(z.skor_prioritas),
    priorityLevel: z.priority_level,
    bufferGeoJson: z.buffer_geojson,
    dapurTerdekatCount: Number(z.dapur_terdekat_count || 0),
  }));
}

export const supabaseAdapter = {
  async login({ email, password }) {
    const client = assertClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: String(email || '').trim().toLowerCase(),
      password,
    });
    if (error || !data?.user) {
      throw new ApiError('Email atau kata sandi yang Anda masukkan tidak sesuai.', 401, 'INVALID_CREDENTIALS');
    }

    const user = await getActiveProfileOrThrow().catch(async (err) => {
      await client.auth.signOut();
      throw err;
    });

    if (user.role === ROLES.KADER_POSYANDU) {
      await client.auth.signOut();
      throw new ApiError(
        'Akun Kader Posyandu digunakan pada Aplikasi Mobile Flutter Offline-First, bukan pada WebGIS Dashboard.',
        403,
        'MOBILE_ONLY_ROLE'
      );
    }

    return { user };
  },

  async loginWithGoogle() {
    const client = assertClient();
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dasbor`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) {
      throw new ApiError(error.message || 'Gagal memulai login dengan akun Google.', 400, 'OAUTH_ERROR');
    }
  },

  async logout() {
    const client = assertClient();
    await client.auth.signOut();
    return { message: 'Berhasil keluar dari sesi.' };
  },

  async getCurrentUser() {
    const client = assertClient();
    const { data } = await client.auth.getSession();
    if (!data?.session) return null;
    try {
      const user = await getActiveProfileOrThrow();
      if (user.role === ROLES.KADER_POSYANDU) return null;
      return { user };
    } catch {
      return null;
    }
  },

  async getFilterOptions() {
    const client = assertClient();
    const [wilRes, posRes] = await Promise.all([
      client.from('wilayah').select('id, nama, puskesmas').order('nama'),
      client.from('posyandu').select('id, nama, wilayah_id, puskesmas').order('nama'),
    ]);
    if (wilRes.error) throwApiError(wilRes.error);
    if (posRes.error) throwApiError(posRes.error);
    const posList = posRes.data || [];
    return {
      wilayah: wilRes.data || [],
      puskesmas: [...new Set(posList.map((p) => p.puskesmas))],
      posyandu: posList.map((p) => ({
        id: p.id,
        nama: p.nama,
        wilayahId: p.wilayah_id,
        puskesmas: p.puskesmas,
      })),
      periode: ['Februari 2026', 'Januari 2026', 'Desember 2025', 'Triwulan I 2026'],
    };
  },

  async getDashboardSummary(params = {}) {
    const user = await assertPermission('canViewDashboard');
    const client = assertClient();
    const [wilRes, posRes, syncRes, settings] = await Promise.all([
      client.from('wilayah').select('*'),
      client.from('posyandu').select('*'),
      client.from('sync_logs').select('*'),
      getRadiusSetting(),
    ]);
    if (wilRes.error) throwApiError(wilRes.error);
    if (posRes.error) throwApiError(posRes.error);

    const allPos = (posRes.data || []).map(mapPosyanduRow);
    const posList = filterPosyandu(allPos, params);
    const wilayahGeoJson = (wilRes.data || []).map(mapWilayahRow);

    const totalDiukur = posList.reduce((acc, p) => acc + p.balitaDiukur, 0);
    const totalSasaran = posList.reduce((acc, p) => acc + p.sasaranBalita, 0);
    const totalStunting = posList.reduce((acc, p) => acc + p.stuntingCount, 0);
    const totalSevereStunting = posList.reduce((acc, p) => acc + p.severelyStuntedCount, 0);
    const totalUnderweight = posList.reduce((acc, p) => acc + p.underweightCount, 0);
    const totalWasting = posList.reduce((acc, p) => acc + p.wastingCount, 0);

    let pendingConflicts = 0;
    if (getPermissionsForRole(user.role).canViewKonflik) {
      const { count } = await client
        .from('measurement_conflicts')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'Menunggu Keputusan');
      pendingConflicts = count || 0;
    }

    let adminStats = { totalPengguna: 0, penggunaAktif: 0, totalWilayah: wilayahGeoJson.length, totalPosyandu: allPos.length };
    if (user.role === ROLES.ADMINISTRATOR_SISTEM) {
      const { data: usrData } = await client.from('app_users').select('id, status');
      adminStats.totalPengguna = (usrData || []).length;
      adminStats.penggunaAktif = (usrData || []).filter((u) => u.status === 'Aktif').length;
    }

    const zones = await fetchZoneRows(settings.radiusMeters, params);

    return {
      role: user.role,
      cakupanWilayah: user.wilayah,
      radiusMeters: settings.radiusMeters,
      kpi: {
        totalBalitaDiukur: totalDiukur,
        totalSasaranBalita: totalSasaran,
        totalKasusStunting: totalStunting,
        prevalensiStuntingPct: totalDiukur ? Number(((totalStunting / totalDiukur) * 100).toFixed(1)) : 0,
        zonaPrioritasTinggi: zones.filter((z) => z.priorityLevel === 'Tinggi').length,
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
      wilayahGeoJson,
      topZones: zones.slice(0, 5),
      syncLogs: (syncRes.data || []).map((s) => ({
        id: s.id,
        posyandu: s.posyandu,
        kader: s.kader,
        jumlahRekaman: s.jumlah_catatan,
        status: s.status,
        konflikTerdeteksi: s.status.includes('Konflik') ? 1 : 0,
        waktu: s.waktu_sinkron,
      })),
      adminStats,
    };
  },

  async getMonitoringGizi(params = {}) {
    await assertPermission('canViewMonitoring');
    if (params.simulateEmpty) {
      return {
        whoLmsSource: 'WHO Child Growth Standards 2006 (Supabase PostgreSQL)',
        summary: { totalDiukur: 0, hazStunting: 0, hazSevere: 0, wazUnderweight: 0, whzWasting: 0 },
        rows: [],
      };
    }
    const client = assertClient();
    const { data, error } = await client.from('posyandu').select('*');
    if (error) throwApiError(error);
    const posList = filterPosyandu((data || []).map(mapPosyanduRow), params);
    return {
      whoLmsSource: 'WHO Child Growth Standards 2006 (Supabase PostgreSQL)',
      summary: {
        totalDiukur: posList.reduce((acc, p) => acc + p.balitaDiukur, 0),
        hazStunting: posList.reduce((acc, p) => acc + p.stuntingCount, 0),
        hazSevere: posList.reduce((acc, p) => acc + p.severelyStuntedCount, 0),
        wazUnderweight: posList.reduce((acc, p) => acc + p.underweightCount, 0),
        whzWasting: posList.reduce((acc, p) => acc + p.wastingCount, 0),
      },
      rows: posList,
    };
  },

  async getBalitaList(params = {}) {
    await assertPermission(
      'canViewBalita',
      'Akses ditolak (HTTP 403): Administrator Sistem tidak memiliki hak akses otomatis terhadap data klinis individu balita sesuai kebijakan privasi kesehatan.'
    );
    const client = assertClient();
    const [balitaRes, dupRes] = await Promise.all([
      client.from('balita').select('*').order('kode_lokal').range(0, 1999),
      client.from('nik_duplicates').select('*').order('id'),
    ]);
    if (balitaRes.error) throwApiError(balitaRes.error);
    if (dupRes.error) throwApiError(dupRes.error);

    let list = (balitaRes.data || []).map(mapBalitaRow);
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
      duplicates: (dupRes.data || []).map(mapDuplicateRow),
    };
  },

  async verifyBalitaMeasurement(balitaId) {
    const actor = await assertPermission(
      'canVerifyBalita',
      'Akses ditolak (HTTP 403): Hanya Bidan/Koordinator yang dapat memverifikasi pengukuran balita.'
    );
    const client = assertClient();
    const { data, error } = await client
      .from('balita')
      .update({ status_verifikasi: 'Terverifikasi' })
      .eq('id', balitaId)
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'antropometri',
      aksi: `Memverifikasi pengukuran terbaru untuk balita ${data.kode_lokal}.`,
      status: 'Berhasil',
    });
    return { item: mapBalitaRow(data) };
  },

  async recordBalitaMeasurement(balitaId, payload) {
    const actor = await assertPermission(
      'canVerifyBalita',
      'Akses ditolak (HTTP 403): Hanya Bidan/Koordinator yang dapat mencatat pengukuran balita.'
    );
    const client = assertClient();
    const { data: existing, error: fetchErr } = await client
      .from('balita')
      .select('kode_lokal, riwayat_pengukuran')
      .eq('id', balitaId)
      .single();
    if (fetchErr) throwApiError(fetchErr);

    const tglLabel = formatTanggalIndo(payload.tanggalPengukuran);
    const blnLabel = formatBulanPendek(payload.tanggalPengukuran);
    const pengukuranBaru = {
      haz: payload.haz,
      waz: payload.waz,
      whz: payload.whz,
      beratKg: payload.beratKg,
      tinggiCm: payload.tinggiCm,
      tanggal: tglLabel,
      hazStatus: deriveHazStatus(payload.haz),
      wazStatus: deriveWazStatus(payload.waz),
      whzStatus: deriveWhzStatus(payload.whz),
      kaderPencatat: `${actor.nama} (${actor.role})`,
    };
    const nextHistory = [
      ...(Array.isArray(existing?.riwayat_pengukuran) ? existing.riwayat_pengukuran : []),
      {
        haz: payload.haz,
        waz: payload.waz,
        whz: payload.whz,
        bulan: blnLabel,
        beratKg: payload.beratKg,
        tinggiCm: payload.tinggiCm,
        tanggal: tglLabel,
        usiaBulan: payload.usiaBulan,
      },
    ];

    const { data, error } = await client
      .from('balita')
      .update({
        usia_bulan: payload.usiaBulan,
        status_verifikasi: 'Terverifikasi',
        pengukuran_terakhir: pengukuranBaru,
        riwayat_pengukuran: nextHistory,
      })
      .eq('id', balitaId)
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'antropometri',
      aksi: `Mencatat pengukuran baru untuk ${data.kode_lokal} (BB ${payload.beratKg} kg, TB ${payload.tinggiCm} cm, HAZ ${payload.haz}).`,
      status: 'Berhasil',
    });
    return { item: mapBalitaRow(data) };
  },

  async createBalitaWithMeasurement(payload) {
    const actor = await assertPermission(
      'canVerifyBalita',
      'Akses ditolak (HTTP 403): Hanya Bidan/Koordinator yang dapat menambahkan data pengukuran balita.'
    );
    const client = assertClient();
    const { data: pos, error: posErr } = await client
      .from('posyandu')
      .select('id, nama, desa, kecamatan, wilayah_id, puskesmas')
      .eq('id', payload.posyanduId)
      .single();
    if (posErr) throwApiError(posErr);

    const ts = Date.now();
    const newId = `blt-${ts}`;
    const kodeLokal = `BLT-BPN-${String(ts).slice(-6)}`;
    const tglLabel = formatTanggalIndo(payload.tanggalPengukuran);
    const blnLabel = formatBulanPendek(payload.tanggalPengukuran);
    const pengukuranBaru = {
      haz: payload.haz,
      waz: payload.waz,
      whz: payload.whz,
      beratKg: payload.beratKg,
      tinggiCm: payload.tinggiCm,
      tanggal: tglLabel,
      hazStatus: deriveHazStatus(payload.haz),
      wazStatus: deriveWazStatus(payload.waz),
      whzStatus: deriveWhzStatus(payload.whz),
      kaderPencatat: `${actor.nama} (${actor.role})`,
    };
    const riwayatAwal = [
      {
        haz: payload.haz,
        waz: payload.waz,
        whz: payload.whz,
        bulan: blnLabel,
        beratKg: payload.beratKg,
        tinggiCm: payload.tinggiCm,
        tanggal: tglLabel,
        usiaBulan: payload.usiaBulan,
      },
    ];

    const { data, error } = await client
      .from('balita')
      .insert({
        id: newId,
        kode_lokal: kodeLokal,
        nama: payload.nama,
        nik_masked: maskNik(payload.nik),
        jenis_kelamin: payload.jenisKelamin,
        usia_bulan: payload.usiaBulan,
        tanggal_lahir: payload.tanggalLahir !== '-' ? formatTanggalIndo(payload.tanggalLahir) : '-',
        nama_ibu: payload.namaIbu || '-',
        posyandu_id: pos.id,
        posyandu: pos.nama,
        desa: pos.desa,
        kecamatan: pos.kecamatan,
        wilayah_id: pos.wilayah_id,
        puskesmas: pos.puskesmas,
        status_verifikasi: 'Terverifikasi',
        who_lms_ref_version: 'WHO Child Growth Standards 2006 (Input Bidan)',
        pengukuran_terakhir: pengukuranBaru,
        riwayat_pengukuran: riwayatAwal,
      })
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${ts}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'antropometri',
      aksi: `Menambahkan balita baru ${data.nama} (${kodeLokal}) beserta pengukuran awal di ${pos.nama}.`,
      status: 'Berhasil',
    });
    return { item: mapBalitaRow(data) };
  },

  async resolveDuplicateCandidate(duplicateId, actionLabel) {
    const actor = await assertPermission('canVerifyBalita');
    const client = assertClient();
    const { data, error } = await client
      .from('nik_duplicates')
      .update({ status: actionLabel })
      .eq('id', duplicateId)
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'balita_duplicates',
      aksi: `Menandai kandidat duplikasi ${duplicateId} sebagai "${actionLabel}".`,
      status: 'Berhasil',
    });
    return { item: mapDuplicateRow(data) };
  },

  async getConflicts() {
    await assertPermission('canViewKonflik');
    const client = assertClient();
    const { data, error } = await client.from('measurement_conflicts').select('*').order('kode_konflik', { ascending: false });
    if (error) throwApiError(error);
    const items = (data || []).map(mapConflictRow);
    return {
      items,
      pendingCount: items.filter((c) => c.status === 'Menunggu Keputusan').length,
    };
  },

  async resolveConflict(conflictId, { pilihan, alasan }) {
    const actor = await assertPermission(
      'canResolveKonflik',
      'Akses ditolak (HTTP 403): Hanya Bidan/Koordinator yang dapat menetapkan nilai final konflik pengukuran.'
    );
    const client = assertClient();
    const { data: existing, error: getErr } = await client
      .from('measurement_conflicts')
      .select('*')
      .eq('id', conflictId)
      .single();
    if (getErr) throwApiError(getErr);

    const nowWib = getCurrentWibTimestamp();
    const nextLog = [
      ...(existing.revisi_log || []),
      {
        waktu: nowWib,
        aktor: `${actor.nama} (${actor.role})`,
        aksi: `Menetapkan ${pilihan} sebagai nilai final: ${alasan}`,
      },
    ];

    const { data: updated, error: updErr } = await client
      .from('measurement_conflicts')
      .update({
        status: 'Terselesaikan',
        keputusan_final: {
          pilihan,
          alasan,
          diputuskanOleh: actor.nama,
          waktuKeputusan: nowWib,
        },
        revisi_log: nextLog,
      })
      .eq('id', conflictId)
      .select()
      .single();
    if (updErr) throwApiError(updErr);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: nowWib,
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'measurement_revisions',
      aksi: `Menyelesaikan konflik ${updated.kode_konflik} (${pilihan}).`,
      status: 'Berhasil',
    });

    const { count } = await client
      .from('measurement_conflicts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'Menunggu Keputusan');

    return { item: mapConflictRow(updated), pendingCount: count || 0 };
  },

  async getStuntingMapData(params = {}) {
    await assertPermission('canViewPeta');
    if (params.simulateEmpty) {
      return { wilayahGeoJson: [], posyanduMarkers: [], heatmapPoints: [] };
    }
    const client = assertClient();
    const [wilRes, posRes] = await Promise.all([
      client.from('wilayah').select('*'),
      client.from('posyandu').select('*'),
    ]);
    if (wilRes.error) throwApiError(wilRes.error);
    if (posRes.error) throwApiError(posRes.error);

    const posList = filterPosyandu((posRes.data || []).map(mapPosyanduRow), params);
    return {
      wilayahGeoJson: (wilRes.data || []).map(mapWilayahRow),
      posyanduMarkers: posList,
      heatmapPoints: posList.map((p) => ({
        id: p.id,
        latitude: p.latitude,
        longitude: p.longitude,
        intensity: p.stuntingCount,
        nama: p.nama,
      })),
    };
  },

  async getZoneAnalysis(params = {}) {
    await assertPermission('canViewZona');
    const client = assertClient();
    const settings = await getRadiusSetting();
    const radiusMeters = Number(params.radiusMeters || settings.radiusMeters);
    const [wilRes, zones] = await Promise.all([
      client.from('wilayah').select('*'),
      fetchZoneRows(radiusMeters, params),
    ]);
    if (wilRes.error) throwApiError(wilRes.error);

    return {
      radiusMeters,
      srid: 4326,
      metodeSpasial: 'PostGIS ST_Buffer / ST_DWithin (Supabase Geography WGS84)',
      lastUpdatedAt: settings.lastZoneRunAt,
      wilayahGeoJson: (wilRes.data || []).map(mapWilayahRow),
      zones,
    };
  },

  async rerunZoneAnalysis(radiusMeters) {
    const actor = await assertPermission(
      'canManageZona',
      'Akses ditolak (HTTP 403): Hanya Dinas Kesehatan Kabupaten yang berwenang menjalankan ulang analisis zona prioritas.'
    );
    const client = assertClient();
    const nowWib = getCurrentWibTimestamp();
    const nextRadius = Number(radiusMeters);

    await client
      .from('app_settings')
      .update({
        value_json: { radiusMeters: nextRadius, lastZoneRunAt: nowWib },
        updated_at: new Date().toISOString(),
        updated_by: actor.nama,
      })
      .eq('key', 'radius_meters');

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: nowWib,
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'zone_analysis',
      aksi: `Menjalankan ulang analisis zona prioritas PostGIS dengan radius ${nextRadius} m.`,
      status: 'Berhasil',
    });

    return this.getZoneAnalysis({ radiusMeters: nextRadius });
  },

  async updateRadiusSetting(radiusMeters) {
    const actor = await assertPermission('canManageUsers');
    const client = assertClient();
    const nowWib = getCurrentWibTimestamp();
    const nextRadius = Number(radiusMeters);

    const { error } = await client
      .from('app_settings')
      .update({
        value_json: { radiusMeters: nextRadius, lastZoneRunAt: nowWib },
        updated_at: new Date().toISOString(),
        updated_by: actor.nama,
      })
      .eq('key', 'radius_meters');
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: nowWib,
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'spatial_settings',
      aksi: `Mengubah radius default buffer PostGIS menjadi ${nextRadius} m.`,
      status: 'Berhasil',
    });
    return { radiusMeters: nextRadius, updatedAt: nowWib };
  },

  async getMbgCandidates(params = {}) {
    await assertPermission(
      'canViewMbg',
      'Akses ditolak (HTTP 403): Halaman Kandidat Dapur MBG hanya tersedia untuk Dinas Kesehatan Kabupaten.'
    );
    const settings = await getRadiusSetting();
    const zones = await fetchZoneRows(settings.radiusMeters);
    const selectedZonePosyanduId = params.zonePosyanduId || zones[0]?.posyanduId || 'pos-melati-04';
    const activeZone = zones.find((z) => z.posyanduId === selectedZonePosyanduId) || zones[0] || null;

    if (!activeZone || params.simulateEmpty) {
      return { zones, activeZone, maxServiceRadiusMeters: 6000, candidates: [] };
    }

    const client = assertClient();
    const { data, error } = await client.rpc('get_mbg_candidates', {
      p_posyandu_id: activeZone.posyanduId,
      p_max_radius_meters: 6000,
    });
    if (error) throwApiError(error);

    const candidates = (data || []).map((d, idx) => ({
      id: d.id,
      peringkat: idx + 1,
      nama: d.nama,
      alamat: d.alamat,
      kecamatan: d.kecamatan,
      latitude: d.latitude,
      longitude: d.longitude,
      statusOperasional: d.status_operasional,
      kapasitasPorsiHarian: d.kapasitas_porsi_harian,
      terpakaiPorsi: d.terpakai_porsi,
      sisaKapasitas: d.sisa_kapasitas,
      penanggungJawab: d.penanggung_jawab,
      jarakMeters: d.jarak_meters,
    }));

    return {
      zones,
      activeZone,
      maxServiceRadiusMeters: 6000,
      candidates,
    };
  },

  async getRekapitulasiWilayah(params = {}) {
    await assertPermission('canViewRekap');
    const client = assertClient();
    const { data, error } = await client.from('posyandu').select('*');
    if (error) throwApiError(error);

    const level = params.level || 'kecamatan';
    const posList = filterPosyandu((data || []).map(mapPosyanduRow), params);

    let rows = [];
    if (level === 'kecamatan' || level === 'puskesmas') {
      const grouped = new Map();
      posList.forEach((p) => {
        const key = level === 'kecamatan' ? p.kecamatan : p.puskesmas;
        if (!grouped.has(key)) {
          grouped.set(key, {
            id: key,
            nama: key,
            induk: level === 'kecamatan' ? p.puskesmas : 'Kabupaten Bandung',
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
      { sasaranBalita: 0, balitaDiukur: 0, stuntingCount: 0, severelyStuntedCount: 0, underweightCount: 0, wastingCount: 0 }
    );
    return { level, rows, totals };
  },

  async getUsers() {
    await assertPermission(
      'canManageUsers',
      'Akses ditolak (HTTP 403): Manajemen Pengguna hanya dapat diakses oleh Administrator Sistem.'
    );
    const client = assertClient();
    const { data, error } = await client.from('app_users').select('*').order('created_at', { ascending: false });
    if (error) throwApiError(error);
    return { items: (data || []).map(mapUserRow) };
  },

  async createUser(payload) {
    const actor = await assertPermission('canManageUsers');
    const client = assertClient();
    const newId = `usr-${Date.now()}`;
    const newRow = {
      id: newId,
      nama: payload.nama.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      wilayah: payload.wilayah.trim(),
      wilayah_id: 'wil-bojongsoang',
      status: 'Aktif',
      login_terakhir: 'Belum pernah masuk',
      perangkat:
        payload.role === ROLES.KADER_POSYANDU
          ? 'Aplikasi Mobile Flutter Offline-First'
          : 'Web Browser (Supabase Auth)',
    };
    const { data, error } = await client.from('app_users').insert(newRow).select().single();
    if (error) {
      if (error.code === '23505') {
        throw new ApiError('Email tersebut sudah terdaftar pada sistem.', 422, 'DUPLICATE_EMAIL');
      }
      throwApiError(error);
    }

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'users',
      aksi: `Menambahkan pengguna baru (${data.role}) dengan cakupan ${data.wilayah}.`,
      status: 'Berhasil',
    });
    return { item: mapUserRow(data) };
  },

  async updateUser(userId, payload) {
    const actor = await assertPermission('canManageUsers');
    const client = assertClient();
    const { data, error } = await client
      .from('app_users')
      .update({
        nama: payload.nama.trim(),
        email: payload.email.trim().toLowerCase(),
        role: payload.role,
        wilayah: payload.wilayah.trim(),
      })
      .eq('id', userId)
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'user_wilayah_assignments',
      aksi: `Memperbarui peran dan penugasan wilayah pengguna ${data.nama}.`,
      status: 'Berhasil',
    });
    return { item: mapUserRow(data) };
  },

  async toggleUserStatus(userId) {
    const actor = await assertPermission('canManageUsers');
    const client = assertClient();
    const { data: existing, error: getErr } = await client.from('app_users').select('*').eq('id', userId).single();
    if (getErr) throwApiError(getErr);

    const nextStatus = existing.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    const nextDevice =
      nextStatus === 'Nonaktif'
        ? 'Semua Sesi Dicabut'
        : existing.role === ROLES.KADER_POSYANDU
          ? 'Aplikasi Mobile Flutter Offline-First'
          : 'Web Browser (Supabase Auth)';

    const { data, error } = await client
      .from('app_users')
      .update({ status: nextStatus, perangkat: nextDevice })
      .eq('id', userId)
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${Date.now()}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'users',
      aksi:
        nextStatus === 'Nonaktif'
          ? `Menonaktifkan pengguna ${data.nama} dan mencabut akses sesi.`
          : `Mengaktifkan kembali pengguna ${data.nama}.`,
      status: 'Berhasil',
    });
    return { item: mapUserRow(data) };
  },

  async getMasterWilayah() {
    await assertPermission('canManageUsers');
    const client = assertClient();
    const [wilRes, posRes] = await Promise.all([
      client.from('wilayah').select('*').order('nama'),
      client.from('posyandu').select('*').order('nama'),
    ]);
    if (wilRes.error) throwApiError(wilRes.error);
    if (posRes.error) throwApiError(posRes.error);
    return {
      wilayah: (wilRes.data || []).map(mapWilayahRow),
      posyandu: (posRes.data || []).map(mapPosyanduRow),
    };
  },

  async createWilayah(payload) {
    const actor = await assertPermission(
      'canManageUsers',
      'Akses ditolak (HTTP 403): Hanya Administrator Sistem yang dapat menambah wilayah.'
    );
    const client = assertClient();
    const ts = Date.now();
    const slug = String(payload.nama || 'wilayah')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `wil-${slug}-${String(ts).slice(-4)}`;
    const lat = Number(payload.centerLat ?? -1.2715);
    const lng = Number(payload.centerLng ?? 116.8345);
    const dLat = 0.007;
    const dLng = 0.008;
    const geometryGeoJson = {
      type: 'Polygon',
      coordinates: [
        [
          [Number((lng - dLng).toFixed(5)), Number((lat + dLat).toFixed(5))],
          [Number((lng + dLng).toFixed(5)), Number((lat + dLat).toFixed(5))],
          [Number((lng + dLng).toFixed(5)), Number((lat - dLat).toFixed(5))],
          [Number((lng - dLng).toFixed(5)), Number((lat - dLat).toFixed(5))],
          [Number((lng - dLng).toFixed(5)), Number((lat + dLat).toFixed(5))],
        ],
      ],
    };

    const desaList = String(payload.desaList || payload.nama || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { data, error } = await client
      .from('wilayah')
      .insert({
        id,
        kode: String(payload.kode || '').trim(),
        nama: String(payload.nama || '').trim(),
        puskesmas: String(payload.puskesmas || '').trim(),
        desa_list: desaList.length > 0 ? desaList : [String(payload.nama || '').trim()],
        jumlah_posyandu: 0,
        status_aktif: true,
        geometry_geojson: geometryGeoJson,
      })
      .select()
      .single();
    if (error) throwApiError(error);

    await client.from('audit_logs').insert({
      id: `aud-${ts}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'wilayah',
      aksi: `Menambahkan master wilayah ${data.nama} (${data.kode}).`,
      status: 'Berhasil',
    });

    return { item: mapWilayahRow(data) };
  },

  async createPosyandu(payload) {
    const actor = await assertPermission(
      'canManageUsers',
      'Akses ditolak (HTTP 403): Hanya Administrator Sistem yang dapat menambah posyandu.'
    );
    const client = assertClient();
    const { data: wil, error: wilErr } = await client
      .from('wilayah')
      .select('id, nama, puskesmas, jumlah_posyandu')
      .eq('id', payload.wilayahId)
      .single();
    if (wilErr) throwApiError(wilErr);

    const ts = Date.now();
    const slug = String(payload.nama || 'posyandu')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `pos-${slug}-${String(ts).slice(-4)}`;

    const { data, error } = await client
      .from('posyandu')
      .insert({
        id,
        nama: String(payload.nama || '').trim(),
        desa: String(payload.desa || wil.nama).trim(),
        kecamatan: String(payload.kecamatan || 'Kec. Balikpapan Kota').trim(),
        wilayah_id: wil.id,
        puskesmas: wil.puskesmas,
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude),
        sasaran_balita: Number(payload.sasaranBalita || 0),
        balita_diukur: 0,
        stunting_count: 0,
        severely_stunted_count: 0,
        underweight_count: 0,
        wasting_count: 0,
        priority_level: 'Rendah',
        koordinat_anomali: false,
        catatan_anomali: null,
        update_terakhir: getCurrentWibTimestamp(),
      })
      .select()
      .single();
    if (error) throwApiError(error);

    await client
      .from('wilayah')
      .update({ jumlah_posyandu: (wil.jumlah_posyandu || 0) + 1 })
      .eq('id', wil.id);

    await client.from('audit_logs').insert({
      id: `aud-${ts}`,
      waktu: getCurrentWibTimestamp(),
      aktor: actor.nama,
      peran: actor.role,
      entitas: 'posyandu',
      aksi: `Menambahkan master posyandu ${data.nama} pada wilayah ${wil.nama}.`,
      status: 'Berhasil',
    });

    return { item: mapPosyanduRow(data) };
  },

  async getAuditLogs() {
    await assertPermission('canManageUsers');
    const client = assertClient();
    const { data, error } = await client
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throwApiError(error);
    return { items: data || [] };
  },
};
