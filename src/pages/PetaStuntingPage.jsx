import { AlertTriangle, Layers, MapPin, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import { LeafletMap } from '../components/LeafletMap';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { gisService } from '../services/gisService';
import { formatInt, formatPct } from '../utils/formatters';

export function PetaStuntingPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    wilayah: 'semua',
    puskesmas: 'semua',
    posyandu: 'semua',
    periode: 'Februari 2026',
  });
  const [layers, setLayers] = useState({
    boundaries: true,
    markers: true,
    heatmap: false,
    anomalies: true,
  });
  const [selectedPos, setSelectedPos] = useState(null);
  const [stateMode, setStateMode] = useState('normal'); // normal | empty | error

  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () =>
      gisService.getStuntingMapData({
        ...filters,
        simulateEmpty: stateMode === 'empty',
        simulateError: stateMode === 'error',
      }),
    [filters, stateMode, user?.role]
  );

  if (loading) return <LoadingState message="Memuat lapisan spasial peta persebaran stunting..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description={error || 'Anda tidak memiliki akses ke Peta Persebaran Stunting.'}
      />
    );
  }
  if (error || !data) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setStateMode('normal')}
            className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-muted cursor-pointer"
          >
            Kembali ke Mode Normal
          </button>
        </div>
        <ErrorState
          title="Gagal Memuat Lapisan WebGIS"
          message={error}
          onRetry={() => {
            setStateMode('normal');
            reload();
          }}
        />
      </div>
    );
  }

  const markers = data.posyanduMarkers || [];
  const activePos =
    (selectedPos && markers.find((m) => m.id === selectedPos.id)) || markers[0] || null;
  const anomalyCount = markers.filter((m) => m.koordinatAnomali).length;

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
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
          setStateMode('normal');
        }}
        extraActions={
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
            {[
              { key: 'normal', label: 'Normal' },
              { key: 'empty', label: 'Uji Kosong' },
              { key: 'error', label: 'Uji Gagal Peta' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStateMode(opt.key)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  stateMode === opt.key
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {markers.length === 0 ? (
        <EmptyState
          title="Tidak Ada Titik Agregasi Posyandu"
          description="Belum ada data spasial posyandu yang sesuai dengan filter wilayah kerja saat ini."
          actionLabel="Tampilkan Data Normal"
          onAction={() => setStateMode('normal')}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Kanvas Peta Leaflet */}
          <div className="xl:col-span-8 bg-surface border border-border rounded-lg p-4 card-elevation space-y-3">
            {/* Kontrol Lapisan */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                <Layers className="w-4 h-4 text-primary" />
                <span>Lapisan Peta WebGIS</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {[
                  { key: 'boundaries', label: 'Batas Wilayah' },
                  { key: 'markers', label: 'Titik Posyandu' },
                  { key: 'heatmap', label: 'Intensitas Stunting' },
                  { key: 'anomalies', label: `Anomali Koordinat (${anomalyCount})` },
                ].map((item) => (
                  <label
                    key={item.key}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border cursor-pointer select-none ${
                      layers[item.key]
                        ? 'bg-primary-subtle border-primary/30 text-on-primary-subtle font-semibold'
                        : 'bg-background border-border text-text-secondary'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={layers[item.key]}
                      onChange={() => toggleLayer(item.key)}
                      className="accent-primary"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <LeafletMap
              heightClass="h-[480px]"
              wilayahGeoJson={data.wilayahGeoJson}
              posyanduMarkers={markers}
              layers={layers}
              selectedId={activePos?.id}
              onSelectPosyandu={(pos) => setSelectedPos(pos)}
            />

            {/* Legenda */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-text-secondary">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-danger inline-block" />
                  Prioritas Tinggi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-warning inline-block" />
                  Prioritas Sedang
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-success inline-block" />
                  Prioritas Rendah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-text-muted inline-block" />
                  0 Kasus Stunting
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-success font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Tanpa Koordinat Rumah Balita
              </span>
            </div>
          </div>

          {/* Panel Detail Posyandu Terpilih */}
          <div className="xl:col-span-4 space-y-4">
            {activePos && (
              <div className="bg-surface border border-border rounded-lg p-5 card-elevation space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-primary font-semibold">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Agregasi Posyandu Terpilih</span>
                    </div>
                    <h2 className="text-base font-bold text-text-primary mt-1">{activePos.nama}</h2>
                    <p className="text-xs text-text-secondary">
                      {activePos.desa}, {activePos.kecamatan}
                    </p>
                    <p className="text-[11px] text-text-muted mt-0.5">{activePos.puskesmas}</p>
                  </div>
                  <PriorityBadge level={activePos.priorityLevel} />
                </div>

                {activePos.koordinatAnomali && (
                  <div className="rounded-lg border border-warning/30 bg-warning-subtle p-3 text-xs text-on-warning-subtle flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Terdeteksi Anomali Koordinat Posyandu</p>
                      <p className="mt-0.5">{activePos.catatanAnomali}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-background p-3">
                    <span className="text-text-muted block">Balita Diukur</span>
                    <strong className="text-lg font-bold text-text-primary tabular-nums">
                      {formatInt(activePos.balitaDiukur)}
                    </strong>
                    <span className="block text-[11px] text-text-muted">
                      dari {formatInt(activePos.sasaranBalita)} sasaran
                    </span>
                  </div>
                  <div className="rounded-lg border border-danger/25 bg-danger-subtle/50 p-3">
                    <span className="text-on-danger-subtle block font-semibold">
                      Stunting (HAZ &lt; -2)
                    </span>
                    <strong className="text-lg font-bold text-danger tabular-nums">
                      {formatInt(activePos.stuntingCount)}
                    </strong>
                    <span className="block text-[11px] text-on-danger-subtle font-semibold">
                      Prevalensi {formatPct(activePos.stuntingCount, activePos.balitaDiukur)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-border">
                    <span className="text-text-secondary">Sangat Pendek (HAZ &lt; -3 SD)</span>
                    <strong className="font-mono tabular-nums text-danger">
                      {formatInt(activePos.severelyStuntedCount)} balita
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-border">
                    <span className="text-text-secondary">Berat Kurang (WAZ &lt; -2 SD)</span>
                    <strong className="font-mono tabular-nums text-on-warning-subtle">
                      {formatInt(activePos.underweightCount)} balita
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-border">
                    <span className="text-text-secondary">Gizi Kurang (WHZ &lt; -2 SD)</span>
                    <strong className="font-mono tabular-nums text-on-info-subtle">
                      {formatInt(activePos.wastingCount)} balita
                    </strong>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-text-muted">Pembaruan Sinkronisasi</span>
                    <span className="text-text-secondary tabular-nums">
                      {activePos.updateTerakhir}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Daftar Cepat Posyandu */}
            <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
              <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary mb-2.5">
                Daftar Titik Posyandu ({markers.length})
              </h3>
              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {markers.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => setSelectedPos(pos)}
                    className={`w-full text-left px-3 py-2 rounded-md border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      activePos?.id === pos.id
                        ? 'bg-primary-subtle border-primary/30 text-on-primary-subtle font-semibold'
                        : 'bg-background border-border hover:bg-surface-muted'
                    }`}
                  >
                    <span className="truncate">{pos.nama}</span>
                    <StatusBadge variant={pos.stuntingCount > 0 ? 'danger' : 'neutral'}>
                      {pos.stuntingCount} kasus
                    </StatusBadge>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
