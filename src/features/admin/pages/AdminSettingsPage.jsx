import { useState } from 'react';
import { FiAlertTriangle, FiInfo, FiRotateCcw, FiSave, FiShield } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { BOOKING_RANGE_DAYS, SCHEDULE_WEEKS_AHEAD } from '../../../data/hospitalData';
import { getInitials, showConfirmDialog, showToast } from '../../../helpers/toolsHelper';
import { AdminPageHeader } from '../components/AdminUi';
import { asyncResetDemoData, asyncSaveSettings } from '../states/action';

function AdminSettingsPage() {
  const dispatch = useDispatch();
  const adminUser = useSelector((state) => state.adminUser);
  const config = useSelector((state) => state.adminConfig);
  const [form, setForm] = useState({
    sessionQuota: config.sessionQuota,
    minutesPerPatient: config.minutesPerPatient,
    voiceCall: config.voiceCall,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = dispatch(asyncSaveSettings(form));
    showToast(result.message);
  };

  const handleReset = async () => {
    const ok = await showConfirmDialog(
      'Kembalikan data demo?',
      'Seluruh tiket, akun pasien baru, perubahan jadwal, pengumuman, dan pengaturan akan dihapus dari browser ini.',
      'Ya, kembalikan',
    );
    if (!ok) return;
    const result = dispatch(asyncResetDemoData());
    setForm({ sessionQuota: 20, minutesPerPatient: 10, voiceCall: true });
    showToast(result.message);
  };

  const sessionHours = Math.round(((form.sessionQuota * form.minutesPerPatient) / 60) * 10) / 10;

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader title="Pengaturan" description="Atur parameter layanan antrean yang berlaku untuk seluruh poliklinik." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <form onSubmit={handleSubmit} className="card space-y-5 p-5 sm:p-6 xl:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Layanan antrean</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-quota" className="label-field">Kuota default per sesi</label>
              <div className="flex items-center gap-2">
                <input id="set-quota" type="number" min={5} max={60} value={form.sessionQuota} onChange={(e) => setForm((f) => ({ ...f, sessionQuota: e.target.value }))} className="input-field" />
                <span className="shrink-0 text-xs text-slate-500">pasien</span>
              </div>
            </div>
            <div>
              <label htmlFor="set-minutes" className="label-field">Estimasi waktu per pasien</label>
              <div className="flex items-center gap-2">
                <input id="set-minutes" type="number" min={5} max={30} value={form.minutesPerPatient} onChange={(e) => setForm((f) => ({ ...f, minutesPerPatient: e.target.value }))} className="input-field" />
                <span className="shrink-0 text-xs text-slate-500">menit</span>
              </div>
            </div>
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            Dengan pengaturan ini, satu sesi penuh membutuhkan sekitar {sessionHours} jam. Estimasi waktu tunggu di tiket pasien mengikuti angka ini. Kuota khusus per sesi dapat diatur di menu Jadwal & Status Dokter.
          </p>
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4">
            <span>
              <span className="block text-sm font-bold text-slate-900">Suara panggilan antrean</span>
              <span className="block text-xs text-slate-500">Membacakan nomor & nama pasien saat tombol panggil ditekan (memakai suara bawaan browser).</span>
            </span>
            <input type="checkbox" checked={form.voiceCall} onChange={(e) => setForm((f) => ({ ...f, voiceCall: e.target.checked }))} className="mt-1 h-5 w-5 accent-brand-500" />
          </label>
          <div className="grid grid-cols-1 gap-3 text-xs text-slate-500 sm:grid-cols-2">
            <p className="rounded-xl border border-dashed border-slate-200 p-3">Rentang reservasi pasien: <strong className="text-slate-800">{BOOKING_RANGE_DAYS} hari</strong></p>
            <p className="rounded-xl border border-dashed border-slate-200 p-3">Jadwal tampil ke depan: <strong className="text-slate-800">{SCHEDULE_WEEKS_AHEAD} minggu</strong></p>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-brand"><FiSave className="h-4 w-4" /> Simpan pengaturan</button>
          </div>
        </form>

        <div className="space-y-6 xl:col-span-5">
          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Akun admin</h2>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-lg font-bold text-white">{getInitials(adminUser.name)}</span>
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold text-slate-900">{adminUser.name}</p>
                <p className="text-xs text-slate-500">{adminUser.role}</p>
                <p className="text-xs text-slate-400">{adminUser.unit}</p>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-800">
              <FiShield className="mt-0.5 h-4 w-4 shrink-0" />
              Versi ini berjalan di sisi browser (front-end) untuk demo. Pada penerapan nyata, login admin dan data disimpan di server dengan hak akses per petugas.
            </p>
          </section>

          <section className="card border-accent-200 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-accent-600">
              <FiAlertTriangle className="h-4 w-4" /> Zona data demo
            </h2>
            <p className="mt-2 text-xs text-slate-600">
              Kembalikan sistem ke kondisi awal sebelum presentasi atau uji coba berikutnya. Akun demo pasien (Nadia Situmorang) tetap tersedia.
            </p>
            <button type="button" onClick={handleReset} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-accent-200 px-4 py-2.5 text-sm font-bold text-accent-600 transition hover:bg-accent-50">
              <FiRotateCcw className="h-4 w-4" /> Kembalikan data demo
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default AdminSettingsPage;
