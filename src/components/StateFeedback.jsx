import { AlertTriangle, Inbox, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function LoadingState({ message = 'Memuat data dari server...' }) {
  return (
    <div className="bg-surface border border-border rounded-lg p-10 card-elevation flex flex-col items-center justify-center text-center min-h-[240px]">
      <Loader2 className="w-7 h-7 text-primary animate-spin mb-3" />
      <p className="text-sm font-medium text-text-primary">{message}</p>
      <p className="text-xs text-text-muted mt-1">
        Mohon tunggu sebentar, permintaan sedang diproses.
      </p>
    </div>
  );
}

export function ErrorState({
  title = 'Gagal Memuat Data',
  message = 'Terjadi gangguan saat mengambil data dari layanan backend.',
  onRetry,
}) {
  return (
    <div className="bg-surface border border-danger/30 rounded-lg p-8 card-elevation flex flex-col items-center justify-center text-center min-h-[240px]">
      <div className="w-11 h-11 rounded-lg bg-danger-subtle text-danger flex items-center justify-center mb-3">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-text-primary">{title}</h3>
      <p className="text-sm text-text-secondary max-w-md mt-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Muat Ulang Data
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = 'Data Tidak Tersedia',
  description = 'Tidak ada rekaman yang sesuai dengan filter wilayah atau periode yang dipilih.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="bg-surface border border-border rounded-lg p-10 card-elevation flex flex-col items-center justify-center text-center min-h-[220px]">
      <div className="w-11 h-11 rounded-lg bg-surface-muted text-text-muted flex items-center justify-center mb-3">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-text-primary">{title}</h3>
      <p className="text-sm text-text-secondary max-w-md mt-1">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-lg border border-border bg-surface text-sm font-semibold text-text-primary hover:bg-surface-muted transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function UnauthorizedState({
  title = 'Akses Ditolak (HTTP 403)',
  description = 'Peran Anda tidak memiliki kewenangan untuk mengakses halaman atau data kesehatan ini.',
  roleName,
  policyNote = 'Kontrol akses ini ditegakkan secara berlapis pada antarmuka dan middleware otorisasi backend Laravel.',
}) {
  const navigate = useNavigate();

  return (
    <div className="bg-surface border border-danger/25 rounded-lg p-8 md:p-10 card-elevation max-w-2xl mx-auto my-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-lg bg-danger-subtle text-danger flex items-center justify-center shrink-0">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-danger-subtle text-on-danger-subtle text-xs font-mono font-semibold mb-2">
            HTTP 403 FORBIDDEN
          </span>
          <h2 className="text-lg font-bold text-text-primary">{title}</h2>
          <p className="text-sm text-text-secondary mt-1.5 leading-relaxed">{description}</p>
          {roleName && (
            <p className="text-xs text-text-muted mt-3 bg-surface-muted border border-border rounded-md px-3 py-2">
              Peran aktif saat ini: <strong className="text-text-primary">{roleName}</strong>
            </p>
          )}
          <p className="text-xs text-text-muted mt-2">{policyNote}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dasbor')}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Kembali ke Dasbor Ringkasan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
