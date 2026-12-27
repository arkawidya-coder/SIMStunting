import { Building2, MapPin } from 'lucide-react';
import { LeafletMap } from '../components/LeafletMap';
import { ErrorState, LoadingState, UnauthorizedState } from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { gisService } from '../services/gisService';

export function MasterWilayahPage() {
  const { user } = useAuth();
  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () => gisService.getMasterWilayah(),
    [user?.role]
  );

  if (loading) return <LoadingState message="Memuat master wilayah dan referensi posyandu..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description="Halaman Master Wilayah & Posyandu hanya dapat diakses oleh Administrator Sistem."
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div className="bg-surface border border-border rounded-lg p-4 card-elevation space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            Peta Referensi Poligon Wilayah (SRID 4326) & Titik Posyandu
          </h2>
          <StatusBadge variant="info">Entitas wilayah & posyandu</StatusBadge>
        </div>
        <LeafletMap
          heightClass="h-[340px]"
          wilayahGeoJson={data.wilayah}
          posyanduMarkers={data.posyandu}
          layers={{ boundaries: true, markers: true }}
        />
      </div>

      <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Daftar Referensi Kecamatan & Puskesmas Pembina
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                <th className="py-3 px-4">Kode BPS</th>
                <th className="py-3 px-3">Kecamatan</th>
                <th className="py-3 px-3">Puskesmas Pembina</th>
                <th className="py-3 px-3">Desa / Kelurahan</th>
                <th className="py-3 px-4 text-right">Status Geometri</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.wilayah.map((w) => (
                <tr key={w.id} className="hover:bg-background/70">
                  <td className="py-3 px-4 font-mono font-semibold text-text-secondary">
                    {w.kode}
                  </td>
                  <td className="py-3 px-3 font-semibold text-text-primary">{w.nama}</td>
                  <td className="py-3 px-3 text-text-secondary">{w.puskesmas}</td>
                  <td className="py-3 px-3 text-text-secondary">{w.desaList.join(', ')}</td>
                  <td className="py-3 px-4 text-right">
                    <StatusBadge variant="success">SRID 4326 Aktif</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
