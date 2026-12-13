import { useState } from 'react';
import { FiArrowLeft, FiBarChart2, FiCalendar, FiInfo, FiList, FiLock, FiShield, FiUser } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import HkbpLogo from '../../../components/HkbpLogo';
import Logo from '../../../components/Logo';
import { showToast } from '../../../helpers/toolsHelper';
import useInput from '../../../hooks/useInput';
import PasswordInput from '../../auth/components/PasswordInput';
import { asyncAdminLogin, DEMO_ADMIN } from '../states/action';

function AdminLoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const adminUser = useSelector((state) => state.adminUser);
  const [username, onUsernameChange, setUsername] = useInput('');
  const [password, onPasswordChange, setPassword] = useInput('');
  const [error, setError] = useState('');
  const redirectTo = location.state?.from || '/admin';

  if (adminUser) return <Navigate to={redirectTo} replace />;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = dispatch(asyncAdminLogin({ username, password }));
    if (!result.success) {
      setError(result.message);
      return;
    }
    showToast(result.message);
    navigate(redirectTo, { replace: true });
  };

  const fillDemo = () => {
    setUsername(DEMO_ADMIN.username);
    setPassword(DEMO_ADMIN.password);
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-6">
      <div className="animate-fade-in grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-brand-900 p-10 text-white lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5">
                <HkbpLogo className="h-full w-full" />
              </span>
              <div>
                <p className="text-sm font-extrabold">MediKasih Admin</p>
                <p className="text-xs text-white/60">RSU HKBP Balige</p>
              </div>
            </div>
            <h1 className="mt-10 text-3xl leading-tight font-extrabold">Kelola jadwal dan antrean poliklinik dari satu panel.</h1>
            <ul className="mt-8 space-y-4 text-sm text-white/85">
              {[
                { icon: FiList, text: 'Panggil nomor antrean, tandai selesai atau tidak hadir' },
                { icon: FiCalendar, text: 'Atur status dokter: terlambat, berhalangan, atau tutup pendaftaran' },
                { icon: FiBarChart2, text: 'Pantau dasbor harian dan unduh laporan kunjungan' },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="pt-1.5">{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="flex items-center gap-2 text-xs text-white/50">
            <FiShield className="h-4 w-4" /> Khusus petugas pendaftaran & rekam medis
          </p>
        </div>

        <div className="p-6 sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <Logo className="h-8" />
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600">
              <FiArrowLeft className="h-3.5 w-3.5" /> Situs pasien
            </Link>
          </div>
          <span className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold text-brand-600">
            <FiShield className="h-3.5 w-3.5" /> Panel Admin
          </span>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900">Masuk sebagai Admin</h2>
          <p className="mt-1 text-sm text-slate-500">Gunakan akun petugas untuk mengelola sistem MediKasih.</p>

          {location.state?.from && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-700">
              <FiInfo className="mt-0.5 h-4 w-4 shrink-0" /> Silakan masuk sebagai admin untuk membuka halaman tersebut.
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-username" className="label-field">Nama pengguna</label>
              <div className="relative">
                <FiUser className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-username"
                  value={username}
                  onChange={onUsernameChange}
                  required
                  autoComplete="username"
                  placeholder="Contoh: admin"
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label htmlFor="admin-password" className="label-field">Kata sandi</label>
              <PasswordInput id="admin-password" value={password} onChange={onPasswordChange} placeholder="Masukkan kata sandi admin" />
            </div>
            {error && <p className="rounded-xl bg-accent-50 p-3 text-xs font-semibold text-accent-600">{error}</p>}
            <button type="submit" className="btn-brand w-full py-3">
              <FiLock className="h-4 w-4" /> Masuk ke Panel Admin
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
            <p className="font-semibold text-slate-700">Akun admin demo</p>
            <p className="mt-1">
              Nama pengguna <code className="rounded bg-slate-100 px-1">{DEMO_ADMIN.username}</code> · kata sandi{' '}
              <code className="rounded bg-slate-100 px-1">{DEMO_ADMIN.password}</code>
            </p>
            <button type="button" onClick={fillDemo} className="mt-2 font-bold text-brand-600 hover:underline">
              Isi otomatis akun demo
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Anda pasien?{' '}
            <Link to="/auth/login" className="font-bold text-brand-600 hover:underline">
              Masuk ke Portal Pasien
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;
