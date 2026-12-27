import { CheckCircle2, CopyCheck, Lock, Plus, Ruler, Search, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BalitaMeasurementModal } from '../components/BalitaMeasurementModal';
import { FilterBar } from '../components/FilterBar';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { ReviewStatusBadge, StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { balitaService } from '../services/balitaService';
import { dashboardService } from '../services/dashboardService';
import { formatZScore } from '../utils/formatters';

export function BalitaPage() {
  const { user, permissions } = useAuth();
  const [filters, setFilters] = useState({
    wilayah: 'semua',
    puskesmas: 'semua',
    posyandu: 'semua',
    periode: 'Februari 2026',
  });
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('daftar'); // daftar | duplikasi
  const [selectedId, setSelectedId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [measurementModal, setMeasurementModal] = useState({ open: false, mode: 'existing' });
  const [posyanduOptions, setPosyanduOptions] = useState([]);

  useEffect(() => {
    if (!permissions.canVerifyBalita) return;
    let active = true;
    dashboardService
      .getFilterOptions()
      .then((res) => {
        if (active && Array.isArray(res?.posyandu)) {
          setPosyanduOptions(res.posyandu);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [permissions.canVerifyBalita]);

  const { data, setData, loading, error, isForbidden, reload } = useAsyncData(
    () => balitaService.getBalitaList({ ...filters, search }),
    [filters, search, user?.role]
  );

  if (loading) return <LoadingState message="Memuat daftar dan profil klinis balita..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        title="Akses Data Klinis Balita Ditolak (HTTP 403)"
        description={
          error ||
          'Administrator Sistem tidak memiliki akses otomatis terhadap data individu balita demi menjaga kerahasiaan data kesehatan pasien.'
        }
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const items = data.items || [];
  const duplicates = data.duplicates || [];
  const selectedChild = items.find((item) => item.id === selectedId) || items[0] || null;

  const handleVerify = async (balitaId) => {
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await balitaService.verifyBalitaMeasurement(balitaId);
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === balitaId ? res.item : item)),
      }));
      setFeedback({ type: 'success', text: 'Pengukuran terbaru balita berhasil diverifikasi.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal memverifikasi pengukuran.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDuplicateDecision = async (dupId, decision) => {
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await balitaService.resolveDuplicateCandidate(dupId, decision);
      setData((prev) => ({
        ...prev,
        duplicates: prev.duplicates.map((d) => (d.id === dupId ? res.item : d)),
      }));
      setFeedback({
        type: 'success',
        text: `Kandidat duplikasi telah ditandai sebagai "${decision}".`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Gagal memperbarui status duplikasi.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveMeasurement = async (payload) => {
    setActionBusy(true);
    setFeedback(null);
    try {
      if (payload.mode === 'new') {
        const res = await balitaService.createBalitaWithMeasurement(payload);
        setData((prev) => ({
          ...prev,
          items: [res.item, ...(prev.items || [])],
        }));
        setSelectedId(res.item.id);
        setActiveTab('daftar');
        setFeedback({
          type: 'success',
          text: `Balita baru ${res.item.nama} (${res.item.kodeLokal}) dan pengukuran awal berhasil disimpan.`,
        });
      } else {
        const res = await balitaService.recordBalitaMeasurement(payload.balitaId, payload);
        setData((prev) => ({
          ...prev,
          items: prev.items.map((item) => (item.id === payload.balitaId ? res.item : item)),
        }));
        setFeedback({
          type: 'success',
          text: `Pengukuran baru untuk ${res.item.nama} berhasil dicatat dan diverifikasi.`,
        });
      }
      setMeasurementModal({ open: false, mode: 'existing' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Gagal menyimpan data pengukuran balita.',
      });
    } finally {
      setActionBusy(false);
    }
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
        }}
        extraActions={
          <div className="flex flex-wrap items-center gap-2">
            {permissions.canVerifyBalita && (
              <button
                type="button"
                onClick={() => setMeasurementModal({ open: true, mode: 'new' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Input Balita &amp; Pengukuran
              </button>
            )}
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('daftar')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'daftar'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Daftar &amp; Detail Balita ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('duplikasi')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'duplikasi'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Potensi Duplikasi NIK ({duplicates.length})
              </button>
            </div>
          </div>
        }
      />

      {/* Pemberitahuan Mode Hanya Baca untuk Non-Bidan */}
      {!permissions.canVerifyBalita && (
        <div className="rounded-lg border border-info/25 bg-info-subtle px-4 py-2.5 text-xs text-on-info-subtle flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode Hanya Baca (Read-Only): Verifikasi klinis dan keputusan duplikasi NIK hanya dapat
            dieksekusi oleh peran <strong>Bidan/Koordinator</strong>.
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-success/30 bg-success-subtle text-on-success-subtle'
              : 'border-danger/30 bg-danger-subtle text-on-danger-subtle'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {activeTab === 'duplikasi' ? (
        <div className="bg-surface border border-border rounded-lg p-5 card-elevation space-y-4">
          <div>
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <CopyCheck className="w-4 h-4 text-warning" />
              Tinjauan Kandidat Duplikasi NIK (Blind Index HMAC Backend)
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Deteksi duplikasi dilakukan di server menggunakan blind index terenkripsi tanpa
              menampilkan NIK lengkap di antarmuka web.
            </p>
          </div>

          <div className="space-y-3">
            {duplicates.map((dup) => (
              <div
                key={dup.id}
                className="rounded-lg border border-border bg-background/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-text-primary">
                      NIK Tersamar: {dup.nikMasked}
                    </span>
                    <span className="text-text-muted font-mono text-[11px]">
                      ({dup.blindIndexPrefix})
                    </span>
                  </div>
                  <StatusBadge
                    variant={dup.status === 'Menunggu Tinjauan' ? 'warning' : 'success'}
                  >
                    {dup.status}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md border border-border bg-surface p-3">
                    <p className="text-[11px] font-bold uppercase text-text-muted">Rekaman A (Utama)</p>
                    <p className="font-bold text-text-primary mt-1">{dup.recordA.nama}</p>
                    <p className="text-text-secondary font-mono">{dup.recordA.kode}</p>
                    <p className="text-text-muted mt-1">
                      {dup.recordA.posyandu} • Ukur: {dup.recordA.terakhirUkur}
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-3">
                    <p className="text-[11px] font-bold uppercase text-text-muted">Rekaman B (Kandidat)</p>
                    <p className="font-bold text-text-primary mt-1">{dup.recordB.nama}</p>
                    <p className="text-text-secondary font-mono">{dup.recordB.kode}</p>
                    <p className="text-text-muted mt-1">
                      {dup.recordB.posyandu} • Ukur: {dup.recordB.terakhirUkur}
                    </p>
                  </div>
                </div>

                {permissions.canVerifyBalita && dup.status === 'Menunggu Tinjauan' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleDuplicateDecision(dup.id, 'Bukan Duplikat')}
                      className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-muted cursor-pointer"
                    >
                      Tandai Bukan Duplikat
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleDuplicateDecision(dup.id, 'Usulan Gabung Disetujui')}
                      className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                    >
                      Setujui Penggabungan Rekaman
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Daftar Balita (Kiri) */}
          <div className="xl:col-span-5 bg-surface border border-border rounded-lg card-elevation overflow-hidden flex flex-col">
            <div className="p-3.5 border-b border-border">
              <div className="relative">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama balita, kode lokal, atau posyandu..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-xs text-text-primary focus:outline-none focus:border-border-focus"
                />
              </div>
            </div>

            {items.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Balita Tidak Ditemukan"
                  description="Tidak ada data balita yang sesuai dengan filter wilayah atau kata kunci."
                />
              </div>
            ) : (
              <div className="divide-y divide-border max-h-[620px] overflow-y-auto">
                {items.map((child) => {
                  const isActive = selectedChild?.id === child.id;
                  const isStunted = child.pengukuranTerakhir.haz < -2;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setSelectedId(child.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isActive ? 'bg-primary-subtle/60 border-l-4 border-l-primary' : 'hover:bg-background'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-text-primary truncate">{child.nama}</p>
                          <p className="text-[11px] font-mono text-text-muted mt-0.5">
                            NIK: {child.nikMasked} • {child.usiaBulan} bln
                          </p>
                          <p className="text-xs text-text-secondary mt-1 truncate">
                            {child.posyandu} • {child.desa}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <StatusBadge variant={isStunted ? 'danger' : 'success'}>
                            HAZ {formatZScore(child.pengukuranTerakhir.haz)}
                          </StatusBadge>
                          <ReviewStatusBadge status={child.statusVerifikasi} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Profil Klinis Balita (Kanan) */}
          <div className="xl:col-span-7">
            {!selectedChild ? (
              <EmptyState
                title="Pilih Data Balita"
                description="Pilih salah satu balita pada daftar sebelah kiri untuk melihat hasil Z-Score WHO LMS dan riwayat pertumbuhan."
              />
            ) : (
              <div className="bg-surface border border-border rounded-lg p-5 card-elevation space-y-5">
                {/* Header Profil */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-text-primary">
                        {selectedChild.nama}
                      </h2>
                      <ReviewStatusBadge status={selectedChild.statusVerifikasi} />
                    </div>
                    <p className="text-xs text-text-secondary mt-1">
                      NIK Tersamar:{' '}
                      <strong className="font-mono text-text-primary">
                        {selectedChild.nikMasked}
                      </strong>{' '}
                      • Kode: <span className="font-mono">{selectedChild.kodeLokal}</span>
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {selectedChild.jenisKelamin} • Usia {selectedChild.usiaBulan} bulan (Lahir{' '}
                      {selectedChild.tanggalLahir}) • Ibu: {selectedChild.namaIbu}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {selectedChild.posyandu}, {selectedChild.desa}, {selectedChild.kecamatan}
                    </p>
                  </div>

                  {permissions.canVerifyBalita && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => setMeasurementModal({ open: true, mode: 'existing' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                      >
                        <Ruler className="w-4 h-4" />
                        Catat Pengukuran
                      </button>
                      {selectedChild.statusVerifikasi !== 'Terverifikasi' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleVerify(selectedChild.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-success text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Verifikasi Pengukuran
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 3 Kartu WHO LMS Terpisah */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary">
                      Hasil Pengukuran Terakhir ({selectedChild.pengukuranTerakhir.tanggal})
                    </h3>
                    <span className="text-[11px] text-text-muted">
                      BB: <strong>{selectedChild.pengukuranTerakhir.beratKg} kg</strong> • TB:{' '}
                      <strong>{selectedChild.pengukuranTerakhir.tinggiCm} cm</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-border bg-background p-3.5">
                      <p className="text-[11px] font-bold text-text-muted uppercase">TB/U (HAZ)</p>
                      <p
                        className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                          selectedChild.pengukuranTerakhir.haz < -2
                            ? 'text-danger'
                            : 'text-success'
                        }`}
                      >
                        {formatZScore(selectedChild.pengukuranTerakhir.haz)} SD
                      </p>
                      <p className="text-xs font-semibold text-text-primary mt-1">
                        {selectedChild.pengukuranTerakhir.hazStatus}
                      </p>
                    </div>

                    <div className="rounded-lg border border-border bg-background p-3.5">
                      <p className="text-[11px] font-bold text-text-muted uppercase">BB/U (WAZ)</p>
                      <p
                        className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                          selectedChild.pengukuranTerakhir.waz < -2
                            ? 'text-warning'
                            : 'text-success'
                        }`}
                      >
                        {formatZScore(selectedChild.pengukuranTerakhir.waz)} SD
                      </p>
                      <p className="text-xs font-semibold text-text-primary mt-1">
                        {selectedChild.pengukuranTerakhir.wazStatus}
                      </p>
                    </div>

                    <div className="rounded-lg border border-border bg-background p-3.5">
                      <p className="text-[11px] font-bold text-text-muted uppercase">BB/TB (WHZ)</p>
                      <p
                        className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                          selectedChild.pengukuranTerakhir.whz < -2
                            ? 'text-info'
                            : 'text-success'
                        }`}
                      >
                        {formatZScore(selectedChild.pengukuranTerakhir.whz)} SD
                      </p>
                      <p className="text-xs font-semibold text-text-primary mt-1">
                        {selectedChild.pengukuranTerakhir.whzStatus}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-text-muted mt-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-primary shrink-0" />
                    Sumber klasifikasi resmi: {selectedChild.whoLmsRefVersion}. Pencatat:{' '}
                    {selectedChild.pengukuranTerakhir.kaderPencatat}.
                  </p>
                </div>

                {/* Riwayat Pengukuran Historis */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary mb-2.5">
                    Riwayat Pengukuran Antropometri (6 Bulan Terakhir)
                  </h3>
                  <div className="overflow-x-auto border border-border rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                          <th className="py-2.5 px-3">Bulan</th>
                          <th className="py-2.5 px-3 text-right">Usia</th>
                          <th className="py-2.5 px-3 text-right">BB (kg)</th>
                          <th className="py-2.5 px-3 text-right">TB (cm)</th>
                          <th className="py-2.5 px-3 text-right">HAZ</th>
                          <th className="py-2.5 px-3 text-right">WAZ</th>
                          <th className="py-2.5 px-3 text-right">WHZ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border tabular-nums">
                        {selectedChild.riwayatPengukuran.map((row, idx) => (
                          <tr key={`${row.bulan}-${idx}`} className="hover:bg-background/60">
                            <td className="py-2 px-3 font-medium text-text-primary">{row.bulan}</td>
                            <td className="py-2 px-3 text-right text-text-secondary">
                              {row.usiaBulan} bln
                            </td>
                            <td className="py-2 px-3 text-right font-mono">{row.beratKg.toFixed(1)}</td>
                            <td className="py-2 px-3 text-right font-mono">{row.tinggiCm.toFixed(1)}</td>
                            <td
                              className={`py-2 px-3 text-right font-mono font-bold ${
                                row.haz < -2 ? 'text-danger' : 'text-success'
                              }`}
                            >
                              {formatZScore(row.haz)}
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-mono font-semibold ${
                                row.waz < -2 ? 'text-warning' : 'text-text-secondary'
                              }`}
                            >
                              {formatZScore(row.waz)}
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-mono font-semibold ${
                                row.whz < -2 ? 'text-info' : 'text-text-secondary'
                              }`}
                            >
                              {formatZScore(row.whz)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <BalitaMeasurementModal
        open={measurementModal.open}
        mode={measurementModal.mode}
        child={selectedChild}
        posyanduOptions={posyanduOptions}
        submitting={actionBusy}
        onClose={() => setMeasurementModal({ open: false, mode: 'existing' })}
        onSubmit={handleSaveMeasurement}
      />
    </div>
  );
}
