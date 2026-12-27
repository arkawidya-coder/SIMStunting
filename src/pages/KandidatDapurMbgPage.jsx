import { MapPin, Ruler, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LeafletMap } from '../components/LeafletMap';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { mbgService } from '../services/mbgService';
import { formatInt, formatMeters } from '../utils/formatters';

export function KandidatDapurMbgPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialZone = searchParams.get('zona') || 'pos-melati-04';

  const [selectedZonePosyanduId, setSelectedZonePosyanduId] = useState(initialZone);
  const [selectedDapurId, setSelectedDapurId] = useState(null);
  const [simulateEmpty, setSimulateEmpty] = useState(false);

  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () =>
      mbgService.getMbgCandidates({
        zonePosyanduId: selectedZonePosyanduId,
        simulateEmpty,
      }),
    [selectedZonePosyanduId, simulateEmpty, user?.role]
  );

  if (loading) return <LoadingState message="Menghitung kandidat dapur MBG aktif dari PostGIS..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        title="Akses Kandidat Dapur MBG Terbatas (HTTP 403)"
        description={
          error ||
          'Modul pemeringkatan kandidat Dapur MBG hanya dapat diakses oleh Dinas Kesehatan Kabupaten.'
        }
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const candidates = data.candidates || [];
  const activeZone = data.activeZone;

  const handleZoneChange = (posId) => {
    setSelectedZonePosyanduId(posId);
    setSelectedDapurId(null);
    setSearchParams({ zona: posId });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar Pilih Zona Prioritas */}
      <div className="bg-surface border border-border rounded-lg p-4 card-elevation flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="mbg-zone-select" className="text-xs font-bold text-text-primary">
            Zona Prioritas Acuan:
          </label>
          <select
            id="mbg-zone-select"
            value={activeZone?.posyanduId || selectedZonePosyanduId}
            onChange={(e) => handleZoneChange(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-medium text-text-primary focus:outline-none focus:border-border-focus"
          >
            {(data.zones || []).map((z) => (
              <option key={z.posyanduId} value={z.posyanduId}>
                #{z.peringkat} {z.namaZona} ({z.kasusStunting} stunting)
              </option>
            ))}
          </select>
          <StatusBadge variant="info">
            <Ruler className="w-3 h-3" />
            Jarak Garis Lurus PostGIS (Radius Layanan &le; 6 km)
          </StatusBadge>
        </div>

        <button
          type="button"
          onClick={() => setSimulateEmpty((prev) => !prev)}
          className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-muted cursor-pointer"
        >
          {simulateEmpty ? 'Tampilkan Kandidat Aktif' : 'Uji Kondisi Tanpa Kandidat'}
        </button>
      </div>

      {candidates.length === 0 ? (
        <EmptyState
          title="Tidak Ada Dapur MBG Aktif di Sekitar Zona Ini"
          description="Belum terdapat unit dapur MBG berstatus Aktif yang terdaftar dalam radius layanan untuk zona prioritas terpilih."
          actionLabel="Tampilkan Kandidat Aktif"
          onAction={() => setSimulateEmpty(false)}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Peta Garis Lurus PostGIS */}
          <div className="xl:col-span-7 bg-surface border border-border rounded-lg p-4 card-elevation space-y-3">
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Peta Jarak Garis Lurus ke Kandidat Dapur MBG Aktif
              </h2>
              <p className="text-xs text-text-secondary">
                Menampilkan pusat {activeZone.namaZona}, lingkaran batas layanan 6 km, dan jarak
                geodesik (ST_Distance) menuju dapur MBG aktif.
              </p>
            </div>
            <LeafletMap
              heightClass="h-[460px]"
              mbgData={{
                activeZone,
                candidates,
                maxServiceRadiusMeters: data.maxServiceRadiusMeters,
              }}
              layers={{ boundaries: false, markers: false, buffers: false }}
              selectedId={selectedDapurId}
              onSelectMbg={(d) => setSelectedDapurId(d.id)}
            />
          </div>

          {/* Daftar Kandidat Dapur MBG Terurut */}
          <div className="xl:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-primary" />
                Kandidat Dapur MBG Aktif ({candidates.length})
              </h2>
              <span className="text-xs text-text-muted">Urut jarak terdekat</span>
            </div>

            {candidates.map((dapur) => {
              const dist = formatMeters(dapur.jarakMeters);
              const isSelected = selectedDapurId === dapur.id;
              return (
                <button
                  key={dapur.id}
                  type="button"
                  onClick={() => setSelectedDapurId(dapur.id)}
                  className={`w-full text-left bg-surface border rounded-lg p-4 card-elevation transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-primary ring-1 ring-primary/30 bg-primary-subtle/20'
                      : 'border-border hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-primary text-on-primary text-xs font-bold flex items-center justify-center shrink-0">
                        #{dapur.peringkat}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-text-primary">{dapur.nama}</p>
                        <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{dapur.alamat}</span>
                        </p>
                      </div>
                    </div>
                    <StatusBadge variant={dapur.dalamRadiusLayanan ? 'success' : 'warning'}>
                      {dapur.dalamRadiusLayanan ? 'Dalam 6 km' : 'Di Luar 6 km'}
                    </StatusBadge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border text-xs">
                    <div>
                      <span className="text-[11px] text-text-muted block">Jarak Garis Lurus</span>
                      <strong className="font-mono tabular-nums text-primary">{dist.km}</strong>
                      <span className="block text-[10px] text-text-muted tabular-nums">
                        ({dist.m})
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-text-muted block">Sisa Kapasitas</span>
                      <strong className="font-mono tabular-nums text-text-primary">
                        {formatInt(dapur.sisaKapasitas)} porsi
                      </strong>
                      <span className="block text-[10px] text-text-muted">
                        dari {formatInt(dapur.kapasitasPorsiHarian)}/hari
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-text-muted block">Pengelola</span>
                      <strong className="text-text-primary truncate block">
                        {dapur.penanggungJawab}
                      </strong>
                      <span className="block text-[10px] text-success font-semibold">
                        Status {dapur.statusOperasional}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
