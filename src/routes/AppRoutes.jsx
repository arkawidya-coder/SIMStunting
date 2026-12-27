import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLES } from '../constants/roles';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { AuditAktivitasPage } from '../pages/AuditAktivitasPage';
import { BalitaPage } from '../pages/BalitaPage';
import { DashboardPage } from '../pages/DashboardPage';
import { KandidatDapurMbgPage } from '../pages/KandidatDapurMbgPage';
import { LoginPage } from '../pages/LoginPage';
import { ManajemenPenggunaPage } from '../pages/ManajemenPenggunaPage';
import { MasterWilayahPage } from '../pages/MasterWilayahPage';
import { MonitoringGiziPage } from '../pages/MonitoringGiziPage';
import { PengaturanRadiusPage } from '../pages/PengaturanRadiusPage';
import { PetaStuntingPage } from '../pages/PetaStuntingPage';
import { RekapitulasiWilayahPage } from '../pages/RekapitulasiWilayahPage';
import { ReviewKonflikPage } from '../pages/ReviewKonflikPage';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import { ZonaPrioritasPage } from '../pages/ZonaPrioritasPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

const CLINICAL_AND_GIS_ROLES = [
  ROLES.DINAS_KESEHATAN_KABUPATEN,
  ROLES.KEPALA_PUSKESMAS,
  ROLES.BIDAN_KOORDINATOR,
];

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dasbor" replace />} />
          <Route path="/dasbor" element={<DashboardPage />} />

          <Route
            path="/monitoring-gizi"
            element={
              <RoleRoute
                allowedRoles={CLINICAL_AND_GIS_ROLES}
                forbiddenDescription="Administrator Sistem tidak mengakses pemantauan status gizi klinis secara otomatis."
              >
                <MonitoringGiziPage />
              </RoleRoute>
            }
          />

          <Route
            path="/balita"
            element={
              <RoleRoute
                allowedRoles={CLINICAL_AND_GIS_ROLES}
                forbiddenTitle="Akses Data Klinis Balita Ditolak (HTTP 403)"
                forbiddenDescription="Sesuai kebijakan privasi data kesehatan, Administrator Sistem tidak memiliki akses otomatis terhadap data individu balita."
              >
                <BalitaPage />
              </RoleRoute>
            }
          />

          <Route
            path="/review-konflik"
            element={
              <RoleRoute allowedRoles={CLINICAL_AND_GIS_ROLES}>
                <ReviewKonflikPage />
              </RoleRoute>
            }
          />

          <Route
            path="/peta-stunting"
            element={
              <RoleRoute allowedRoles={CLINICAL_AND_GIS_ROLES}>
                <PetaStuntingPage />
              </RoleRoute>
            }
          />

          <Route
            path="/zona-prioritas"
            element={
              <RoleRoute allowedRoles={CLINICAL_AND_GIS_ROLES}>
                <ZonaPrioritasPage />
              </RoleRoute>
            }
          />

          <Route
            path="/kandidat-dapur-mbg"
            element={
              <RoleRoute
                allowedRoles={[ROLES.DINAS_KESEHATAN_KABUPATEN]}
                forbiddenTitle="Akses Kandidat Dapur MBG Terbatas (HTTP 403)"
                forbiddenDescription="Halaman pemeringkatan Kandidat Dapur MBG hanya tersedia untuk peran Dinas Kesehatan Kabupaten."
              >
                <KandidatDapurMbgPage />
              </RoleRoute>
            }
          />

          <Route
            path="/rekapitulasi-wilayah"
            element={
              <RoleRoute allowedRoles={CLINICAL_AND_GIS_ROLES}>
                <RekapitulasiWilayahPage />
              </RoleRoute>
            }
          />

          <Route
            path="/administrasi/pengguna"
            element={
              <RoleRoute
                allowedRoles={[ROLES.ADMINISTRATOR_SISTEM]}
                forbiddenTitle="Akses Manajemen Pengguna Ditolak (HTTP 403)"
                forbiddenDescription="Pengelolaan akun, peran baku, dan pencabutan token sesi hanya dapat dilakukan oleh Administrator Sistem."
              >
                <ManajemenPenggunaPage />
              </RoleRoute>
            }
          />

          <Route
            path="/administrasi/wilayah"
            element={
              <RoleRoute allowedRoles={[ROLES.ADMINISTRATOR_SISTEM]}>
                <MasterWilayahPage />
              </RoleRoute>
            }
          />

          <Route
            path="/administrasi/radius"
            element={
              <RoleRoute allowedRoles={[ROLES.ADMINISTRATOR_SISTEM]}>
                <PengaturanRadiusPage />
              </RoleRoute>
            }
          />

          <Route
            path="/administrasi/audit"
            element={
              <RoleRoute allowedRoles={[ROLES.ADMINISTRATOR_SISTEM]}>
                <AuditAktivitasPage />
              </RoleRoute>
            }
          />

          <Route path="/403" element={<UnauthorizedPage />} />
          <Route path="*" element={<Navigate to="/dasbor" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
