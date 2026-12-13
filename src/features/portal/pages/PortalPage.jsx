import { useMemo, useState } from 'react';
import { FiCalendar, FiClipboard, FiFileText, FiShield, FiUser } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import EmptyState from '../../../components/EmptyState';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import { formatShortDate, parseISODate } from '../../../helpers/dateHelper';
import { formatHours } from '../../../helpers/scheduleHelper';
import { firstName, getInitials, showErrorDialog, showToast } from '../../../helpers/toolsHelper';
import useMyTickets from '../../../hooks/useMyTickets';
import { asyncUpdateProfile } from '../../auth/states/action';
import TicketModal from '../../queue/components/TicketModal';
import { getPastTickets, getUpcomingTickets } from '../../queue/states/selectors';

const TABS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: FiClipboard },
  { id: 'profil', label: 'Data akun', icon: FiUser },
  { id: 'riwayat', label: 'Riwayat', icon: FiFileText },
];

function PortalPage() {
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.authUser);
  const myTickets = useMyTickets();
  const [tab, setTab] = useState('ringkasan');
  const [form, setForm] = useState(() => ({ ...authUser }));
  const [modalTicket, setModalTicket] = useState(null);

  const upcoming = useMemo(() => getUpcomingTickets(myTickets), [myTickets]);
  const past = useMemo(() => getPastTickets(myTickets), [myTickets]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSave = (event) => {
    event.preventDefault();
    if (form.password.length < 4) {
      showErrorDialog('Kata sandi minimal 4 karakter.');
      return;
    }
    const result = dispatch(asyncUpdateProfile(form));
    if (!result.success) showErrorDialog(result.message);
    else showToast(result.message);
  };

  const renderTicketRow = (t) => (
    <button
      key={t.id}
      type="button"
      onClick={() => setModalTicket(t)}
      className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:bg-slate-50"
    >
      <span className="min-w-0">
        <span className="block text-sm font-bold text-slate-900">{t.number} · Poli {t.poliName}</span>
        <span className="block truncate text-xs text-slate-500">
          {t.doctorName} · {formatShortDate(parseISODate(t.date))}, {formatHours(t)}
        </span>
      </span>
      <StatusBadge
        type={{ cancelled: 'cancelled', served: 'served', noshow: 'noshow' }[t.status] || (upcoming.includes(t) ? 'available' : 'finished')}
        label={{ cancelled: t.cancelledBy === 'admin' ? 'Dibatalkan RS' : 'Dibatalkan', served: 'Selesai dilayani', noshow: 'Tidak hadir' }[t.status] || (upcoming.includes(t) ? 'Terjadwal' : 'Selesai')}
      />
    </button>
  );

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Portal Pasien" description="Kelola data akun, janji temu, dan riwayat kunjungan Anda." crumbs={[{ label: 'Portal Pasien' }]} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
          <div className="card p-5 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-xl font-extrabold text-white">
              {getInitials(authUser.name)}
            </span>
            <h2 className="mt-3 text-base font-bold text-slate-900">{authUser.name}</h2>
            <p className="text-xs text-slate-500">No. RM {authUser.rm}</p>
            <p className="mt-1 text-xs text-slate-400">{authUser.insurance}</p>
          </div>
          <nav className="card scrollbar-none flex gap-1 overflow-x-auto p-1.5 lg:flex-col">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition lg:w-full ${
                  tab === id ? 'bg-brand-50 text-brand-600' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>
          <div className="hidden rounded-2xl bg-slate-900 p-5 text-white lg:block">
            <FiShield className="h-5 w-5 text-emerald-400" />
            <h3 className="mt-2 text-sm font-bold">Data Anda tetap pribadi</h3>
            <p className="mt-1 text-xs leading-relaxed text-white/70">
              Data tersimpan di perangkat ini (localStorage) untuk keperluan simulasi prototipe.
            </p>
          </div>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9">
          {tab === 'ringkasan' && (
            <div className="space-y-5">
              <div className="card p-5 sm:p-6">
                <h2 className="text-xl font-extrabold text-slate-900">Selamat datang, {firstName(authUser.name)}.</h2>
                <p className="mt-1 text-sm text-slate-500">Berikut ringkasan kunjungan Anda di RSU HKBP Balige.</p>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { label: 'Terjadwal', value: upcoming.length },
                    { label: 'Riwayat', value: past.filter((t) => t.status !== 'cancelled').length },
                    { label: 'Dibatalkan', value: myTickets.filter((t) => t.status === 'cancelled').length },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl bg-slate-50 p-3 sm:p-4">
                      <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
                      <p className="text-xs text-slate-500">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">Kunjungan mendatang</h3>
                  <Link to="/janji-temu" className="text-xs font-bold text-brand-600">+ Janji baru</Link>
                </div>
                {upcoming.length ? (
                  <div className="space-y-2">{upcoming.map(renderTicketRow)}</div>
                ) : (
                  <EmptyState
                    icon={FiCalendar}
                    title="Belum ada kunjungan terjadwal"
                    action={<Link to="/janji-temu" className="btn-primary">Buat janji temu</Link>}
                  />
                )}
              </div>
            </div>
          )}

          {tab === 'profil' && (
            <form onSubmit={handleSave} className="card p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-slate-900">Data Akun & Identitas Pasien</h2>
              <p className="mt-1 text-sm text-slate-500">Perbarui data agar pendaftaran kunjungan lebih mudah.</p>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field" htmlFor="p-rm">No. rekam medis</label>
                  <input id="p-rm" value={form.rm} readOnly className="input-field bg-slate-50" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-nik">NIK</label>
                  <input id="p-nik" value={form.nik || ''} onChange={update('nik')} className="input-field" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-name">Nama lengkap</label>
                  <input id="p-name" value={form.name} onChange={update('name')} required className="input-field" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-pass">Kata sandi</label>
                  <input id="p-pass" type="password" value={form.password} onChange={update('password')} required className="input-field" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-birth">Tanggal lahir</label>
                  <input id="p-birth" type="date" value={form.birthDate || ''} onChange={update('birthDate')} className="input-field" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-gender">Jenis kelamin</label>
                  <select id="p-gender" value={form.gender || 'Perempuan'} onChange={update('gender')} className="input-field">
                    <option>Perempuan</option>
                    <option>Laki-laki</option>
                  </select>
                </div>
                <div>
                  <label className="label-field" htmlFor="p-phone">No. HP</label>
                  <input id="p-phone" value={form.phone || ''} onChange={update('phone')} className="input-field" />
                </div>
                <div>
                  <label className="label-field" htmlFor="p-ins">Penjamin</label>
                  <input id="p-ins" value={form.insurance || ''} onChange={update('insurance')} className="input-field" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-field" htmlFor="p-addr">Alamat</label>
                  <input id="p-addr" value={form.address || ''} onChange={update('address')} className="input-field" />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button type="submit" className="btn-brand w-full sm:w-auto">Simpan perubahan</button>
              </div>
            </form>
          )}

          {tab === 'riwayat' && (
            <div className="card p-5 sm:p-6">
              <h2 className="mb-4 text-lg font-extrabold text-slate-900">Riwayat Kunjungan & Tiket</h2>
              {myTickets.length ? (
                <div className="space-y-2">
                  {[...upcoming, ...past].map(renderTicketRow)}
                </div>
              ) : (
                <EmptyState icon={FiFileText} title="Belum ada riwayat" description="Riwayat akan muncul setelah Anda membuat janji temu." />
              )}
            </div>
          )}
        </div>
      </div>

      {modalTicket && <TicketModal ticket={modalTicket} onClose={() => setModalTicket(null)} />}
    </div>
  );
}

export default PortalPage;
