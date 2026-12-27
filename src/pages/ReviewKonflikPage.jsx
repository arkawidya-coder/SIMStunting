import { CheckCircle2, Clock, GitCompareArrows, Lock } from 'lucide-react';
import { useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { konflikService } from '../services/konflikService';
import { formatZScore } from '../utils/formatters';
import { validateRequiredText } from '../utils/validators';

export function ReviewKonflikPage() {
  const { user, permissions, setPendingConflictsCount } = useAuth();
  const [selectedId, setSelectedId] = useState(null);
  const [pilihan, setPilihan] = useState('Versi Baru');
  const [alasan, setAlasan] = useState('');
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  const { data, setData, loading, error, isForbidden, reload } = useAsyncData(
    () => konflikService.getConflicts(),
    [user?.role]
  );

  if (loading) return <LoadingState message="Memuat antrean konflik pengukuran..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description={error || 'Anda tidak memiliki akses ke halaman Review Konflik Pengukuran.'}
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const items = data.items || [];
  const selectedConflict = items.find((c) => c.id === selectedId) || items[0] || null;

  const handleResolve = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const err = validateRequiredText(alasan, 'Alasan keputusan klinis', 10);
    if (err) {
      setFormError(err);
      return;
    }

    setSubmitting(true);
    try {
      const res = await konflikService.resolveConflict(selectedConflict.id, {
        pilihan,
        alasan: alasan.trim(),
      });
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === selectedConflict.id ? res.item : item)),
        pendingCount: res.pendingCount,
      }));
      setPendingConflictsCount(res.pendingCount);
      setAlasan('');
      setSuccessMsg(
        `Konflik ${res.item.kodeKonflik} berhasil diselesaikan (${pilihan}) dan tercatat pada measurement_revisions.`
      );
    } catch (apiErr) {
      setFormError(apiErr?.message || 'Gagal menyimpan keputusan konflik.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {!permissions.canResolveKonflik && (
        <div className="rounded-lg border border-info/25 bg-info-subtle px-4 py-2.5 text-xs text-on-info-subtle flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode Hanya Baca (Read-Only): Hanya peran <strong>Bidan/Koordinator</strong> yang
            berwenang menetapkan nilai final konflik pengukuran.
          </span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success-subtle px-4 py-2.5 text-xs font-semibold text-on-success-subtle"
        >
          {successMsg}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Tidak Ada Konflik Pengukuran"
          description="Seluruh kiriman sinkronisasi dari aplikasi mobile Kader Posyandu dalam kondisi konsisten."
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Daftar Antrean Konflik */}
          <div className="xl:col-span-4 bg-surface border border-border rounded-lg card-elevation overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <GitCompareArrows className="w-4 h-4 text-warning" />
                Antrean Konflik ({items.length})
              </h2>
              <StatusBadge variant="warning">{data.pendingCount} Menunggu</StatusBadge>
            </div>
            <div className="divide-y divide-border">
              {items.map((item) => {
                const active = selectedConflict?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setFormError(null);
                      setSuccessMsg(null);
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-primary-subtle/60 border-l-4 border-l-primary' : 'hover:bg-background'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-bold text-text-muted">
                          {item.kodeKonflik}
                        </p>
                        <p className="text-sm font-bold text-text-primary mt-0.5">
                          {item.namaBalita}
                        </p>
                        <p className="text-xs text-text-secondary mt-0.5">{item.posyandu}</p>
                      </div>
                      <StatusBadge
                        variant={item.status === 'Menunggu Keputusan' ? 'warning' : 'success'}
                      >
                        {item.status}
                      </StatusBadge>
                    </div>
                    <p className="text-[11px] text-text-muted mt-2">{item.jenisKonflik}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Perbandingan Konflik */}
          <div className="xl:col-span-8">
            {selectedConflict && (
              <div className="bg-surface border border-border rounded-lg p-5 card-elevation space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {selectedConflict.kodeKonflik}
                      </span>
                      <StatusBadge
                        variant={
                          selectedConflict.status === 'Menunggu Keputusan' ? 'warning' : 'success'
                        }
                      >
                        {selectedConflict.status}
                      </StatusBadge>
                    </div>
                    <h2 className="text-base font-bold text-text-primary mt-1">
                      {selectedConflict.namaBalita}
                    </h2>
                    <p className="text-xs text-text-secondary mt-0.5">
                      NIK Tersamar: <span className="font-mono">{selectedConflict.nikMasked}</span>{' '}
                      • {selectedConflict.posyandu}, {selectedConflict.kecamatan} • Tanggal Ukur:{' '}
                      {selectedConflict.tanggalPengukuran}
                    </p>
                  </div>
                </div>

                {/* Perbandingan Side-by-Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { key: 'Versi Lama', data: selectedConflict.versiLama },
                    { key: 'Versi Baru', data: selectedConflict.versiBaru },
                  ].map((side) => (
                    <div
                      key={side.key}
                      className="rounded-lg border border-border bg-background/70 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-text-primary">
                          {side.key}
                        </span>
                        <StatusBadge variant={side.data.haz < -2 ? 'danger' : 'success'}>
                          {side.data.hazStatus}
                        </StatusBadge>
                      </div>
                      <p className="text-[11px] text-text-secondary">{side.data.sumber}</p>
                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="bg-surface border border-border rounded p-2.5">
                          <span className="text-[11px] text-text-muted block">Berat Badan</span>
                          <strong className="text-sm font-mono tabular-nums text-text-primary">
                            {side.data.beratKg.toFixed(1)} kg
                          </strong>
                        </div>
                        <div className="bg-surface border border-border rounded p-2.5">
                          <span className="text-[11px] text-text-muted block">Tinggi Badan</span>
                          <strong className="text-sm font-mono tabular-nums text-text-primary">
                            {side.data.tinggiCm.toFixed(1)} cm
                          </strong>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums pt-1">
                        <div className="bg-surface border border-border rounded px-2 py-1.5">
                          HAZ: <strong className="text-text-primary">{formatZScore(side.data.haz)}</strong>
                        </div>
                        <div className="bg-surface border border-border rounded px-2 py-1.5">
                          WAZ: <strong className="text-text-primary">{formatZScore(side.data.waz)}</strong>
                        </div>
                        <div className="bg-surface border border-border rounded px-2 py-1.5">
                          WHZ: <strong className="text-text-primary">{formatZScore(side.data.whz)}</strong>
                        </div>
                      </div>
                      <p className="text-[11px] text-text-muted flex items-center gap-1 pt-1">
                        <Clock className="w-3 h-3" />
                        Catat: {side.data.waktuCatat} • Sinkron: {side.data.waktuSinkron}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Form Resolusi (Khusus Bidan/Koordinator & Status Menunggu) */}
                {selectedConflict.status === 'Menunggu Keputusan' ? (
                  permissions.canResolveKonflik ? (
                    <form
                      onSubmit={handleResolve}
                      className="rounded-lg border border-primary/25 bg-primary-subtle/30 p-4 space-y-3"
                    >
                      <h3 className="text-xs font-bold uppercase text-text-primary">
                        Penetapan Nilai Final oleh Bidan/Koordinator
                      </h3>
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        {['Versi Lama', 'Versi Baru'].map((opt) => (
                          <label
                            key={opt}
                            className="inline-flex items-center gap-2 font-semibold text-text-primary cursor-pointer"
                          >
                            <input
                              type="radio"
                              name="pilihan-konflik"
                              value={opt}
                              checked={pilihan === opt}
                              onChange={() => setPilihan(opt)}
                              className="accent-primary"
                            />
                            Gunakan {opt} sebagai Nilai Aktif
                          </label>
                        ))}
                      </div>

                      <div>
                        <label
                          htmlFor="alasan-konflik"
                          className="block text-xs font-semibold text-text-primary mb-1"
                        >
                          Alasan Keputusan Klinis (Wajib diisi untuk audit measurement_revisions)
                        </label>
                        <textarea
                          id="alasan-konflik"
                          rows={3}
                          value={alasan}
                          onChange={(e) => setAlasan(e.target.value)}
                          placeholder="Contoh: Telah dikonfirmasi dengan kader posyandu dan buku KIA, pengukuran ulang menggunakan stadiometer terkalibrasi."
                          className="w-full rounded-lg border border-border bg-surface p-2.5 text-xs text-text-primary focus:outline-none focus:border-border-focus"
                        />
                        {formError && <p className="text-xs text-danger mt-1">{formError}</p>}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {submitting ? 'Menyimpan Keputusan...' : 'Tetapkan Nilai Final'}
                        </button>
                      </div>
                    </form>
                  ) : null
                ) : (
                  selectedConflict.keputusanFinal && (
                    <div className="rounded-lg border border-success/30 bg-success-subtle p-4 text-xs">
                      <p className="font-bold text-on-success-subtle">
                        Keputusan Final: {selectedConflict.keputusanFinal.pilihan}
                      </p>
                      <p className="text-text-primary mt-1">
                        Alasan: {selectedConflict.keputusanFinal.alasan}
                      </p>
                      <p className="text-text-secondary mt-1">
                        Diputuskan oleh {selectedConflict.keputusanFinal.diputuskanOleh} pada{' '}
                        {selectedConflict.keputusanFinal.waktuKeputusan}
                      </p>
                    </div>
                  )
                )}

                {/* Riwayat Audit Revisi (measurement_revisions) */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary mb-2">
                    Riwayat Revisi (measurement_revisions)
                  </h3>
                  <div className="space-y-2">
                    {selectedConflict.revisiLog.map((log, index) => (
                      <div
                        key={index}
                        className="rounded-md border border-border bg-background px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-text-primary">{log.aktor}</strong>
                          <span className="text-[11px] text-text-muted tabular-nums">
                            {log.waktu}
                          </span>
                        </div>
                        <p className="text-text-secondary mt-0.5">{log.aksi}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
