import { useMemo, useState } from 'react';
import { FiActivity, FiArrowRight, FiSearch } from 'react-icons/fi';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import { POLIES } from '../../../data/hospitalData';
import { formatClock, formatLongDate, minutesOfDay, startOfDay, toISODate } from '../../../helpers/dateHelper';
import {
  countBookings,
  formatHours,
  formatQueueNumber,
  getPoliStatusNow,
  getQuotaInfo,
  slotStartMinutes,
} from '../../../helpers/scheduleHelper';
import { MINUTES_PER_PATIENT } from '../../../data/hospitalData';
import useNow from '../../../hooks/useNow';

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'open', label: 'Sedang buka' },
  { id: 'later', label: 'Akan buka' },
  { id: 'closed', label: 'Tutup' },
];

function StatusPage() {
  const now = useNow(15000);
  const tickets = useSelector((state) => state.tickets);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const rows = useMemo(
    () =>
      POLIES.map((poli) => {
        const status = getPoliStatusNow(poli, now);
        let serving = null;
        if (status.type === 'open' && status.entry) {
          const iso = toISODate(now);
          const quota = getQuotaInfo(
            status.entry.doctor.id,
            iso,
            startOfDay(now),
            countBookings(tickets, status.entry.doctor.id, iso),
          );
          const n = Math.floor((minutesOfDay(now) - slotStartMinutes(status.entry.slot)) / MINUTES_PER_PATIENT) + 1;
          serving = formatQueueNumber(poli.prefix, Math.max(1, Math.min(n, Math.max(1, quota.filled))));
        }
        return { poli, status, serving };
      }),
    [now, tickets],
  );

  const filtered = rows.filter(({ poli, status }) => {
    const q = query.trim().toLowerCase();
    const matchQ = !q || poli.name.toLowerCase().includes(q) || poli.doctors.some((d) => d.name.toLowerCase().includes(q));
    const matchF = filter === 'all' || status.type === filter || (filter === 'closed' && status.type === 'oncall');
    return matchQ && matchF;
  });

  const openCount = rows.filter((r) => r.status.type === 'open').length;

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Status Klinik"
        description="Ketersediaan seluruh poliklinik hari ini, diperbarui otomatis mengikuti jam praktik dokter."
        crumbs={[{ label: 'Status Klinik' }]}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-brand-500 p-5 text-white md:col-span-2">
          <p className="text-xs font-semibold text-white/80">{formatLongDate(now)}</p>
          <p className="mt-1 text-3xl font-extrabold">{formatClock(now)} WIB</p>
          <p className="mt-2 text-sm text-white/85">
            {openCount} poliklinik sedang melayani pasien saat ini.
          </p>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-500">
            <FiActivity className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">IGD buka 24 jam</p>
            <p className="text-xs text-slate-500">Termasuk Faal Hemostasis & Swab Antigen</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari poli atau dokter..." className="input-field pl-10" aria-label="Cari poli" />
        </div>
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                filter === f.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(({ poli, status, serving }) => (
          <article key={poli.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-slate-900">Poli {poli.name}</h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">{status.sub}</p>
              </div>
              <StatusBadge type={status.type} label={status.label} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5">
              <div>
                <p className="text-[11px] text-slate-400">Sedang dilayani</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900">{serving || '—'}</p>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <p className="text-[11px] text-slate-400">Jam praktik</p>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {status.entry ? formatHours(status.entry.slot) : poli.onCall ? 'ON CALL' : 'Tidak ada'}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Link to={`/poliklinik/${poli.id}`} className="text-xs font-semibold text-slate-500 hover:text-brand-500">
                Info poli
              </Link>
              {!poli.onCall && (
                <Link to={`/janji-temu?poli=${poli.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-accent-500 hover:text-accent-700">
                  Buat janji <FiArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default StatusPage;
