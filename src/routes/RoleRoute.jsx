import { UnauthorizedState } from '../components/StateFeedback';
import { useAuth } from '../hooks/useAuth';

/**
 * Penjaga rute berbasis 5 peran baku (UX Guard).
 * Tetap mengandalkan otorisasi backend Laravel (HTTP 403) sebagai sumber kebenaran keamanan.
 */
export function RoleRoute({ allowedRoles = [], children, forbiddenTitle, forbiddenDescription }) {
  const { user } = useAuth();

  if (!user || (allowedRoles.length > 0 && !allowedRoles.includes(user.role))) {
    return (
      <UnauthorizedState
        roleName={user?.role}
        title={forbiddenTitle || 'Akses Halaman Ditolak (HTTP 403)'}
        description={
          forbiddenDescription ||
          'Peran akun Anda tidak memiliki kewenangan untuk mengakses halaman ini.'
        }
      />
    );
  }

  return children;
}
