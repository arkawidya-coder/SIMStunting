import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Baby,
  Building2,
  Compass,
  GitCompareArrows,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { LeafletMap } from '../components/LeafletMap';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { ROLES } from '../constants/roles';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { formatInt, formatPct, formatRadiusKm } from '../utils/formatters';

export function DashboardPage() {
  const { user, globalRadiusMeters } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    wilayah: 'semua',
    puskesmas: 'semua',
    posyandu: 'semua',
    periode: 'Februari 2026',
  });

  const { data, loading, error, reload } = useAsyncData(
    () => dashboardService.getDashboardSummary(filters),
    [filters, user?.role, globalRadiusMeters]
  );

  if (loading) {
    return <LoadingState message="Memuat ringkasan pemantauan stunting..." />;
  }

  if (error || !data) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  // Tampilan khusus Administrator Sistem (tanpa data klinis balita individu)
  if (user?.role === ROLES.ADMINISTRATOR_SISTEM) {
    const { adminStats } = data;
    return (
      <div className="space-y-5">
        <div className="bg-info-subtle border border-info/25 rounded-lg p-4 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-info shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-on-info-subtle">
                Ruang Kerja Administrator Sistem (Pembatasan Privasi Data Klinis Aktif)
              </h2>
              <p className="text-xs text-text-secondary mt-1 max-w-2xl">
                Sesuai kebijakan privasi data kesehatan, peran Administrator Sistem mengelola akun
                pengguna, master wilayah, parameter radius PostGIS, dan audit aktivitas tanpa akses
                otomatis terhadap data klinis individu balita.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/administrasi/pengguna')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
          >
            Buka Manajemen Pengguna
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
            <div className="flex items-center justify-between text-text-secondary text-xs font-semibold">
              <span>Total Akun Terdaftar</span>
              <Users className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2 tabular-nums">
              {formatInt(adminStats.totalPengguna)}
            </p>
            <p className="text-xs text-success font-medium mt-1">
              {formatInt(adminStats.penggunaAktif)} akun berstatus Aktif
            </p>
          </div>

          <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
            <div className="flex items-center justify-between text-text-secondary text-xs font-semibold">
              <span>Master Kecamatan</span>
              <Building2 className="w-4 h-4 text-info" />
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2 tabular-nums">
              {formatInt(adminStats.totalWilayah)}
            </p>
            <p className="text-xs text-text-muted mt-1">Geometri SRID 4326 aktif</p>
          </div>

          <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
            <div className="flex items-center justify-between text-text-secondary text-xs font-semibold">
              <span>Unit Posyandu Aktif</span>
              <Activity className="w-4 h-4 text-success" />
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2 tabular-nums">
              {formatInt(adminStats.totalPosyandu)}
            </p>
            <p className="text-xs text-text-muted mt-1">Tersinkronisasi dengan mobile Flutter</p>
          </div>

          <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
            <div className="flex items-center justify-between text-text-secondary text-xs font-semibold">
              <span>Radius Default Buffer</span>
              <Compass className="w-4 h-4 text-warning" />
            </div>
            <p className="text-2xl font-bold text-text-primary mt-2 tabular-nums">
              {formatInt(data.radiusMeters)} m
            </p>
            <p className="text-xs text-text-muted mt-1">
              Setara {formatRadiusKm(data.radiusMeters)} (PostGIS ST_Buffer)
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { kpi, whoSummary, posyanduList, wilayahGeoJson, topZones, syncLogs } = data;
  const cakupanUkurPct = formatPct(kpi.totalBalitaDiukur, kpi.totalSasaranBalita);

  return (
    <div className="space-y-5">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() =>
          setFilters({
            wilayah: 'semua',
            puskesmas: 'semua',
            posyandu: 'semua',
            periode: 'Februari 2026',
          })
        }
        extraActions={
          <button
            type="button"
            onClick={reload}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Segarkan
          </button>
        }
      />

      {/* 4 Kartu KPI Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Balita Diukur (Periode Ini)</span>
            <div className="w-8 h-8 rounded-lg bg-primary-subtle text-primary flex items-center justify-center">
              <Baby className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-text-primary mt-2.5 tabular-nums">
            {formatInt(kpi.totalBalitaDiukur)}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Cakupan <strong className="text-success">{cakupanUkurPct}</strong> dari{' '}
            {formatInt(kpi.totalSasaranBalita)} sasaran
          </p>
        </div>

        <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Kasus Stunting (TB/U &lt; -2 SD)</span>
            <div className="w-8 h-8 rounded-lg bg-danger-subtle text-danger flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-2.5">
            <p className="text-2xl font-bold text-danger tabular-nums">
              {formatInt(kpi.totalKasusStunting)}
            </p>
            <span className="text-sm font-bold text-on-danger-subtle bg-danger-subtle px-2 py-0.5 rounded tabular-nums">
              {String(kpi.prevalensiStuntingPct).replace('.', ',')}%
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            Berdasarkan indeks HAZ (TB/U) hasil WHO LMS backend
          </p>
        </div>

        <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Zona Prioritas Tinggi</span>
            <div className="w-8 h-8 rounded-lg bg-warning-subtle text-warning flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-text-primary mt-2.5 tabular-nums">
            {formatInt(kpi.zonaPrioritasTinggi)} Zona
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Buffer PostGIS aktif: <strong>{formatInt(data.radiusMeters)} m</strong>
          </p>
        </div>

        <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary">Konflik Sinkronisasi Menunggu</span>
            <div className="w-8 h-8 rounded-lg bg-info-subtle text-info flex items-center justify-center">
              <GitCompareArrows className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-text-primary mt-2.5 tabular-nums">
            {formatInt(kpi.konflikMenunggu)} Kasus
          </p>
          <button
            type="button"
            onClick={() => navigate('/review-konflik')}
            className="text-xs font-semibold text-primary hover:text-primary-hover mt-1 inline-flex items-center gap-1 cursor-pointer"
          >
            Tinjau antrean konflik <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Ringkasan 3 Indeks WHO LMS Terpisah */}
      <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              Ringkasan Tiga Indeks Antropometri WHO LMS (Terpisah)
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Seluruh klasifikasi Z-Score dihitung oleh server backend menggunakan tabel referensi
              who_lms_references; stunting ditetapkan khusus dari indeks HAZ (TB/U &lt; -2 SD).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/monitoring-gizi')}
            className="text-xs font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1 cursor-pointer"
          >
            Detail Monitoring Gizi <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* HAZ */}
          <div className="rounded-lg border border-danger/25 bg-danger-subtle/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">{whoSummary.haz.label}</span>
              <StatusBadge variant="danger">Indikator Stunting</StatusBadge>
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-xl font-bold text-danger tabular-nums">
                {formatInt(whoSummary.haz.totalKasus)} Balita
              </span>
              <span className="text-xs font-bold text-on-danger-subtle tabular-nums">
                {formatPct(whoSummary.haz.totalKasus, whoSummary.haz.totalDiukur)}
              </span>
            </div>
            <div className="w-full h-2 rounded bg-border mt-2 overflow-hidden">
              <div
                className="h-full bg-danger"
                style={{
                  width: `${
                    whoSummary.haz.totalDiukur
                      ? Math.min(100, (whoSummary.haz.totalKasus / whoSummary.haz.totalDiukur) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-[11px] text-text-secondary mt-2">
              Sangat Pendek: <strong>{formatInt(whoSummary.haz.sangatPendek)}</strong> • Pendek:{' '}
              <strong>{formatInt(whoSummary.haz.pendek)}</strong> • Normal:{' '}
              <strong>{formatInt(whoSummary.haz.normal)}</strong>
            </p>
          </div>

          {/* WAZ */}
          <div className="rounded-lg border border-warning/25 bg-warning-subtle/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">{whoSummary.waz.label}</span>
              <StatusBadge variant="warning">Berat Kurang</StatusBadge>
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-xl font-bold text-on-warning-subtle tabular-nums">
                {formatInt(whoSummary.waz.totalKasus)} Balita
              </span>
              <span className="text-xs font-bold text-on-warning-subtle tabular-nums">
                {formatPct(whoSummary.waz.totalKasus, whoSummary.waz.totalDiukur)}
              </span>
            </div>
            <div className="w-full h-2 rounded bg-border mt-2 overflow-hidden">
              <div
                className="h-full bg-warning"
                style={{
                  width: `${
                    whoSummary.waz.totalDiukur
                      ? Math.min(100, (whoSummary.waz.totalKasus / whoSummary.waz.totalDiukur) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-[11px] text-text-secondary mt-2">
              Berat Kurang (WAZ &lt; -2): <strong>{formatInt(whoSummary.waz.kurang)}</strong> •
              Normal: <strong>{formatInt(whoSummary.waz.normal)}</strong>
            </p>
          </div>

          {/* WHZ */}
          <div className="rounded-lg border border-info/25 bg-info-subtle/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">{whoSummary.whz.label}</span>
              <StatusBadge variant="info">Gizi Kurang</StatusBadge>
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-xl font-bold text-on-info-subtle tabular-nums">
                {formatInt(whoSummary.whz.totalKasus)} Balita
              </span>
              <span className="text-xs font-bold text-on-info-subtle tabular-nums">
                {formatPct(whoSummary.whz.totalKasus, whoSummary.whz.totalDiukur)}
              </span>
            </div>
            <div className="w-full h-2 rounded bg-border mt-2 overflow-hidden">
              <div
                className="h-full bg-info"
                style={{
                  width: `${
                    whoSummary.whz.totalDiukur
                      ? Math.min(100, (whoSummary.whz.totalKasus / whoSummary.whz.totalDiukur) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-[11px] text-text-secondary mt-2">
              Wasting (WHZ &lt; -2): <strong>{formatInt(whoSummary.whz.giziKurang)}</strong> • Gizi
              Baik: <strong>{formatInt(whoSummary.whz.giziBaik)}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Peta WebGIS Ringkasan + Peringkat Zona Prioritas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-surface border border-border rounded-lg p-5 card-elevation flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Pratinjau Peta Persebaran Stunting (Leaflet)
              </h2>
              <p className="text-xs text-text-secondary">
                Agregasi titik Posyandu dan batas wilayah kerja SRID 4326
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/peta-stunting')}
              className="text-xs font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1 cursor-pointer"
            >
              Buka Peta Penuh <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <LeafletMap
            heightClass="h-[340px]"
            wilayahGeoJson={wilayahGeoJson}
            posyanduMarkers={posyanduList}
            layers={{ boundaries: true, markers: true, heatmap: false, anomalies: false }}
          />
        </div>

        <div className="xl:col-span-5 bg-surface border border-border rounded-lg p-5 card-elevation flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-text-primary">Peringkat Zona Prioritas</h2>
              <p className="text-xs text-text-secondary">
                Top 5 zona hasil analisis spasial PostGIS
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/zona-prioritas')}
              className="text-xs font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1 cursor-pointer"
            >
              Analisis Zona <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[11px] font-bold uppercase text-text-muted">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Posyandu / Desa</th>
                  <th className="py-2 pr-2 text-right">Stunting</th>
                  <th className="py-2 text-right">Prioritas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {topZones.map((zone) => (
                  <tr key={zone.id} className="hover:bg-background/80">
                    <td className="py-2.5 pr-2 font-mono font-bold text-text-secondary">
                      {zone.peringkat}
                    </td>
                    <td className="py-2.5 pr-2">
                      <p className="font-semibold text-text-primary">{zone.posyandu}</p>
                      <p className="text-[11px] text-text-muted">
                        {zone.desa}, {zone.kecamatan}
                      </p>
                    </td>
                    <td className="py-2.5 pr-2 text-right tabular-nums">
                      <span className="font-bold text-danger">{zone.kasusStunting}</span>
                      <span className="block text-[11px] text-text-muted">
                        {String(zone.prevalensiPct).replace('.', ',')}%
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <PriorityBadge level={zone.priorityLevel} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Ringkasan Log Sinkronisasi Mobile Offline-First (sync_logs) */}
      <div className="bg-surface border border-border rounded-lg p-5 card-elevation">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              Aktivitas Sinkronisasi Aplikasi Mobile Terbaru (sync_logs)
            </h2>
            <p className="text-xs text-text-secondary">
              Kiriman batch pengukuran dari aplikasi mobile Flutter Offline-First Kader Posyandu
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] font-bold uppercase text-text-muted">
                <th className="py-2.5 pr-4">Posyandu</th>
                <th className="py-2.5 pr-4">Kader Pengirim</th>
                <th className="py-2.5 pr-4 text-right">Rekaman Masuk</th>
                <th className="py-2.5 pr-4">Status Sinkronisasi</th>
                <th className="py-2.5 text-right">Waktu Server</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {syncLogs.map((log) => (
                <tr key={log.id} className="hover:bg-background/80">
                  <td className="py-2.5 pr-4 font-semibold text-text-primary">{log.posyandu}</td>
                  <td className="py-2.5 pr-4 text-text-secondary">{log.kader}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {formatInt(log.jumlahRekaman)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge variant={log.konflikTerdeteksi > 0 ? 'warning' : 'success'}>
                      {log.status}
                    </StatusBadge>
                  </td>
                  <td className="py-2.5 text-right text-text-muted tabular-nums">{log.waktu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
