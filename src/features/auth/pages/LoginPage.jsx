import { useState } from 'react';
import { FiInfo, FiLogIn } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { showToast } from '../../../helpers/toolsHelper';
import useInput from '../../../hooks/useInput';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { asyncLogin, DEMO_ACCOUNT } from '../states/action';

function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthLogin = useSelector((state) => state.isAuthLogin);
  const [name, onNameChange, setName] = useInput('');
  const [password, onPasswordChange, setPassword] = useInput('');
  const [error, setError] = useState('');
  const redirectTo = location.state?.from || '/portal';

  if (isAuthLogin) return <Navigate to={redirectTo} replace />;

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = dispatch(asyncLogin({ name, password }));
    if (!result.success) {
      setError(result.message);
      return;
    }
    showToast(result.message);
    navigate(redirectTo, { replace: true });
  };

  const fillDemo = () => {
    setName(DEMO_ACCOUNT.name);
    setPassword(DEMO_ACCOUNT.password);
    setError('');
  };

  return (
    <AuthShell>
      <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Masuk ke Portal Pasien</h2>
      <p className="mt-1 text-sm text-slate-500">Gunakan nama lengkap dan kata sandi akun Anda.</p>

      {location.state?.from && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-700">
          <FiInfo className="mt-0.5 h-4 w-4 shrink-0" /> Silakan masuk terlebih dahulu untuk melanjutkan.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-name" className="label-field">Nama lengkap</label>
          <input
            id="login-name"
            value={name}
            onChange={onNameChange}
            required
            autoComplete="name"
            placeholder="Contoh: Nadia Situmorang"
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="label-field">Kata sandi</label>
          <PasswordInput id="login-password" value={password} onChange={onPasswordChange} placeholder="Masukkan kata sandi" />
        </div>
        {error && <p className="rounded-xl bg-accent-50 p-3 text-xs font-semibold text-accent-600">{error}</p>}
        <button type="submit" className="btn-primary w-full py-3">
          <FiLogIn className="h-4 w-4" /> Masuk
        </button>
      </form>

      <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
        <p className="font-semibold text-slate-700">Akun demo</p>
        <p className="mt-1">
          {DEMO_ACCOUNT.name} · <code className="rounded bg-slate-100 px-1">{DEMO_ACCOUNT.password}</code>
        </p>
        <button type="button" onClick={fillDemo} className="mt-2 font-bold text-brand-600 hover:underline">
          Isi otomatis akun demo
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        Belum punya akun?{' '}
        <Link to="/auth/register" state={location.state} className="font-bold text-brand-600 hover:underline">
          Daftar pasien baru
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-400">
        Petugas rumah sakit?{' '}
        <Link to="/admin/login" className="font-semibold text-slate-500 hover:text-brand-600 hover:underline">
          Masuk ke panel admin
        </Link>
      </p>
    </AuthShell>
  );
}

export default LoginPage;
