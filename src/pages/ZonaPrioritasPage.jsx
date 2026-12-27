import { ArrowRight, Compass, Lock, Play, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LeafletMap } from '../components/LeafletMap';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { PriorityBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { gisService } from '../services/gisService';
import { formatInt, formatRadiusKm } from '../utils/formatters';
import { validateRadiusMeters } from '../utils/validators';

export function ZonaPrioritasPage() {
  const { user, permissions, globalRadiusMeters, setGlobalRadiusMeters } = useAuth();
  const navigate = useNavigate();

  const [radiusInput, setRadiusInput] = useState(String(globalRadiusMeters || 2000));
  const [radiusError, setRadiusError] = useState(null);
  const [rerunning, setRerunning] = useState(false);
  const [runFeedback, setRunFeedback] = useState(null);
  const [selectedZoneId, setSelectedZoneId] = useState(null);

  const { data, setData, loading, error, isForbidden, reload } = useAsyncData(
    () => gisService.getZoneAnalysis({ radiusMeters: globalRadiusMeters }),
    [globalRadiusMeters, user?.role]
  );

  if (loading) return <LoadingState message="Memuat poligon buffer zona prioritas PostGIS..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description={error || 'Anda tidak memiliki akses ke Analisis Zona Prioritas.'}
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const zones = data.zones || [];
  const selectedZone = zones.find((z) => z.id === selectedZoneId) || zones[0] || null;

  const handleRerunAnalysis = async (e) => {
    e.preventDefault();
    setRadiusError(null);
    setRunFeedback(null);

    const validationErr = validateRadiusMeters(radiusInput);
    if (validationErr) {
      setRadiusError(validationErr);
      return;
    }

    setRerunning(true);
    try {
      const nextRadius = Number(radiusInput);
      const updated = await gisService.rerunZoneAnalysis(nextRadius);
      setData(updated);
      setGlobalRadiusMeters(nextRadius);
      setRunFeedback(
        `Analisis zona prioritas PostGIS berhasil dijalankan ulang dengan radius buffer ${formatInt(nextRadius)} m.`
      );
    } catch (apiErr) {
      setRadiusError(apiErr?.message || 'Gagal menjalankan ulang analisis zona prioritas.');
    } finally {
      setRerunning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Panel Kalibrasi Parameter Radius PostGIS */}
      <div className="bg-surface border border-border rounded-lg p-4 card-elevation">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Parameter Buffer Spasial PostGIS ({data.metodeSpasial})
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Radius awal 2.000 m bersifat rancangan awal dan dapat dikalibrasi oleh Dinas
                Kesehatan Kabupaten. Pembaruan terakhir: <strong>{data.lastUpdatedAt}</strong>
              </p>
            </div>
          </div>

          {permissions.canManageZona ? (
            <form onSubmit={handleRerunAnalysis} className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="radius-zone-input" className="text-xs font-semibold text-text-secondary">
                  Radius (meter):
                </label>
                <input
                  id="radius-zone-input"
                  type="number"
                  min={500}
                  max={10000}
                  step={250}
                  value={radiusInput}
                  onChange={(e) => setRadiusInput(e.target.value)}
                  className="w-28 h-9 px-2.5 rounded-lg border border-border bg-background text-sm font-mono tabular-nums text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>
              <button
                type="submit"
                disabled={rerunning}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {rerunning ? 'Menghitung di PostGIS...' : 'Jalankan Ulang Analisis'}
              </button>
            </form>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-info-subtle border border-info/20 text-on-info-subtle text-xs font-medium">
              <Lock className="w-3.5 h-3.5" />
              <span>Hanya Baca • Radius aktif {formatInt(data.radiusMeters)} m</span>
            </div>
          )}
        </div>

        {radiusError && <p className="text-xs text-danger mt-2">{radiusError}</p>}
        {runFeedback && (
          <p className="text-xs text-on-success-subtle bg-success-subtle border border-success/25 rounded-md px-3 py-2 mt-3 font-medium">
            {runFeedback}
          </p>
        )}
      </div>

      {zones.length === 0 ? (
        <EmptyState
          title="Belum Ada Zona Prioritas"
          description="Tidak ditemukan zona prioritas stunting untuk parameter wilayah saat ini."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Peta Poligon Buffer PostGIS */}
            <div className="xl:col-span-8 bg-surface border border-border rounded-lg p-4 card-elevation space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                  <Compass className="w-4 h-4 text-primary" />
                  Visualisasi Poligon Buffer Zona Prioritas ({formatRadiusKm(data.radiusMeters)})
                </h3>
                <span className="text-xs text-text-muted">
                  Klik poligon zona untuk melihat detail peringkat
                </span>
              </div>
              <LeafletMap
                heightClass="h-[440px]"
                wilayahGeoJson={data.wilayahGeoJson}
                zoneBuffers={zones}
                layers={{ boundaries: true, buffers: true, markers: false }}
                selectedId={selectedZone?.id}
                onSelectZone={(z) => setSelectedZoneId(z.id)}
              />
            </div>

            {/* Detail Zona Terpilih */}
            <div className="xl:col-span-4 bg-surface border border-border rounded-lg p-5 card-elevation flex flex-col justify-between space-y-4">
              {selectedZone && (
                <>
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
                      <div>
                        <span className="text-xs font-mono font-bold text-primary">
                          PERINGKAT #{selectedZone.peringkat}
                        </span>
                        <h3 className="text-base font-bold text-text-primary mt-0.5">
                          {selectedZone.namaZona}
                        </h3>
                        <p className="text-xs text-text-secondary">
                          {selectedZone.desa}, {selectedZone.kecamatan}
                        </p>
                      </div>
                      <PriorityBadge level={selectedZone.priorityLevel} />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-border bg-background p-3">
                        <span className="text-text-muted block">Skor Prioritas</span>
                        <strong className="text-xl font-bold text-primary font-mono tabular-nums">
                          {String(selectedZone.skorPrioritas).replace('.', ',')}
                        </strong>
                      </div>
                      <div className="rounded-lg border border-danger/25 bg-danger-subtle/50 p-3">
                        <span className="text-on-danger-subtle block font-semibold">
                          Stunting Dalam Buffer
                        </span>
                        <strong className="text-xl font-bold text-danger font-mono tabular-nums">
                          {formatInt(selectedZone.kasusDalamBuffer)}
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-border">
                        <span className="text-text-secondary">Kasus Stunting Posyandu</span>
                        <strong className="tabular-nums text-text-primary">
                          {formatInt(selectedZone.kasusStunting)} ({String(selectedZone.prevalensiPct).replace('.', ',')}%)
                        </strong>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-border">
                        <span className="text-text-secondary">Radius Buffer PostGIS</span>
                        <strong className="font-mono tabular-nums text-text-primary">
                          {formatInt(selectedZone.radiusMeters)} m
                        </strong>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-border">
                        <span className="text-text-secondary">Dapur MBG Aktif &le; 6 km</span>
                        <strong className="tabular-nums text-primary">
                          {formatInt(selectedZone.dapurTerdekatCount)} kandidat
                        </strong>
                      </div>
                    </div>
                  </div>

                  {permissions.canViewMbg ? (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/kandidat-dapur-mbg?zona=${selectedZone.posyanduId}`)
                      }
                      className="w-full h-10 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Lihat Kandidat Dapur MBG untuk Zona Ini
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <p className="text-[11px] text-text-muted bg-background border border-border rounded-md p-2.5">
                      Pemetaan Kandidat Dapur MBG hanya tersedia untuk peran Dinas Kesehatan
                      Kabupaten.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Tabel Peringkat Seluruh Zona */}
          <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-bold text-text-primary">
                Tabel Peringkat Zona Prioritas (zone_analysis)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                    <th className="py-3 px-4">Peringkat</th>
                    <th className="py-3 px-3">Zona / Posyandu</th>
                    <th className="py-3 px-3 text-right">Kasus Stunting</th>
                    <th className="py-3 px-3 text-right">Dalam Buffer</th>
                    <th className="py-3 px-3 text-right">Skor Prioritas</th>
                    <th className="py-3 px-4 text-right">Tingkat Prioritas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {zones.map((z) => (
                    <tr
                      key={z.id}
                      onClick={() => setSelectedZoneId(z.id)}
                      className={`cursor-pointer transition-colors ${
                        selectedZone?.id === z.id ? 'bg-primary-subtle/50' : 'hover:bg-background'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-primary">#{z.peringkat}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-text-primary">{z.namaZona}</p>
                        <p className="text-[11px] text-text-muted">
                          {z.desa}, {z.kecamatan}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-danger">
                        {formatInt(z.kasusStunting)} ({String(z.prevalensiPct).replace('.', ',')}%)
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatInt(z.kasusDalamBuffer)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                        {String(z.skorPrioritas).replace('.', ',')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <PriorityBadge level={z.priorityLevel} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
