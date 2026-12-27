import { Calculator, Loader2, Ruler, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  deriveHazStatus,
  deriveWazStatus,
  deriveWhzStatus,
  estimateWhoZScores,
} from '../utils/anthropometry';

export function BalitaMeasurementModal({
  open,
  mode = 'existing', // 'existing' | 'new'
  child = null,
  posyanduOptions = [],
  onClose,
  onSubmit,
  submitting = false,
}) {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [nama, setNama] = useState('');
  const [nik, setNik] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [namaIbu, setNamaIbu] = useState('');
  const [posyanduId, setPosyanduId] = useState('');

  const [tanggalPengukuran, setTanggalPengukuran] = useState(todayIso);
  const [usiaBulan, setUsiaBulan] = useState('');
  const [beratKg, setBeratKg] = useState('');
  const [tinggiCm, setTinggiCm] = useState('');
  const [haz, setHaz] = useState('0');
  const [waz, setWaz] = useState('0');
  const [whz, setWhz] = useState('0');
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setTanggalPengukuran(todayIso);

    if (mode === 'existing' && child) {
      setNama(child.nama || '');
      setJenisKelamin(child.jenisKelamin || 'Laki-laki');
      setUsiaBulan(String(child.usiaBulan ?? ''));
      setBeratKg(String(child.pengukuranTerakhir?.beratKg ?? ''));
      setTinggiCm(String(child.pengukuranTerakhir?.tinggiCm ?? ''));
      setHaz(String(child.pengukuranTerakhir?.haz ?? 0));
      setWaz(String(child.pengukuranTerakhir?.waz ?? 0));
      setWhz(String(child.pengukuranTerakhir?.whz ?? 0));
    } else {
      setNama('');
      setNik('');
      setJenisKelamin('Laki-laki');
      setTanggalLahir('');
      setNamaIbu('');
      setPosyanduId(posyanduOptions[0]?.id || '');
      setUsiaBulan('12');
      setBeratKg('');
      setTinggiCm('');
      setHaz('0');
      setWaz('0');
      setWhz('0');
    }
  }, [open, mode, child, posyanduOptions, todayIso]);

  if (!open) return null;

  const handleRecalculate = (nextBerat = beratKg, nextTinggi = tinggiCm, nextUsia = usiaBulan, nextJk = jenisKelamin) => {
    const b = Number(nextBerat);
    const t = Number(nextTinggi);
    const u = Number(nextUsia);
    if (b > 0 && t > 0 && u >= 0) {
      const est = estimateWhoZScores({
        jenisKelamin: nextJk,
        usiaBulan: u,
        beratKg: b,
        tinggiCm: t,
      });
      setHaz(String(est.haz));
      setWaz(String(est.waz));
      setWhz(String(est.whz));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    const u = Number(usiaBulan);
    const b = Number(beratKg);
    const t = Number(tinggiCm);
    const zH = Number(haz);
    const zW = Number(waz);
    const zWH = Number(whz);

    if (mode === 'new') {
      if (!nama.trim()) return setFormError('Nama balita wajib diisi.');
      if (!posyanduId) return setFormError('Pilih Posyandu terlebih dahulu.');
    }
    if (Number.isNaN(u) || u < 0 || u > 60) {
      return setFormError('Usia balita harus antara 0 hingga 60 bulan.');
    }
    if (Number.isNaN(b) || b <= 0 || b > 40) {
      return setFormError('Berat badan harus lebih dari 0 kg dan maksimal 40 kg.');
    }
    if (Number.isNaN(t) || t < 35 || t > 130) {
      return setFormError('Tinggi/panjang badan harus antara 35 cm hingga 130 cm.');
    }
    if ([zH, zW, zWH].some((v) => Number.isNaN(v))) {
      return setFormError('Nilai Z-Score HAZ, WAZ, dan WHZ harus berupa angka valid.');
    }

    onSubmit({
      mode,
      balitaId: child?.id,
      nama: nama.trim().toUpperCase(),
      nik: nik.trim(),
      jenisKelamin,
      tanggalLahir: tanggalLahir || '-',
      namaIbu: namaIbu.trim() || '-',
      posyanduId,
      tanggalPengukuran,
      usiaBulan: Math.round(u),
      beratKg: Number(b.toFixed(1)),
      tinggiCm: Number(t.toFixed(1)),
      haz: Number(zH.toFixed(2)),
      waz: Number(zW.toFixed(2)),
      whz: Number(zWH.toFixed(2)),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="balita-measurement-modal-title"
    >
      <div className="bg-surface border border-border rounded-lg w-full max-w-xl max-h-[92vh] overflow-y-auto card-elevation">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-primary" />
            <h2 id="balita-measurement-modal-title" className="text-sm font-bold text-text-primary">
              {mode === 'new'
                ? 'Input Balita & Pengukuran Antropometri Baru'
                : `Catat Pengukuran Baru — ${child?.nama}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-background cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {formError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle px-3.5 py-2.5 text-xs text-on-danger-subtle font-medium">
              {formError}
            </div>
          )}

          {mode === 'new' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-border">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Nama Balita <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: MUHAMMAD RIZKY"
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  NIK Balita (opsional, otomatis disamarkan)
                </label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary font-mono focus:outline-none focus:border-border-focus"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={jenisKelamin}
                  onChange={(e) => {
                    setJenisKelamin(e.target.value);
                    handleRecalculate(beratKg, tinggiCm, usiaBulan, e.target.value);
                  }}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Nama Ibu
                </label>
                <input
                  type="text"
                  value={namaIbu}
                  onChange={(e) => setNamaIbu(e.target.value)}
                  placeholder="Nama ibu kandung"
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-text-primary mb-1">
                  Posyandu <span className="text-danger">*</span>
                </label>
                <select
                  value={posyanduId}
                  onChange={(e) => setPosyanduId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
                >
                  {posyanduOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama} ({p.puskesmas})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Data Pengukuran Antropometri */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Tanggal Pengukuran
              </label>
              <input
                type="date"
                value={tanggalPengukuran}
                onChange={(e) => setTanggalPengukuran(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Usia Saat Diukur (bulan)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={usiaBulan}
                onChange={(e) => {
                  setUsiaBulan(e.target.value);
                  handleRecalculate(beratKg, tinggiCm, e.target.value, jenisKelamin);
                }}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary font-mono focus:outline-none focus:border-border-focus"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Berat Badan (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="40"
                value={beratKg}
                onChange={(e) => {
                  setBeratKg(e.target.value);
                  handleRecalculate(e.target.value, tinggiCm, usiaBulan, jenisKelamin);
                }}
                placeholder="Contoh: 10.5"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary font-mono focus:outline-none focus:border-border-focus"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Tinggi / Panjang Badan (cm)
              </label>
              <input
                type="number"
                step="0.1"
                min="35"
                max="130"
                value={tinggiCm}
                onChange={(e) => {
                  setTinggiCm(e.target.value);
                  handleRecalculate(beratKg, e.target.value, usiaBulan, jenisKelamin);
                }}
                placeholder="Contoh: 82.0"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary font-mono focus:outline-none focus:border-border-focus"
              />
            </div>
          </div>

          {/* Z-Score WHO LMS */}
          <div className="rounded-lg border border-border bg-background p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text-primary">
                Indeks Z-Score WHO LMS (Otomatis / Dapat Diedit)
              </span>
              <button
                type="button"
                onClick={() => handleRecalculate()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                Hitung Ulang WHO LMS
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">
                  TB/U (HAZ)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={haz}
                  onChange={(e) => setHaz(e.target.value)}
                  className="w-full h-8 rounded border border-border bg-surface px-2 text-xs font-mono text-text-primary"
                />
                <span className="block text-[10px] text-text-secondary mt-1">
                  {deriveHazStatus(haz)}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">
                  BB/U (WAZ)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={waz}
                  onChange={(e) => setWaz(e.target.value)}
                  className="w-full h-8 rounded border border-border bg-surface px-2 text-xs font-mono text-text-primary"
                />
                <span className="block text-[10px] text-text-secondary mt-1">
                  {deriveWazStatus(waz)}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-text-muted mb-1">
                  BB/TB (WHZ)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={whz}
                  onChange={(e) => setWhz(e.target.value)}
                  className="w-full h-8 rounded border border-border bg-surface px-2 text-xs font-mono text-text-primary"
                />
                <span className="block text-[10px] text-text-secondary mt-1">
                  {deriveWhzStatus(whz)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-9 px-4 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-background cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Menyimpan...' : 'Simpan Pengukuran'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
