import { Building2, Loader2, MapPin, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { LeafletMap } from '../components/LeafletMap';
import { ErrorState, LoadingState, UnauthorizedState } from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { gisService } from '../services/gisService';
import { formatInt } from '../utils/formatters';

export function MasterWilayahPage() {
  const { user } = useAuth();
  const { data, setData, loading, error, isForbidden, reload } = useAsyncData(
    () => gisService.getMasterWilayah(),
    [user?.role]
  );

  const [modalMode, setModalMode] = useState(null); // 'wilayah' | 'posyandu' | null
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formError, setFormError] = useState(null);

  const [wilForm, setWilForm] = useState({
    kode: '',
    nama: '',
    puskesmas: '',
    desaList: '',
    centerLat: '-1.2715',
    centerLng: '116.8345',
  });

  const [posForm, setPosForm] = useState({
    nama: '',
    wilayahId: '',
    desa: '',
    kecamatan: 'Kec. Balikpapan Kota',
    latitude: '-1.2715',
    longitude: '116.8345',
    sasaranBalita: '0',
  });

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

  const openWilayahModal = () => {
    setFormError(null);
    setWilForm({
      kode: '',
      nama: '',
      puskesmas: '',
      desaList: '',
      centerLat: '-1.2715',
      centerLng: '116.8345',
    });
    setModalMode('wilayah');
  };

  const openPosyanduModal = () => {
    setFormError(null);
    const firstWil = data.wilayah?.[0];
    setPosForm({
      nama: '',
      wilayahId: firstWil?.id || '',
      desa: firstWil?.nama || '',
      kecamatan: 'Kec. Balikpapan Kota',
      latitude: '-1.2715',
      longitude: '116.8345',
      sasaranBalita: '0',
    });
    setModalMode('posyandu');
  };

  const handleSubmitWilayah = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!wilForm.kode.trim() || !wilForm.nama.trim() || !wilForm.puskesmas.trim()) {
      return setFormError('Kode BPS, Nama Wilayah, dan Puskesmas Pembina wajib diisi.');
    }
    const lat = Number(wilForm.centerLat);
    const lng = Number(wilForm.centerLng);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -11 || lat > 6 || lng < 95 || lng > 141) {
      return setFormError('Koordinat titik tengah wilayah di Indonesia tidak valid.');
    }

    setSubmitting(true);
    try {
      const res = await gisService.createWilayah({
        ...wilForm,
        centerLat: lat,
        centerLng: lng,
      });
      setData((prev) => ({
        ...prev,
        wilayah: [...(prev.wilayah || []), res.item],
      }));
      setFeedback({ type: 'success', text: `Wilayah "${res.item.nama}" berhasil ditambahkan.` });
      setModalMode(null);
    } catch (err) {
      setFormError(err?.message || 'Gagal menambahkan wilayah baru.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPosyandu = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!posForm.nama.trim() || !posForm.wilayahId) {
      return setFormError('Nama Posyandu dan Wilayah wajib diisi.');
    }
    const lat = Number(posForm.latitude);
    const lng = Number(posForm.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -11 || lat > 6 || lng < 95 || lng > 141) {
      return setFormError('Koordinat Latitude / Longitude Posyandu tidak valid.');
    }

    setSubmitting(true);
    try {
      const res = await gisService.createPosyandu({
        ...posForm,
        latitude: lat,
        longitude: lng,
        sasaranBalita: Number(posForm.sasaranBalita || 0),
      });
      setData((prev) => ({
        ...prev,
        posyandu: [...(prev.posyandu || []), res.item],
        wilayah: (prev.wilayah || []).map((w) =>
          w.id === res.item.wilayahId
            ? { ...w, jumlahPosyandu: (w.jumlahPosyandu || 0) + 1 }
            : w
        ),
      }));
      setFeedback({ type: 'success', text: `Posyandu "${res.item.nama}" berhasil ditambahkan.` });
      setModalMode(null);
    } catch (err) {
      setFormError(err?.message || 'Gagal menambahkan posyandu baru.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-xs font-medium flex items-center justify-between ${
            feedback.type === 'success'
              ? 'border-success/30 bg-success-subtle text-on-success-subtle'
              : 'border-danger/30 bg-danger-subtle text-on-danger-subtle'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline ml-4 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="bg-surface border border-border rounded-lg p-4 card-elevation space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            Peta Referensi Poligon Wilayah (SRID 4326) &amp; Titik Posyandu
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openWilayahModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Wilayah
            </button>
            <button
              type="button"
              onClick={openPosyanduModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary bg-surface text-primary text-xs font-semibold hover:bg-primary-subtle transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Posyandu
            </button>
          </div>
        </div>
        <LeafletMap
          heightClass="h-[340px]"
          wilayahGeoJson={data.wilayah}
          posyanduMarkers={data.posyandu}
          layers={{ boundaries: true, markers: true }}
        />
      </div>

      {/* Tabel Master Wilayah */}
      <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Daftar Referensi Wilayah &amp; Puskesmas Pembina ({data.wilayah.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                <th className="py-3 px-4">Kode BPS</th>
                <th className="py-3 px-3">Wilayah / Kelurahan</th>
                <th className="py-3 px-3">Puskesmas Pembina</th>
                <th className="py-3 px-3">Desa / Kelurahan</th>
                <th className="py-3 px-3 text-right">Posyandu</th>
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
                  <td className="py-3 px-3 text-text-secondary">{(w.desaList || []).join(', ')}</td>
                  <td className="py-3 px-3 text-right font-mono">{formatInt(w.jumlahPosyandu)}</td>
                  <td className="py-3 px-4 text-right">
                    <StatusBadge variant="success">SRID 4326 Aktif</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel Master Posyandu */}
      <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            Daftar Referensi Posyandu ({data.posyandu.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                <th className="py-3 px-4">Nama Posyandu</th>
                <th className="py-3 px-3">Desa / Kelurahan</th>
                <th className="py-3 px-3">Kecamatan</th>
                <th className="py-3 px-3">Puskesmas</th>
                <th className="py-3 px-3 text-right">Koordinat (Lat, Lng)</th>
                <th className="py-3 px-4 text-right">Sasaran Balita</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.posyandu.map((p) => (
                <tr key={p.id} className="hover:bg-background/70">
                  <td className="py-3 px-4 font-semibold text-text-primary">{p.nama}</td>
                  <td className="py-3 px-3 text-text-secondary">{p.desa}</td>
                  <td className="py-3 px-3 text-text-secondary">{p.kecamatan}</td>
                  <td className="py-3 px-3 text-text-secondary">{p.puskesmas}</td>
                  <td className="py-3 px-3 text-right font-mono text-text-secondary">
                    {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{formatInt(p.sasaranBalita)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Wilayah / Posyandu */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-border rounded-lg w-full max-w-lg card-elevation overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-text-primary">
                {modalMode === 'wilayah' ? 'Tambah Master Wilayah Baru' : 'Tambah Master Posyandu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 rounded-md text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'wilayah' ? (
              <form onSubmit={handleSubmitWilayah} className="p-5 space-y-3.5">
                {formError && (
                  <div className="rounded-lg border border-danger/30 bg-danger-subtle px-3 py-2 text-xs text-on-danger-subtle">
                    {formError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Kode BPS <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={wilForm.kode}
                      onChange={(e) => setWilForm((p) => ({ ...p, kode: e.target.value }))}
                      placeholder="Contoh: 6471041003"
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Nama Wilayah / Kelurahan <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={wilForm.nama}
                      onChange={(e) => setWilForm((p) => ({ ...p, nama: e.target.value }))}
                      placeholder="Contoh: Kel. Damai"
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    Puskesmas Pembina <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    value={wilForm.puskesmas}
                    onChange={(e) => setWilForm((p) => ({ ...p, puskesmas: e.target.value }))}
                    placeholder="Contoh: Puskesmas Damai"
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    Daftar Desa / Kelurahan (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={wilForm.desaList}
                    onChange={(e) => setWilForm((p) => ({ ...p, desaList: e.target.value }))}
                    placeholder="Contoh: Kel. Damai"
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Titik Tengah Latitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={wilForm.centerLat}
                      onChange={(e) => setWilForm((p) => ({ ...p, centerLat: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Titik Tengah Longitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={wilForm.centerLng}
                      onChange={(e) => setWilForm((p) => ({ ...p, centerLng: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="h-9 px-4 rounded-lg border border-border text-xs font-semibold text-text-secondary cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Simpan Wilayah
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitPosyandu} className="p-5 space-y-3.5">
                {formError && (
                  <div className="rounded-lg border border-danger/30 bg-danger-subtle px-3 py-2 text-xs text-on-danger-subtle">
                    {formError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    Nama Posyandu <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    value={posForm.nama}
                    onChange={(e) => setPosForm((p) => ({ ...p, nama: e.target.value }))}
                    placeholder="Contoh: Posyandu Melati 01"
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    Wilayah Induk <span className="text-danger">*</span>
                  </label>
                  <select
                    value={posForm.wilayahId}
                    onChange={(e) => {
                      const wil = data.wilayah.find((w) => w.id === e.target.value);
                      setPosForm((p) => ({
                        ...p,
                        wilayahId: e.target.value,
                        desa: wil?.nama || p.desa,
                      }));
                    }}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                  >
                    {data.wilayah.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nama} ({w.puskesmas})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Desa / Kelurahan
                    </label>
                    <input
                      type="text"
                      value={posForm.desa}
                      onChange={(e) => setPosForm((p) => ({ ...p, desa: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Kecamatan
                    </label>
                    <input
                      type="text"
                      value={posForm.kecamatan}
                      onChange={(e) => setPosForm((p) => ({ ...p, kecamatan: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={posForm.latitude}
                      onChange={(e) => setPosForm((p) => ({ ...p, latitude: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={posForm.longitude}
                      onChange={(e) => setPosForm((p) => ({ ...p, longitude: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">
                      Sasaran Balita
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={posForm.sasaranBalita}
                      onChange={(e) => setPosForm((p) => ({ ...p, sasaranBalita: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm font-mono text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="h-9 px-4 rounded-lg border border-border text-xs font-semibold text-text-secondary cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Simpan Posyandu
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
