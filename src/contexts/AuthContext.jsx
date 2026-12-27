import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { getPermissionsForRole } from '../constants/roles';
import { ENV } from '../lib/env';
import { registerUnauthorizedHandler } from '../services/apiClient';
import { authService } from '../services/authService';
import { konflikService } from '../services/konflikService';
import { mockApiAdapter } from '../services/mockApiAdapter';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authenticated | unauthenticated | session_expired
  const [pendingConflictsCount, setPendingConflictsCount] = useState(2);
  const [globalRadiusMeters, setGlobalRadiusMeters] = useState(
    ENV.IS_DEMO_MODE ? mockApiAdapter.getCurrentRadiusSync() : 2000
  );

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setStatus('session_expired');
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleSessionExpired);
    return () => registerUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  const refreshPendingConflicts = useCallback(async (roleName) => {
    const perms = getPermissionsForRole(roleName);
    if (!perms.canViewKonflik) {
      setPendingConflictsCount(0);
      return;
    }
    try {
      const res = await konflikService.getConflicts();
      setPendingConflictsCount(res?.pendingCount ?? 0);
    } catch {
      // Abaikan jika peran tidak memiliki akses konflik
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      try {
        const res = await authService.getCurrentUser();
        if (!active) return;
        if (res?.user) {
          setUser(res.user);
          setStatus('authenticated');
          refreshPendingConflicts(res.user.role);
        } else {
          setUser(null);
          setStatus('unauthenticated');
        }
      } catch {
        if (!active) return;
        setUser(null);
        setStatus('unauthenticated');
      }
    }
    bootstrapSession();
    return () => {
      active = false;
    };
  }, [refreshPendingConflicts]);

  const login = useCallback(
    async (credentials) => {
      const res = await authService.login(credentials);
      if (res?.user) {
        setUser(res.user);
        setStatus('authenticated');
        refreshPendingConflicts(res.user.role);
      }
      return res;
    },
    [refreshPendingConflicts]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Tetap kosongkan state sesi lokal meskipun request jaringan gagal
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const switchPreviewRole = useCallback(
    async (roleName) => {
      if (!ENV.IS_DEMO_MODE) return;
      try {
        const res = await authService.switchPreviewRole(roleName);
        if (res?.user) {
          setUser(res.user);
          setStatus('authenticated');
          refreshPendingConflicts(res.user.role);
        }
      } catch {
        // Tidak mengubah state jika gagal
      }
    },
    [refreshPendingConflicts]
  );

  const permissions = useMemo(
    () => getPermissionsForRole(user?.role),
    [user?.role]
  );

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated' && Boolean(user),
      isSessionExpired: status === 'session_expired',
      permissions,
      pendingConflictsCount,
      setPendingConflictsCount,
      refreshPendingConflicts,
      globalRadiusMeters,
      setGlobalRadiusMeters,
      login,
      logout,
      switchPreviewRole,
      triggerSessionExpired: handleSessionExpired,
    }),
    [
      user,
      status,
      permissions,
      pendingConflictsCount,
      refreshPendingConflicts,
      globalRadiusMeters,
      login,
      logout,
      switchPreviewRole,
      handleSessionExpired,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
