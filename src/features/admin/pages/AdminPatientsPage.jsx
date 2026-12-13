import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import { FiChevronRight, FiSearch, FiUsers } from 'react-icons/fi';
import { useSelector } from 'react-redux';
import EmptyState from '../../../components/EmptyState';
import Modal from '../../../components/Modal';
import StatusBadge from '../../../components/StatusBadge';
import { formatMediumDate, formatShortDate, parseISODate, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { getInitials } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import { AdminPageHeader, StatCard } from '../components/AdminUi';

const maskNik = (nik = '') => (nik.length > 8 ? `${nik.slice(0, 4)}••••••${nik.slice(-4)}` : nik || '—');

const TICKET_STATUS = {
  active: { type: 'available', label: 'Terjadwal' },
  served: { type: 'served', label: 'Selesai dilayani' },
  noshow: { type: 'noshow', label: 'Tidak hadir' },
  cancelled: { type: 'cancelled', label: 'Dibatalkan' },
};

function PatientModal({ patient, tickets, onClose }) {
  const fields = [
    ['No. rekam medis', patient.rm],
    ['NIK', maskNik(patient.nik)],
    ['Tanggal lahir', patient.birthDate ? formatMediumDate(parseISODate(patient.birthDate)) : '—'],
    ['Jenis kelamin', patient.gender || '—'],
    ['Golongan darah', patient.bloodType || '—'],
    ['Telepon', patient.phone || '—'],
    ['Penjamin', patient.insurance || '—'],
    ['Alamat', patient.address || '—'],
  ];
  return (
    <Modal title={patient.name} subtitle="Profil & riwayat kunjungan pasien" onClose={onClose} size="lg">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
        {fields.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[11px] font-semibold text-slate-400">{k}</dt>
            <dd className="truncate font-semibold text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-5 mb-2 text-sm font-bold text-slate-900">Riwayat janji temu ({tickets.length})</h3>
      {tickets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">Pasien belum pernah membuat janji temu.</p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {tickets.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">{t.number} · Poli {t.poliName}</p>
                <p className="truncate text-xs text-slate-500">{t.doctorName} · {formatShortDate(parseISODate(t.date))}</p>
              </div>
              <StatusBadge type={TICKET_STATUS[t.status]?.type || 'finished'} label={TICKET_STATUS[t.status]?.label || t.status} />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

PatientModal.propTypes = { patient: PropTypes.object.isRequired, tickets: PropTypes.array.isRequired, onClose: PropTypes.func.isRequired };

function AdminPatientsPage() {
  const now = useNow(60000);
  const todayISO = toISODate(startOfDay(now));
  const accounts = useSelector((state) => state.accounts);
  const tickets = useSelector((state) => state.tickets);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  const rows = useMemo(
    () =>
      accounts.map((acc) => {
        const own = tickets.filter((t) => t.ownerRm === acc.rm).sort((a, b) => b.date.localeCompare(a.date));
        const upcoming = own.filter((t) => t.status === 'active' && t.date >= todayISO).sort((a, b) => a.date.localeCompare(b.date))[0];
        return { acc, own, upcoming };
      }),
    [accounts, tickets, todayISO],
  );
  const filtered = rows.filter(({ acc }) => {
    const q = query.trim().toLowerCase();
    return !q || acc.name.toLowerCase().includes(q) || acc.rm.includes(q) || (acc.nik || '').includes(q) || (acc.phone || '').includes(q);
  });
  const bpjs = accounts.filter((a) => (a.insurance || '').includes('BPJS')).length;
  const withUpcoming = rows.filter((r) => r.upcoming).length;
  const selectedRow = selected && rows.find((r) => r.acc.rm === selected);

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader title="Data Pasien" description="Daftar pasien yang memiliki akun MediKasih beserta riwayat janji temu mereka." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={FiUsers} label="Akun pasien" value={accounts.length} hint="Terdaftar di sistem" />
        <StatCard icon={FiUsers} label="Peserta BPJS" value={bpjs} hint={`${accounts.length - bpjs} umum/asuransi lain`} tone="green" />
        <StatCard icon={FiUsers} label="Punya janji mendatang" value={withUpcoming} hint="Antrean aktif hari ini atau setelahnya" tone="amber" />
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <h2 className="text-base font-bold text-slate-900">Daftar pasien</h2>
          <div className="relative sm:w-72">
            <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, No. RM, NIK, telepon" className="input-field py-2 pl-10" aria-label="Cari pasien" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={FiUsers} title="Pasien tidak ditemukan" description="Coba kata kunci lain." />
        ) : (
          <>
            {/* Tabel untuk layar lebar */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Pasien</th>
                    <th className="px-5 py-3">No. RM</th>
                    <th className="px-5 py-3">Penjamin</th>
                    <th className="px-5 py-3">Telepon</th>
                    <th className="px-5 py-3 text-center">Janji</th>
                    <th className="px-5 py-3">Kunjungan berikutnya</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(({ acc, own, upcoming }) => (
                    <tr key={acc.rm} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-600">{getInitials(acc.name)}</span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{acc.name}</p>
                            <p className="text-[11px] text-slate-400">NIK {maskNik(acc.nik)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-700">{acc.rm}</td>
                      <td className="px-5 py-3.5 text-slate-600">{acc.insurance || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600">{acc.phone || '—'}</td>
                      <td className="px-5 py-3.5 text-center font-bold text-slate-900">{own.length}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {upcoming ? `${upcoming.number} · ${formatShortDate(parseISODate(upcoming.date))}` : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button type="button" onClick={() => setSelected(acc.rm)} className="text-xs font-bold text-brand-600 hover:underline">Detail</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Kartu untuk ponsel */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map(({ acc, own, upcoming }) => (
                <li key={acc.rm}>
                  <button type="button" onClick={() => setSelected(acc.rm)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-600">{getInitials(acc.name)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{acc.name}</p>
                      <p className="truncate text-[11px] text-slate-500">RM {acc.rm} · {acc.insurance || 'Umum'} · {own.length} janji</p>
                      {upcoming && <p className="truncate text-[11px] font-semibold text-brand-600">Berikutnya {upcoming.number}, {formatShortDate(parseISODate(upcoming.date))}</p>}
                    </div>
                    <FiChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {selectedRow && <PatientModal patient={selectedRow.acc} tickets={selectedRow.own} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default AdminPatientsPage;
