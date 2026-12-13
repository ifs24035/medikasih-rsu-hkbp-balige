import PropTypes from 'prop-types';
import { Suspense, useEffect, useState } from 'react';
import {
  FiBarChart2,
  FiCalendar,
  FiExternalLink,
  FiGrid,
  FiList,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiUsers,
  FiVolume2,
  FiX,
  FiActivity,
} from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import HkbpLogo from '../components/HkbpLogo';
import Logo from '../components/Logo';
import PageLoading from '../components/PageLoading';
import { asyncAdminLogout } from '../features/admin/states/action';
import { formatClock, formatLongDate } from '../helpers/dateHelper';
import { getInitials, showConfirmDialog, showToast } from '../helpers/toolsHelper';
import useNow from '../hooks/useNow';

const ADMIN_NAV = [
  { group: 'Operasional', items: [
    { to: '/admin', label: 'Dashboard', icon: FiGrid, end: true },
    { to: '/admin/antrean', label: 'Kelola Antrean', icon: FiList },
    { to: '/admin/jadwal', label: 'Jadwal & Status Dokter', icon: FiCalendar },
  ] },
  { group: 'Data', items: [
    { to: '/admin/pasien', label: 'Data Pasien', icon: FiUsers },
    { to: '/admin/poli-dokter', label: 'Poli & Dokter', icon: FiActivity },
    { to: '/admin/pengumuman', label: 'Pengumuman', icon: FiVolume2 },
  ] },
  { group: 'Evaluasi', items: [
    { to: '/admin/laporan', label: 'Laporan', icon: FiBarChart2 },
    { to: '/admin/pengaturan', label: 'Pengaturan', icon: FiSettings },
  ] },
];

const BOTTOM_NAV = [
  { to: '/admin', label: 'Dashboard', icon: FiGrid, end: true },
  { to: '/admin/antrean', label: 'Antrean', icon: FiList },
  { to: '/admin/jadwal', label: 'Jadwal', icon: FiCalendar },
  { to: '/admin/laporan', label: 'Laporan', icon: FiBarChart2 },
];

function SidebarContent({ onLogout }) {
  const adminUser = useSelector((state) => state.adminUser);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
          <HkbpLogo className="h-full w-full" />
        </span>
        <div className="min-w-0">
          <p className="text-sm leading-tight font-extrabold text-white">MediKasih Admin</p>
          <p className="text-[11px] text-white/60">RSU HKBP Balige</p>
        </div>
      </div>

      <nav className="scrollbar-none flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Navigasi admin">
        {ADMIN_NAV.map((group) => (
          <div key={group.group}>
            <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-white/40 uppercase">{group.group}</p>
            <ul className="space-y-1">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                        isActive ? 'bg-white font-bold text-brand-800 shadow-sm' : 'font-medium text-white/75 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <FiExternalLink className="h-[18px] w-[18px]" /> Lihat situs pasien
        </Link>
        <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-500 text-xs font-bold text-white">
            {getInitials(adminUser?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{adminUser?.name}</p>
            <p className="truncate text-[10px] text-white/60">{adminUser?.role}</p>
          </div>
          <button type="button" onClick={onLogout} aria-label="Keluar" className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white">
            <FiLogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

SidebarContent.propTypes = { onLogout: PropTypes.func.isRequired };

function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useNow(30000);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    const ok = await showConfirmDialog('Keluar dari panel admin?', 'Anda perlu masuk kembali untuk mengelola sistem.', 'Ya, keluar');
    if (!ok) return;
    dispatch(asyncAdminLogout());
    showToast('Anda telah keluar dari panel admin.');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-brand-900 lg:block">
        <SidebarContent onLogout={handleLogout} />
      </aside>

      {/* Drawer ponsel/tablet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <aside className="animate-fade-in absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-brand-900 shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-5 right-3 z-10 rounded-lg p-2 text-white/70 hover:bg-white/10"
            >
              <FiX className="h-5 w-5" />
            </button>
            <SidebarContent onLogout={handleLogout} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka menu admin"
                className="rounded-xl border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <FiMenu className="h-5 w-5" />
              </button>
              <Link to="/admin" className="lg:hidden" aria-label="Dasbor admin">
                <Logo className="h-7 sm:h-8" />
              </Link>
              <div className="hidden lg:block">
                <p className="text-xs font-semibold text-slate-400">Panel Admin · Bagian Pendaftaran</p>
                <p className="text-sm font-bold text-slate-800">{formatLongDate(now)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 sm:inline-flex">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> {formatClock(now)} WIB
              </span>
              <span className="rounded-lg bg-accent-50 px-2.5 py-1.5 text-[11px] font-bold text-accent-600">Mode Demo</span>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Navigasi bawah ponsel & tablet */}
      <nav aria-label="Navigasi cepat admin" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {BOTTOM_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${isActive ? 'text-brand-600' : 'text-slate-500'}`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
          <button type="button" onClick={() => setDrawerOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold text-slate-500">
            <FiMenu className="h-5 w-5" /> Menu
          </button>
        </div>
      </nav>
    </div>
  );
}

export default AdminLayout;
