/**
 * Lima peran baku sesuai PRD dan SRS.
 * Tidak menggunakan nama peran inventaris (admin, staff, viewer).
 */
export const ROLES = {
  KADER_POSYANDU: 'Kader Posyandu',
  BIDAN_KOORDINATOR: 'Bidan/Koordinator',
  KEPALA_PUSKESMAS: 'Kepala Puskesmas',
  DINAS_KESEHATAN_KABUPATEN: 'Dinas Kesehatan Kabupaten',
  ADMINISTRATOR_SISTEM: 'Administrator Sistem',
};

export const ALL_ROLE_LIST = [
  ROLES.KADER_POSYANDU,
  ROLES.BIDAN_KOORDINATOR,
  ROLES.KEPALA_PUSKESMAS,
  ROLES.DINAS_KESEHATAN_KABUPATEN,
  ROLES.ADMINISTRATOR_SISTEM,
];

export const WEB_DASHBOARD_ROLES = [
  ROLES.DINAS_KESEHATAN_KABUPATEN,
  ROLES.KEPALA_PUSKESMAS,
  ROLES.BIDAN_KOORDINATOR,
  ROLES.ADMINISTRATOR_SISTEM,
];

/**
 * Matriks hak akses antarmuka (UX Guard).
 * Penegakan keamanan sebenarnya wajib dilakukan oleh middleware Laravel dan policy backend.
 */
export const ROLE_PERMISSIONS = {
  [ROLES.DINAS_KESEHATAN_KABUPATEN]: {
    canViewDashboard: true,
    canViewMonitoring: true,
    canViewBalita: true,
    canVerifyBalita: false,
    canViewKonflik: true,
    canResolveKonflik: false,
    canViewPeta: true,
    canViewZona: true,
    canManageZona: true,
    canViewMbg: true,
    canViewRekap: true,
    canManageUsers: false,
  },
  [ROLES.KEPALA_PUSKESMAS]: {
    canViewDashboard: true,
    canViewMonitoring: true,
    canViewBalita: true,
    canVerifyBalita: false,
    canViewKonflik: true,
    canResolveKonflik: false,
    canViewPeta: true,
    canViewZona: true,
    canManageZona: false,
    canViewMbg: false,
    canViewRekap: true,
    canManageUsers: false,
  },
  [ROLES.BIDAN_KOORDINATOR]: {
    canViewDashboard: true,
    canViewMonitoring: true,
    canViewBalita: true,
    canVerifyBalita: true,
    canViewKonflik: true,
    canResolveKonflik: true,
    canViewPeta: true,
    canViewZona: true,
    canManageZona: false,
    canViewMbg: false,
    canViewRekap: true,
    canManageUsers: false,
  },
  [ROLES.ADMINISTRATOR_SISTEM]: {
    // Sesuai kebijakan privasi data kesehatan: Administrator Sistem tidak otomatis mengakses data klinis balita
    canViewDashboard: true,
    canViewMonitoring: false,
    canViewBalita: false,
    canVerifyBalita: false,
    canViewKonflik: false,
    canResolveKonflik: false,
    canViewPeta: false,
    canViewZona: false,
    canManageZona: false,
    canViewMbg: false,
    canViewRekap: false,
    canManageUsers: true,
  },
  [ROLES.KADER_POSYANDU]: {
    // Kader Posyandu menggunakan aplikasi mobile Flutter Offline-First
    canViewDashboard: false,
    canViewMonitoring: false,
    canViewBalita: false,
    canVerifyBalita: false,
    canViewKonflik: false,
    canResolveKonflik: false,
    canViewPeta: false,
    canViewZona: false,
    canManageZona: false,
    canViewMbg: false,
    canViewRekap: false,
    canManageUsers: false,
  },
};

export function getPermissionsForRole(roleName) {
  return (
    ROLE_PERMISSIONS[roleName] || {
      canViewDashboard: false,
      canViewMonitoring: false,
      canViewBalita: false,
      canVerifyBalita: false,
      canViewKonflik: false,
      canResolveKonflik: false,
      canViewPeta: false,
      canViewZona: false,
      canManageZona: false,
      canViewMbg: false,
      canViewRekap: false,
      canManageUsers: false,
    }
  );
}
