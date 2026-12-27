import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { getPermissionsForRole } from '../constants/roles';
import { ENV } from '../lib/env';
import { supabase } from '../lib/supabaseClient';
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
    let resolvedByAuthEvent = false;
    const hasOAuthCallback =
      typeof window !== 'undefined' &&
      (window.location.search.includes('code=') ||
        window.location.hash.includes('access_token='));

    async function bootstrapSession() {
      try {
        const res = await authService.getCurrentUser();
        if (!active || resolvedByAuthEvent) return;
        if (res?.user) {
          setUser(res.user);
          setStatus('authenticated');
          refreshPendingConflicts(res.user.role);
        } else if (!hasOAuthCallback) {
          setUser(null);
          setStatus('unauthenticated');
        }
      } catch {
        if (!active || resolvedByAuthEvent) return;
        if (!hasOAuthCallback) {
          setUser(null);
          setStatus('unauthenticated');
        }
      }
    }
    bootstrapSession();

    let authSubscription = null;
    let oauthFallbackTimer = null;
    if (ENV.IS_SUPABASE_MODE && supabase) {
      if (hasOAuthCallback) {
        oauthFallbackTimer = setTimeout(() => {
          if (!active || resolvedByAuthEvent) return;
          setUser(null);
          setStatus('unauthenticated');
        }, 5000);
      }
      const { data } = supabase.auth.onAuthStateChange(async (event) => {
        if (!active) return;
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
          try {
            const res = await authService.getCurrentUser();
            if (!active) return;
            if (res?.user) {
              resolvedByAuthEvent = true;
              if (oauthFallbackTimer) clearTimeout(oauthFallbackTimer);
              setUser(res.user);
              setStatus('authenticated');
              refreshPendingConflicts(res.user.role);
            } else if (event === 'INITIAL_SESSION' && !hasOAuthCallback) {
              setUser(null);
              setStatus('unauthenticated');
            }
          } catch {
            // Abaikan error sementara saat sesi sedang disinkronkan
          }
        } else if (event === 'SIGNED_OUT') {
          resolvedByAuthEvent = true;
          if (oauthFallbackTimer) clearTimeout(oauthFallbackTimer);
          setUser(null);
          setStatus('unauthenticated');
        }
      });
      authSubscription = data?.subscription || null;
    }

    return () => {
      active = false;
      if (oauthFallbackTimer) clearTimeout(oauthFallbackTimer);
      authSubscription?.unsubscribe();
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

  const loginWithGoogle = useCallback(async () => {
    await authService.loginWithGoogle();
  }, []);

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
      loginWithGoogle,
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
      loginWithGoogle,
      logout,
      switchPreviewRole,
      handleSessionExpired,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
