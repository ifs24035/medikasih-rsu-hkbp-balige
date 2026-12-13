import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiBell,
  FiCalendar,
  FiChevronDown,
  FiClipboard,
  FiGrid,
  FiHelpCircle,
  FiHome,
  FiLogOut,
  FiMenu,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import HkbpLogo from '../components/HkbpLogo';
import { HOSPITAL } from '../data/hospitalData';
import PageLoading from '../components/PageLoading';
import { asyncLogout } from '../features/auth/states/action';
import { buildNotifications } from '../features/notifications/buildNotifications';
import { firstName, showToast } from '../helpers/toolsHelper';
import useMyTickets from '../hooks/useMyTickets';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/jadwal', label: 'Jadwal Dokter' },
  { to: '/poliklinik', label: 'Poliklinik' },
  { to: '/antrean', label: 'Antrean Online' },
  { to: '/status', label: 'Status Klinik' },
  { to: '/kontak', label: 'Kontak' },
];

const BOTTOM_NAV = [
  { to: '/', label: 'Beranda', icon: FiHome, end: true },
  { to: '/jadwal', label: 'Jadwal', icon: FiCalendar },
  { to: '/janji-temu', label: 'Janji', icon: FiClipboard, primary: true },
  { to: '/poliklinik', label: 'Poli', icon: FiGrid },
  { to: '/portal', label: 'Akun', icon: FiUser },
];

function MainLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthLogin = useSelector((state) => state.isAuthLogin);
  const authUser = useSelector((state) => state.authUser);
  const readIds = useSelector((state) => state.readNotifications);
  const myTickets = useMyTickets();
  const adminConfig = useSelector((state) => state.adminConfig);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const unreadCount = useMemo(() => {
    if (!isAuthLogin) return 0;
    return buildNotifications(myTickets, adminConfig).filter((n) => !readIds.includes(n.id)).length;
  }, [isAuthLogin, myTickets, readIds, adminConfig]);

  // Tutup menu setiap berpindah halaman (pola "adjust state on prop change")
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMobileOpen(false);
    setAccountOpen(false);
  }

  // Gulir ke atas setiap berpindah halaman
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const handleClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    dispatch(asyncLogout());
    showToast('Anda telah keluar dari akun pasien.');
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `relative py-7 text-sm transition ${
      isActive
        ? 'font-bold text-slate-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-accent-500'
        : 'font-medium text-slate-500 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
          <Link to="/" aria-label="MediKasih RSU HKBP Balige - Beranda" className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <Logo className="h-8 sm:h-9 lg:h-10" />
            <span className="flex items-center gap-2 border-l border-slate-200 pl-2.5 sm:pl-3">
              <HkbpLogo className="h-8 w-8 sm:h-9 sm:w-9" />
              <span className="hidden text-[11px] leading-tight font-semibold text-slate-500 sm:block">
                RSU HKBP
                <br />
                Balige
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthLogin && (
              <Link
                to="/notifikasi"
                aria-label="Notifikasi"
                className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <FiBell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthLogin && authUser ? (
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm font-bold text-brand-600 transition hover:bg-brand-100"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {firstName(authUser.name)} · Portal
                  <FiChevronDown className={`h-4 w-4 transition ${accountOpen ? 'rotate-180' : ''}`} />
                </button>
                {accountOpen && (
                  <div className="animate-fade-in absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white py-2 shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-extrabold text-slate-900">{authUser.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">No. RM: {authUser.rm}</p>
                      <p className="truncate text-xs text-slate-400">{authUser.insurance}</p>
                    </div>
                    <div className="space-y-0.5 p-1.5 text-sm font-semibold">
                      <Link to="/portal" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">
                        <FiUser className="h-4 w-4" /> Portal Pasien
                      </Link>
                      <Link to="/antrean" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">
                        <FiClipboard className="h-4 w-4" /> Tiket Antrean Saya
                      </Link>
                      <Link to="/janji-temu" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">
                        <FiCalendar className="h-4 w-4" /> Buat Janji Temu
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-accent-500 hover:bg-accent-50"
                      >
                        <FiLogOut className="h-4 w-4" /> Keluar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/auth/login" className="btn-brand hidden px-4 sm:inline-flex">
                <FiUser className="h-4 w-4" /> Masuk
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Buka menu"
              aria-expanded={mobileOpen}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="animate-fade-in border-t border-slate-200 bg-white px-4 pt-3 pb-5 shadow-lg lg:hidden">
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm ${isActive ? 'bg-brand-50 font-bold text-brand-600' : 'font-medium text-slate-700 hover:bg-slate-100'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink to="/bantuan" className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Pusat Bantuan
              </NavLink>
            </div>
            <div className="mt-3 border-t border-slate-100 pt-3">
              {isAuthLogin && authUser ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 text-xs text-slate-500">
                    Masuk sebagai <strong className="text-slate-900">{authUser.name}</strong>
                    <br />
                    No. RM {authUser.rm}
                  </div>
                  <button type="button" onClick={handleLogout} className="btn-secondary shrink-0 px-4 text-accent-500">
                    <FiLogOut className="h-4 w-4" /> Keluar
                  </button>
                </div>
              ) : (
                <Link to="/auth/login" className="btn-brand w-full">
                  <FiUser className="h-4 w-4" /> Masuk / Daftar Pasien
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="container-page flex-1 py-6 sm:py-8 lg:py-10">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>

      <div className="container-page mb-24 lg:mb-8">
        <div className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <FiHelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">Butuh bantuan untuk kunjungan Anda?</h3>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Tim kami siap membantu pendaftaran dan informasi layanan.
              </p>
            </div>
          </div>
          <Link to="/bantuan" className="self-start text-sm font-semibold text-slate-800 hover:text-brand-500 sm:self-center">
            Pusat bantuan →
          </Link>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-slate-500 sm:text-left">
          <strong className="text-slate-700">{HOSPITAL.fullName}</strong> · {HOSPITAL.address} {HOSPITAL.postalCode} · Telp.{' '}
          {HOSPITAL.phones.join(' / ')} · {HOSPITAL.email}
        </p>
        <footer className="mt-3 flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p className="flex items-center gap-2">
            <HkbpLogo className="h-5 w-5" />
            © {new Date().getFullYear()} MediKasih · Rumah Sakit Umum HKBP Balige. Melayani dengan kasih.
          </p>
          <p>
            Jadwal poli bersumber dari data RSU HKBP Balige ·{' '}
            <Link to="/admin/login" className="font-semibold text-slate-500 hover:text-brand-600">Masuk petugas/admin</Link>
          </p>
        </footer>
      </div>

      {/* Navigasi bawah khusus layar ponsel & tablet */}
      <nav
        aria-label="Navigasi cepat"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {BOTTOM_NAV.map(({ to, label, icon: Icon, end, primary }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2 text-[10px] font-semibold ${isActive ? 'text-brand-600' : 'text-slate-500'}`
              }
            >
              {primary ? (
                <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-500 text-white shadow-lg shadow-accent-500/30">
                  <Icon className="h-5 w-5" />
                </span>
              ) : (
                <Icon className="h-5 w-5" />
              )}
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default MainLayout;
