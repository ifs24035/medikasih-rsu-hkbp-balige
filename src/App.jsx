import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './features/home/pages/HomePage';
import MainLayout from './layouts/MainLayout';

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

const protect = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

function App() {
  return (
    <Routes>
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
  );
}

export default App;
