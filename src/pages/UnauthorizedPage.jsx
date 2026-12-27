import { UnauthorizedState } from '../components/StateFeedback';
import { useAuth } from '../hooks/useAuth';

export function UnauthorizedPage() {
  const { user } = useAuth();
  return (
    <UnauthorizedState
      roleName={user?.role}
      title="Akses Halaman Ditolak (HTTP 403)"
      description="Anda tidak memiliki kewenangan peran untuk membuka halaman tujuan."
    />
  );
}
