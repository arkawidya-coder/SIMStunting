import { Download, Search } from 'lucide-react';
import { useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { giziService } from '../services/giziService';
import { exportTableToCsv } from '../utils/csvExport';
import { formatInt, formatPct } from '../utils/formatters';

export function MonitoringGiziPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    wilayah: 'semua',
    puskesmas: 'semua',
    posyandu: 'semua',
    periode: 'Februari 2026',
  });
  const [search, setSearch] = useState('');
  const [simulateEmpty, setSimulateEmpty] = useState(false);

  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () => giziService.getMonitoringGizi({ ...filters, simulateEmpty }),
    [filters, simulateEmpty, user?.role]
  );

  if (loading) return <LoadingState message="Memuat distribusi status gizi WHO LMS..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description={error || 'Anda tidak memiliki akses ke halaman Monitoring Status Gizi.'}
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const filteredRows = (data.rows || []).filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      row.nama.toLowerCase().includes(q) ||
      row.desa.toLowerCase().includes(q) ||
      row.kecamatan.toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    exportTableToCsv(
      'monitoring-status-gizi-balita.csv',
      [
        'Posyandu',
        'Desa',
        'Kecamatan',
        'Balita Diukur',
        'HAZ Stunting (< -2 SD)',
        'HAZ Sangat Pendek (< -3 SD)',
        'WAZ Berat Kurang (< -2 SD)',
        'WHZ Wasting (< -2 SD)',
        'Prioritas',
      ],
      filteredRows.map((r) => [
        r.nama,
        r.desa,
        r.kecamatan,
        r.balitaDiukur,
        r.stuntingCount,
        r.severelyStuntedCount,
        r.underweightCount,
        r.wastingCount,
        r.priorityLevel,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => {
          setFilters({
            wilayah: 'semua',
            puskesmas: 'semua',
            posyandu: 'semua',
            periode: 'Februari 2026',
          });
          setSearch('');
          setSimulateEmpty(false);
        }}
        extraActions={
          <>
            <button
              type="button"
              onClick={() => setSimulateEmpty((prev) => !prev)}
              className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
            >
              {simulateEmpty ? 'Tampilkan Data Normal' : 'Uji Status Kosong'}
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={filteredRows.length === 0}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor CSV
            </button>
          </>
        }
      />

      {/* 3 Kartu Indeks WHO LMS Terpisah */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface border border-danger/25 rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Indeks TB/U (HAZ)
            </h2>
            <StatusBadge variant="danger">Stunting</StatusBadge>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-danger tabular-nums">
              {formatInt(data.summary.hazStunting)}
            </span>
            <span className="text-sm font-semibold text-on-danger-subtle tabular-nums">
              ({formatPct(data.summary.hazStunting, data.summary.totalDiukur)})
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1.5">
            Sangat Pendek (HAZ &lt; -3 SD):{' '}
            <strong className="text-text-primary">{formatInt(data.summary.hazSevere)} balita</strong>
          </p>
        </div>

        <div className="bg-surface border border-warning/25 rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Indeks BB/U (WAZ)
            </h2>
            <StatusBadge variant="warning">Berat Badan Kurang</StatusBadge>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-on-warning-subtle tabular-nums">
              {formatInt(data.summary.wazUnderweight)}
            </span>
            <span className="text-sm font-semibold text-on-warning-subtle tabular-nums">
              ({formatPct(data.summary.wazUnderweight, data.summary.totalDiukur)})
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1.5">
            Diukur terpisah dari indikator stunting; ambang WAZ &lt; -2 SD
          </p>
        </div>

        <div className="bg-surface border border-info/25 rounded-lg p-5 card-elevation">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Indeks BB/TB (WHZ)
            </h2>
            <StatusBadge variant="info">Gizi Kurang / Wasting</StatusBadge>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-on-info-subtle tabular-nums">
              {formatInt(data.summary.whzWasting)}
            </span>
            <span className="text-sm font-semibold text-on-info-subtle tabular-nums">
              ({formatPct(data.summary.whzWasting, data.summary.totalDiukur)})
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1.5">
            Proporsi berat terhadap tinggi badan; ambang WHZ &lt; -2 SD
          </p>
        </div>
      </div>

      {/* Tabel Agregat Per Posyandu */}
      <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              Distribusi Agregat Status Gizi per Posyandu
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Sumber perhitungan: {data.whoLmsSource}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari posyandu atau desa..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-xs text-text-primary focus:outline-none focus:border-border-focus"
            />
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum Ada Data Status Gizi"
              description="Tidak ditemukan rekaman pemantauan status gizi untuk kombinasi filter atau pencarian saat ini."
              actionLabel="Atur Ulang Filter"
              onAction={() => {
                setSimulateEmpty(false);
                setSearch('');
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                  <th className="py-3 px-4">Posyandu & Wilayah</th>
                  <th className="py-3 px-3 text-right">Diukur / Sasaran</th>
                  <th className="py-3 px-3 text-right">TB/U (HAZ Stunting)</th>
                  <th className="py-3 px-3 text-right">BB/U (WAZ Kurang)</th>
                  <th className="py-3 px-3 text-right">BB/TB (WHZ Wasting)</th>
                  <th className="py-3 px-4 text-right">Prioritas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-background/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-text-primary">{row.nama}</p>
                      <p className="text-[11px] text-text-muted">
                        {row.desa}, {row.kecamatan}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span className="font-semibold text-text-primary">
                        {formatInt(row.balitaDiukur)}
                      </span>
                      <span className="text-text-muted"> / {formatInt(row.sasaranBalita)}</span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span className="font-bold text-danger">{formatInt(row.stuntingCount)}</span>
                      <span className="block text-[11px] text-text-muted">
                        {formatPct(row.stuntingCount, row.balitaDiukur)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span className="font-bold text-on-warning-subtle">
                        {formatInt(row.underweightCount)}
                      </span>
                      <span className="block text-[11px] text-text-muted">
                        {formatPct(row.underweightCount, row.balitaDiukur)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span className="font-bold text-on-info-subtle">
                        {formatInt(row.wastingCount)}
                      </span>
                      <span className="block text-[11px] text-text-muted">
                        {formatPct(row.wastingCount, row.balitaDiukur)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <PriorityBadge level={row.priorityLevel} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
