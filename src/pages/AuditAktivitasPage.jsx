import { ClipboardList, RefreshCw } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnauthorizedState,
} from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';

export function AuditAktivitasPage() {
  const { user } = useAuth();
  const { data, loading, error, isForbidden, reload } = useAsyncData(
    () => userService.getAuditLogs(),
    [user?.role]
  );

  if (loading) return <LoadingState message="Memuat catatan audit aktivitas (audit_logs)..." />;
  if (isForbidden) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        description="Halaman Audit Aktivitas hanya dapat diakses oleh Administrator Sistem."
      />
    );
  }
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const logs = data.items || [];

  return (
    <div className="bg-surface border border-border rounded-lg card-elevation overflow-hidden">
      <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" />
            Catatan Audit Aktivitas Sistem (audit_logs)
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Jejak audit administratif, verifikasi klinis, resolusi konflik, dan penolakan akses 403
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-muted cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Segarkan
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="Belum Ada Catatan Audit"
            description="Aktivitas operasional dan perubahan sistem akan tercatat otomatis pada tabel audit_logs."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-background border-b border-border text-[11px] font-bold uppercase text-text-muted">
                <th className="py-3 px-4">Waktu (WIB)</th>
                <th className="py-3 px-3">Aktor & Peran</th>
                <th className="py-3 px-3">Entitas</th>
                <th className="py-3 px-3">Deskripsi Aktivitas</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-background/70">
                  <td className="py-3 px-4 text-text-muted tabular-nums whitespace-nowrap">
                    {log.waktu}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-text-primary">{log.aktor}</p>
                    <p className="text-[11px] text-text-muted">{log.peran}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-primary">{log.entitas}</td>
                  <td className="py-3 px-3 text-text-secondary">{log.aksi}</td>
                  <td className="py-3 px-4 text-right">
                    <StatusBadge variant={log.status.includes('403') ? 'danger' : 'success'}>
                      {log.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
