import { Download, FileBarChart2 } from 'lucide-react';
import { useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { rekapService } from '../services/rekapService';
import { exportTableToCsv } from '../utils/csvExport';
import { formatInt, formatPct } from '../utils/formatters';

export function RekapitulasiWilayahPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    wilayah: 'semua',
    puskesmas: 'semua',
    posyandu: 'semua',
    periode: 'Februari 2026',
  });
  const [level, setLevel] = useState('posyandu'); // posyandu | desa
  const [simulateEmpty, setSimulateEmpty] = useState(false);

  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () => rekapService.getRekapitulasiWilayah({ ...filters, level, simulateEmpty }),
    [filters, level, simulateEmpty, user?.role]
  );

  if (loading) return <LoadingState message="Menyusun laporan rekapitulasi wilayah..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description={error || 'Anda tidak memiliki akses ke halaman Rekapitulasi Wilayah.'}
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const rows = data.rows || [];
  const totals = data.totals;

  const handleExportCsv = () => {
    exportTableToCsv(
      `rekapitulasi-wilayah-${level}.csv`,
      [
        level === 'desa' ? 'Desa/Kelurahan' : 'Posyandu',
        'Wilayah Induk',
        'Puskesmas',
        'Sasaran Balita',
        'Balita Diukur',
        'Cakupan (%)',
        'HAZ Stunting (< -2 SD)',
        'Prevalensi Stunting (%)',
        'WAZ Berat Kurang (< -2 SD)',
        'WHZ Wasting (< -2 SD)',
      ],
      rows.map((r) => [
        r.nama,
        r.induk,
        r.puskesmas,
        r.sasaranBalita,
        r.balitaDiukur,
        formatPct(r.balitaDiukur, r.sasaranBalita),
        r.stuntingCount,
        formatPct(r.stuntingCount, r.balitaDiukur),
        r.underweightCount,
        r.wastingCount,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        showPosyandu={level === 'posyandu'}
        onReset={() => {
          setFilters({
            wilayah: 'semua',
            puskesmas: 'semua',
            posyandu: 'semua',
            periode: 'Februari 2026',
          });
          setSimulateEmpty(false);
        }}
        extraActions={
          <>
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLevel('posyandu')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  level === 'posyandu'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Per Posyandu
              </button>
              <button
                type="button"
                onClick={() => setLevel('desa')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  level === 'desa'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Per Desa/Kelurahan
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSimulateEmpty((prev) => !prev)}
              className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
            >
              {simulateEmpty ? 'Data Normal' : 'Uji Kosong'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
          </>
        }
      />

      {rows.length === 0 || !totals ? (
        <EmptyState
          title="Belum Ada Data Rekapitulasi"
          description="Tidak ada data rekapitulasi yang cocok untuk periode atau filter wilayah terpilih."
          actionLabel="Tampilkan Data Normal"
          onAction={() => setSimulateEmpty(false)}
        />
      ) : (
        <>
          {/* 4 Ringkasan KPI Rekap */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
              <p className="text-xs font-semibold text-text-secondary">Cakupan Penimbangan</p>
              <p className="text-2xl font-bold text-text-primary mt-1.5 tabular-nums">
                {formatPct(totals.balitaDiukur, totals.sasaranBalita)}
              </p>
              <p className="text-xs text-text-muted mt-0.5 tabular-nums">
                {formatInt(totals.balitaDiukur)} / {formatInt(totals.sasaranBalita)} balita
              </p>
            </div>

            <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
              <p className="text-xs font-semibold text-text-secondary">Total Stunting (HAZ &lt; -2)</p>
              <p className="text-2xl font-bold text-danger mt-1.5 tabular-nums">
                {formatInt(totals.stuntingCount)}
              </p>
              <p className="text-xs text-on-danger-subtle font-semibold mt-0.5 tabular-nums">
                Prevalensi {formatPct(totals.stuntingCount, totals.balitaDiukur)}
              </p>
            </div>

            <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
              <p className="text-xs font-semibold text-text-secondary">Berat Kurang (WAZ &lt; -2)</p>
              <p className="text-2xl font-bold text-on-warning-subtle mt-1.5 tabular-nums">
                {formatInt(totals.underweightCount)}
              </p>
              <p className="text-xs text-text-muted mt-0.5 tabular-nums">
                {formatPct(totals.underweightCount, totals.balitaDiukur)} dari diukur
              </p>
            </div>

            <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
              <p className="text-xs font-semibold text-text-secondary">Gizi Kurang (WHZ &lt; -2)</p>
              <p className="text-2xl font-bold text-on-info-subtle mt-1.5 tabular-nums">
                {formatInt(totals.wastingCount)}
              </p>
              <p className="text-xs text-text-muted mt-0.5 tabular-nums">
                {formatPct(totals.wastingCount, totals.balitaDiukur)} dari diukur
              </p>
            </div>
          </div>

          {/* Tabel Rekapitulasi */}
          <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <FileBarChart2 className="w-4 h-4 text-primary" />
                Rekapitulasi Agregat {level === 'desa' ? 'per Desa/Kelurahan' : 'per Posyandu'} (
                {filters.periode})
              </h2>
              <span className="text-xs text-text-muted">{rows.length} baris wilayah</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                    <th className="py-3 px-4">
                      {level === 'desa' ? 'Desa / Kelurahan' : 'Nama Posyandu'}
                    </th>
                    <th className="py-3 px-3">Puskesmas Pembina</th>
                    <th className="py-3 px-3 text-right">Sasaran</th>
                    <th className="py-3 px-3 text-right">Diukur</th>
                    <th className="py-3 px-3 text-right">Cakupan</th>
                    <th className="py-3 px-3 text-right">HAZ (Stunting)</th>
                    <th className="py-3 px-3 text-right">WAZ (Kurang)</th>
                    <th className="py-3 px-4 text-right">WHZ (Wasting)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-background/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-text-primary">{r.nama}</p>
                        <p className="text-[11px] text-text-muted">{r.induk}</p>
                      </td>
                      <td className="py-3 px-3 text-text-secondary">{r.puskesmas}</td>
                      <td className="py-3 px-3 text-right">{formatInt(r.sasaranBalita)}</td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {formatInt(r.balitaDiukur)}
                      </td>
                      <td className="py-3 px-3 text-right text-success font-semibold">
                        {formatPct(r.balitaDiukur, r.sasaranBalita)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="font-bold text-danger">{formatInt(r.stuntingCount)}</span>
                        <span className="block text-[11px] text-text-muted">
                          {formatPct(r.stuntingCount, r.balitaDiukur)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-on-warning-subtle">
                        {formatInt(r.underweightCount)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-on-info-subtle">
                        {formatInt(r.wastingCount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-muted border-t-2 border-border font-bold text-text-primary tabular-nums">
                    <td className="py-3 px-4" colSpan={2}>
                      Total Keseluruhan ({rows.length} {level === 'desa' ? 'Desa' : 'Posyandu'})
                    </td>
                    <td className="py-3 px-3 text-right">{formatInt(totals.sasaranBalita)}</td>
                    <td className="py-3 px-3 text-right">{formatInt(totals.balitaDiukur)}</td>
                    <td className="py-3 px-3 text-right text-success">
                      {formatPct(totals.balitaDiukur, totals.sasaranBalita)}
                    </td>
                    <td className="py-3 px-3 text-right text-danger">
                      {formatInt(totals.stuntingCount)} ({formatPct(totals.stuntingCount, totals.balitaDiukur)})
                    </td>
                    <td className="py-3 px-3 text-right text-on-warning-subtle">
                      {formatInt(totals.underweightCount)}
                    </td>
                    <td className="py-3 px-4 text-right text-on-info-subtle">
                      {formatInt(totals.wastingCount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
