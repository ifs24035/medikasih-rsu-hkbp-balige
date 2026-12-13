import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './features/home/pages/HomePage';
import MainLayout from './layouts/MainLayout';
import PageLoading from './components/PageLoading';
import AdminRoute from './features/admin/components/AdminRoute';

// Halaman selain beranda dimuat saat dibutuhkan (code splitting)
const SchedulePage = lazy(() => import('./features/schedule/pages/SchedulePage'));
const ClinicsPage = lazy(() => import('./features/clinics/pages/ClinicsPage'));
const ClinicDetailPage = lazy(() => import('./features/clinics/pages/ClinicDetailPage'));
const StatusPage = lazy(() => import('./features/clinics/pages/StatusPage'));
const BookingPage = lazy(() => import('./features/booking/pages/BookingPage'));
const QueuePage = lazy(() => import('./features/queue/pages/QueuePage'));
const PortalPage = lazy(() => import('./features/portal/pages/PortalPage'));
const NotificationsPage = lazy(() => import('./features/notifications/NotificationsPage'));
const ContactPage = lazy(() => import('./features/info/pages/ContactPage'));
const HelpPage = lazy(() => import('./features/info/pages/HelpPage'));
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('./features/auth/pages/RegisterPage'));

// Panel admin (dimuat terpisah agar tidak membebani pasien)
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminLoginPage = lazy(() => import('./features/admin/pages/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./features/admin/pages/AdminDashboardPage'));
const AdminQueuePage = lazy(() => import('./features/admin/pages/AdminQueuePage'));
const AdminSchedulePage = lazy(() => import('./features/admin/pages/AdminSchedulePage'));
const AdminPatientsPage = lazy(() => import('./features/admin/pages/AdminPatientsPage'));
const AdminPoliDoctorPage = lazy(() => import('./features/admin/pages/AdminPoliDoctorPage'));
const AdminAnnouncementsPage = lazy(() => import('./features/admin/pages/AdminAnnouncementsPage'));
const AdminReportsPage = lazy(() => import('./features/admin/pages/AdminReportsPage'));
const AdminSettingsPage = lazy(() => import('./features/admin/pages/AdminSettingsPage'));

const protect = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

function App() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="admin/login" element={<AdminLoginPage />} />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="antrean" element={<AdminQueuePage />} />
          <Route path="jadwal" element={<AdminSchedulePage />} />
          <Route path="pasien" element={<AdminPatientsPage />} />
          <Route path="poli-dokter" element={<AdminPoliDoctorPage />} />
          <Route path="pengumuman" element={<AdminAnnouncementsPage />} />
          <Route path="laporan" element={<AdminReportsPage />} />
          <Route path="pengaturan" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="jadwal" element={<SchedulePage />} />
          <Route path="poliklinik" element={<ClinicsPage />} />
          <Route path="poliklinik/:id" element={<ClinicDetailPage />} />
          <Route path="status" element={<StatusPage />} />
          <Route path="kontak" element={<ContactPage />} />
          <Route path="bantuan" element={<HelpPage />} />
          <Route path="auth/login" element={<LoginPage />} />
          <Route path="auth/register" element={<RegisterPage />} />
          <Route path="janji-temu" element={protect(<BookingPage />)} />
          <Route path="antrean" element={protect(<QueuePage />)} />
          <Route path="portal" element={protect(<PortalPage />)} />
          <Route path="notifikasi" element={protect(<NotificationsPage />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
