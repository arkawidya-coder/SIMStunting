import {
  Activity,
  Baby,
  Building2,
  ClipboardList,
  Compass,
  FileBarChart2,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ADMIN_NAV_ITEMS, PAGE_METADATA, PRIMARY_NAV_ITEMS } from '../constants/navigation';
import { WEB_DASHBOARD_ROLES } from '../constants/roles';
import { useAuth } from '../hooks/useAuth';
import { ENV } from '../lib/env';

const ICON_MAP = {
  dashboard: LayoutDashboard,
  monitoring: Activity,
  balita: Baby,
  konflik: GitCompareArrows,
  peta: MapIcon,
  zona: Compass,
  mbg: UtensilsCrossed,
  rekap: FileBarChart2,
  pengguna: Users,
  wilayah: Building2,
  radius: SlidersHorizontal,
  audit: ClipboardList,
};

export function DashboardLayout() {
  const { user, pendingConflictsCount, logout, switchPreviewRole, triggerSessionExpired } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const meta = PAGE_METADATA[location.pathname] || {
    title: 'Sistem Pemantauan Stunting',
    subtitle: 'WebGIS Terintegrasi WHO LMS & PostGIS',
  };

  const visiblePrimary = PRIMARY_NAV_ITEMS.filter(
    (item) => user && item.allowedRoles.includes(user.role)
  );
  const visibleAdmin = ADMIN_NAV_ITEMS.filter(
    (item) => user && item.allowedRoles.includes(user.role)
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNavLink = (item) => {
    const Icon = ICON_MAP[item.icon] || LayoutDashboard;
    const isConflictMenu = item.path === '/review-konflik';
    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={() => setMobileMenuOpen(false)}
        className={({ isActive }) =>
          `flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            isActive
              ? 'bg-primary-subtle text-on-primary-subtle font-semibold'
              : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
          }`
        }
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {isConflictMenu && pendingConflictsCount > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-warning-subtle text-on-warning-subtle border border-warning/20 text-[11px] font-bold tabular-nums">
            {pendingConflictsCount}
          </span>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface border-r border-border">
      {/* Identitas Aplikasi */}
      <div className="h-[72px] px-4 flex items-center justify-between border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-text-primary leading-tight truncate">
              SI-GIZI WebGIS
            </p>
            <p className="text-[11px] text-text-muted truncate">Pemantauan Stunting</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-lg text-text-secondary hover:bg-surface-muted"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Menu Navigasi */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5" aria-label="Navigasi Utama">
        <div>
          <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Pemantauan & WebGIS
          </p>
          <div className="space-y-1">{visiblePrimary.map(renderNavLink)}</div>
        </div>

        {visibleAdmin.length > 0 && (
          <div>
            <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Administrasi Sistem
            </p>
            <div className="space-y-1">{visibleAdmin.map(renderNavLink)}</div>
          </div>
        )}
      </nav>

      {/* Ringkasan Akun Aktif */}
      <div className="p-3 border-t border-border bg-background/70 shrink-0 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-subtle text-on-primary-subtle flex items-center justify-center shrink-0 font-bold text-xs">
            {user?.nama
              ?.split(' ')
              .slice(0, 2)
              .map((s) => s[0])
              .join('')
              .toUpperCase() || 'PG'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-text-primary truncate">{user?.nama}</p>
            <p className="text-[11px] text-primary font-medium truncate">{user?.role}</p>
            <p className="text-[11px] text-text-muted truncate">{user?.wilayah}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLogout}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-danger-subtle hover:text-on-danger-subtle hover:border-danger/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
          {ENV.IS_DEMO_MODE && (
            <button
              type="button"
              onClick={triggerSessionExpired}
              title="Simulasikan sesi habis (HTTP 401)"
              className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[11px] font-semibold text-text-muted hover:bg-warning-subtle hover:text-on-warning-subtle transition-colors cursor-pointer"
            >
              401
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-text-primary flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-[252px] shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-text-primary/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[264px] max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Area Utama */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[252px]">
        {/* Sticky Header 72px */}
        <header className="sticky top-0 z-20 min-h-[72px] bg-surface border-b border-border px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg border border-border text-text-primary hover:bg-surface-muted"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-bold text-text-primary leading-tight truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-text-secondary truncate">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {ENV.IS_DEMO_MODE && (
              <div className="flex items-center gap-2 bg-surface-muted border border-border rounded-lg px-2.5 py-1.5">
                <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                <label htmlFor="role-preview-select" className="text-[11px] font-semibold text-text-secondary whitespace-nowrap">
                  Simulasi Peran:
                </label>
                <select
                  id="role-preview-select"
                  value={user?.role || ''}
                  onChange={(e) => switchPreviewRole(e.target.value)}
                  className="bg-surface border border-border rounded px-2 py-0.5 text-xs font-semibold text-text-primary focus:outline-none focus:border-border-focus"
                >
                  {WEB_DASHBOARD_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-info-subtle border border-info/20 text-on-info-subtle text-xs font-medium">
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>{ENV.IS_DEMO_MODE ? 'Mode Simulasi API Lokal' : 'Terhubung API Laravel'}</span>
            </div>
          </div>
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
