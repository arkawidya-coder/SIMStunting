import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/StateFeedback';
import { useAuth } from '../hooks/useAuth';

/**
 * Penjaga rute autentikasi (UX Guard).
 * Keamanan data sebenarnya tetap ditegakkan oleh Laravel Sanctum middleware di backend.
 */
export function ProtectedRoute() {
  const { status, isAuthenticated } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <LoadingState message="Memeriksa sesi autentikasi Anda..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
