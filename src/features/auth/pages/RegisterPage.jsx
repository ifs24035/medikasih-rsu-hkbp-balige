import { useState } from 'react';
import { FiUserPlus } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { showSuccessDialog } from '../../../helpers/toolsHelper';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { asyncRegister } from '../states/action';

const INITIAL = {
  name: '',
  password: '',
  nik: '',
  birthDate: '',
  gender: 'Perempuan',
  phone: '',
  insurance: 'BPJS Kesehatan',
  address: '',
};

function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthLogin = useSelector((state) => state.isAuthLogin);
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const redirectTo = location.state?.from || '/portal';

  if (isAuthLogin) return <Navigate to={redirectTo} replace />;

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!/^\d{16}$/.test(form.nik)) {
      setError('NIK harus terdiri dari 16 digit angka.');
      return;
    }
    const result = dispatch(asyncRegister({ ...form, bloodType: '-' }));
    if (!result.success) {
      setError(result.message);
      return;
    }
    showSuccessDialog(result.message, 'Pendaftaran berhasil');
    navigate(redirectTo, { replace: true });
  };

  return (
    <AuthShell>
      <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Pendaftaran Akun Pasien</h2>
      <p className="mt-1 text-sm text-slate-500">Nomor rekam medis dibuat otomatis setelah pendaftaran.</p>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="reg-name" className="label-field">Nama lengkap *</label>
          <input id="reg-name" value={form.name} onChange={update('name')} required placeholder="Sesuai KTP" className="input-field" />
        </div>
        <div>
          <label htmlFor="reg-nik" className="label-field">NIK (16 digit) *</label>
          <input
            id="reg-nik"
            value={form.nik}
            onChange={(e) => setForm((p) => ({ ...p, nik: e.target.value.replace(/\D/g, '').slice(0, 16) }))}
            inputMode="numeric"
            required
            placeholder="1212xxxxxxxxxxxx"
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="reg-password" className="label-field">Kata sandi *</label>
          <PasswordInput id="reg-password" value={form.password} onChange={update('password')} minLength={4} placeholder="Minimal 4 karakter" />
        </div>
        <div>
          <label htmlFor="reg-birth" className="label-field">Tanggal lahir *</label>
          <input id="reg-birth" type="date" value={form.birthDate} onChange={update('birthDate')} required className="input-field" />
        </div>
        <div>
          <label htmlFor="reg-gender" className="label-field">Jenis kelamin</label>
          <select id="reg-gender" value={form.gender} onChange={update('gender')} className="input-field">
            <option>Perempuan</option>
            <option>Laki-laki</option>
          </select>
        </div>
        <div>
          <label htmlFor="reg-phone" className="label-field">No. HP</label>
          <input id="reg-phone" value={form.phone} onChange={update('phone')} inputMode="tel" placeholder="08xx-xxxx-xxxx" className="input-field" />
        </div>
        <div>
          <label htmlFor="reg-insurance" className="label-field">Penjamin</label>
          <select id="reg-insurance" value={form.insurance} onChange={update('insurance')} className="input-field">
            <option>BPJS Kesehatan</option>
            <option>Asuransi Swasta</option>
            <option>Umum / Mandiri</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="reg-address" className="label-field">Alamat</label>
          <input id="reg-address" value={form.address} onChange={update('address')} placeholder="Alamat domisili" className="input-field" />
        </div>
        {error && (
          <p className="rounded-xl bg-accent-50 p-3 text-xs font-semibold text-accent-600 sm:col-span-2">{error}</p>
        )}
        <button type="submit" className="btn-primary w-full py-3 sm:col-span-2">
          <FiUserPlus className="h-4 w-4" /> Daftar & Masuk
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Sudah punya akun?{' '}
        <Link to="/auth/login" state={location.state} className="font-bold text-brand-600 hover:underline">
          Masuk di sini
        </Link>
      </p>
    </AuthShell>
  );
}

export default RegisterPage;
