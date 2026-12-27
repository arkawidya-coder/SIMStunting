import { Save, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { UnauthorizedState } from '../components/StateFeedback';
import { ROLES } from '../constants/roles';
import { useAuth } from '../hooks/useAuth';
import { gisService } from '../services/gisService';
import { formatInt, formatRadiusKm } from '../utils/formatters';
import { validateRadiusMeters } from '../utils/validators';

export function PengaturanRadiusPage() {
  const { user, globalRadiusMeters, setGlobalRadiusMeters } = useAuth();
  const [radiusInput, setRadiusInput] = useState(String(globalRadiusMeters || 2000));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedNotice, setSavedNotice] = useState(null);

  if (user?.role !== ROLES.ADMINISTRATOR_SISTEM) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description="Halaman Pengaturan Radius Zona hanya dapat diakses oleh Administrator Sistem."
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    const validationErr = validateRadiusMeters(radiusInput);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    try {
      const nextVal = Number(radiusInput);
      const res = await gisService.updateRadiusSetting(nextVal);
      setGlobalRadiusMeters(res.radiusMeters);
      setSavedNotice(
        `Radius default buffer PostGIS diperbarui menjadi ${formatInt(res.radiusMeters)} m (${formatRadiusKm(res.radiusMeters)}) pada ${res.updatedAt}.`
      );
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan konfigurasi radius.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="bg-surface border border-border rounded-lg p-6 card-elevation space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-subtle text-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Konfigurasi Radius Default Buffer Zona Prioritas
            </h2>
            <p className="text-xs text-text-secondary mt-1 leading-relaxed">
              Parameter ini digunakan oleh proses PostGIS (ST_Buffer / ST_DWithin SRID 4326) di
              backend sebagai radius bawaan analisis zona prioritas. Nilai rancangan awal adalah
              2.000 meter (2 km) dan dapat dikalibrasi sesuai kondisi geografis kabupaten.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-border">
          <div>
            <label
              htmlFor="admin-radius-input"
              className="block text-xs font-semibold text-text-primary mb-1.5"
            >
              Radius Buffer Default (dalam meter, rentang 500 m – 10.000 m)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="admin-radius-input"
                type="number"
                min={500}
                max={10000}
                step={250}
                value={radiusInput}
                onChange={(e) => setRadiusInput(e.target.value)}
                className="w-40 h-10 px-3 rounded-lg border border-border bg-background font-mono tabular-nums text-sm text-text-primary focus:outline-none focus:border-border-focus"
              />
              <span className="text-xs text-text-secondary">
                Setara <strong>{formatRadiusKm(Number(radiusInput) || 0)}</strong>
              </span>
            </div>
            {error && <p className="text-xs text-danger mt-1.5">{error}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[1000, 1500, 2000, 3000, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRadiusInput(String(preset))}
                className={`px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                  Number(radiusInput) === preset
                    ? 'bg-primary-subtle border-primary/30 text-on-primary-subtle'
                    : 'bg-background border-border text-text-secondary hover:bg-surface-muted'
                }`}
              >
                {formatInt(preset)} m
              </button>
            ))}
          </div>

          {savedNotice && (
            <div className="rounded-lg border border-success/30 bg-success-subtle px-3.5 py-2.5 text-xs font-semibold text-on-success-subtle">
              {savedNotice}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan Parameter...' : 'Simpan Pengaturan Radius'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
