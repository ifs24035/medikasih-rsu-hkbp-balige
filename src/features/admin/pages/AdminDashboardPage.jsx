import { useMemo } from 'react';
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiList,
  FiUserCheck,
  FiUsers,
  FiActivity,
} from 'react-icons/fi';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import DoctorAvatar from '../../../components/DoctorAvatar';
import StatusBadge from '../../../components/StatusBadge';
import { POLIES } from '../../../data/hospitalData';
import { addDays, DAY_SHORT, formatClock, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { buildSessionQueue } from '../../../helpers/queueBuilder';
import { formatHours, formatQueueNumber, getPoliStatusNow, getScheduleForDate } from '../../../helpers/scheduleHelper';
import useNow from '../../../hooks/useNow';
import { AdminPageHeader, BarList, ColumnChart, QuotaBar, StatCard } from '../components/AdminUi';
import useSessionsOnDate from '../useTodaySessions';

const timeAgo = (iso, now) => {
  const mins = Math.max(0, Math.round((now - new Date(iso)) / 60000));
  if (mins < 1) return 'baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.round(hours / 24)} hari lalu`;
};

function AdminDashboardPage() {
  const now = useNow(20000);
  const today = startOfDay(now);
  const todayISO = toISODate(today);
  const adminUser = useSelector((state) => state.adminUser);
  const accounts = useSelector((state) => state.accounts);
  const tickets = useSelector((state) => state.tickets);
  const adminConfig = useSelector((state) => state.adminConfig);
  const sessions = useSessionsOnDate(today, now);

  const totals = sessions.reduce(
    (acc, s) => ({
      total: acc.total + s.queue.stats.total,
      waiting: acc.waiting + s.queue.stats.waiting + s.queue.stats.called,
      served: acc.served + s.queue.stats.served,
      noshow: acc.noshow + s.queue.stats.noshow,
    }),
    { total: 0, waiting: 0, served: 0, noshow: 0 },
  );
  const absentCount = sessions.filter((s) => s.status.type === 'absent').length;
  const openNow = POLIES.filter((p) => getPoliStatusNow(p, now).type === 'open').length;
  const activeOnline = tickets.filter((t) => t.status === 'active' && t.date >= todayISO).length;

  const alerts = useMemo(() => {
    const list = [];
    sessions.forEach(({ entry, status, queue }) => {
      const who = `${entry.doctor.name} (Poli ${entry.poli.name})`;
      if (status.type === 'absent') list.push({ tone: 'red', text: `${who} berhalangan hari ini.`, key: `a-${entry.key}` });
      if (status.type === 'late') list.push({ tone: 'amber', text: `${who} terlambat ±${status.slot.delay} menit.`, key: `l-${entry.key}` });
      if (status.type === 'full') list.push({ tone: 'amber', text: `Kuota ${who} sudah penuh.`, key: `f-${entry.key}` });
      if (status.type === 'ongoing' && !queue.control) {
        list.push({ tone: 'brand', text: `${who} sedang praktik, antrean belum dipanggil dari panel.`, key: `o-${entry.key}`, link: `/admin/antrean?dokter=${entry.doctor.id}&tanggal=${todayISO}` });
      }
    });
    return list;
  }, [sessions, todayISO]);

  const trend = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(today, i);
        const iso = toISODate(date);
        let base = 0;
        let online = 0;
        getScheduleForDate(date).forEach((e) => {
          const q = buildSessionQueue({ doctor: e.doctor, dateISO: iso, tickets, today });
          online += q.stats.online;
          base += q.stats.total - q.stats.online;
        });
        return { key: iso, label: i === 0 ? 'Hari ini' : `${DAY_SHORT[date.getDay()]} ${date.getDate()}`, value: base, extra: online };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayISO, tickets, adminConfig],
  );

  const perPoli = useMemo(() => {
    const map = {};
    sessions.forEach((s) => {
      map[s.entry.poli.name] = (map[s.entry.poli.name] || 0) + s.queue.stats.total;
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label: `Poli ${label}`, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [sessions]);

  const activity = useMemo(() => {
    const fromTickets = tickets.slice(0, 10).map((t) => ({
      id: `t-${t.id}`,
      at: t.cancelledAt || t.createdAt,
      text:
        t.status === 'cancelled'
          ? `${t.patientName} membatalkan ${t.number} (Poli ${t.poliName})`
          : `${t.patientName} mendaftar ${t.number} · Poli ${t.poliName}${t.source === 'loket' ? ' (loket)' : ''}`,
      by: t.source === 'loket' ? 'Loket' : 'Pasien',
    }));
    return [...fromTickets, ...(adminConfig.activity || [])]
      .filter((a) => a.at)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);
  }, [tickets, adminConfig.activity]);

  const hour = now.getHours();
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader
        title={`${greeting}, ${adminUser.name}`}
        description="Ringkasan layanan poliklinik hari ini. Data diperbarui otomatis setiap ada perubahan antrean."
      >
        <Link to="/admin/antrean" className="btn-primary">
          <FiList className="h-4 w-4" /> Kelola antrean
        </Link>
      </AdminPageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={FiUsers} label="Total antrean hari ini" value={totals.total} hint={`${sessions.length} sesi praktik terjadwal`} />
        <StatCard icon={FiClock} label="Masih menunggu" value={totals.waiting} hint="Termasuk yang sedang dipanggil" tone="amber" />
        <StatCard icon={FiCheckCircle} label="Selesai dilayani" value={totals.served} hint={`${totals.noshow} pasien tidak hadir`} tone="green" />
        <StatCard icon={FiActivity} label="Poli buka saat ini" value={`${openNow}/${POLIES.length}`} hint={`${absentCount} dokter berhalangan hari ini`} tone="violet" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="card overflow-hidden xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Sesi praktik hari ini</h2>
              <p className="text-xs text-slate-500">Status, kuota, dan nomor yang sedang dilayani per dokter</p>
            </div>
            <Link to="/admin/jadwal" className="text-xs font-bold text-brand-600 hover:underline">
              Atur status dokter →
            </Link>
          </div>
          {sessions.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Tidak ada jadwal praktik poliklinik hari ini.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {sessions.map(({ entry, status, queue, serving }) => (
                <li key={entry.key} className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-12 sm:items-center">
                  <div className="flex min-w-0 items-center gap-3 sm:col-span-5">
                    <DoctorAvatar name={entry.doctor.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{entry.doctor.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        Poli {entry.poli.name} · {formatHours(status.slot)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:col-span-3 sm:block">
                    <StatusBadge type={status.type} label={status.label} />
                    <div className="mt-0 flex-1 sm:mt-2">
                      <QuotaBar filled={queue.quota.filled} quota={queue.quota.quota} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:col-span-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-slate-400">Dilayani</p>
                      <p className="text-sm font-extrabold text-slate-900">{serving ? formatQueueNumber(entry.poli.prefix, serving) : '—'}</p>
                    </div>
                    <Link
                      to={`/admin/antrean?dokter=${entry.doctor.id}&tanggal=${todayISO}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-brand-300 hover:text-brand-600"
                    >
                      Kelola <FiArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FiAlertTriangle className="h-4 w-4 text-amber-500" /> Perlu perhatian
            </h2>
            {alerts.length === 0 ? (
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                Semua sesi berjalan normal. Tidak ada yang perlu ditindaklanjuti.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {alerts.slice(0, 6).map((a) => (
                  <li
                    key={a.key}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      { red: 'bg-accent-50 text-accent-700', amber: 'bg-amber-50 text-amber-800', brand: 'bg-brand-50 text-brand-700' }[a.tone]
                    }`}
                  >
                    {a.text}
                    {a.link && (
                      <Link to={a.link} className="mt-1 block font-bold underline">
                        Mulai panggil antrean
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-base font-bold text-slate-900">Antrean per poli hari ini</h2>
            <div className="mt-4">
              {perPoli.length ? <BarList items={perPoli} /> : <p className="text-sm text-slate-500">Belum ada data.</p>}
            </div>
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pendaftar 7 hari ke depan</h2>
              <p className="text-xs text-slate-500">Jumlah pasien terdaftar pada seluruh sesi praktik per hari</p>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-400" /> Loket & perangkat lain (simulasi)</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent-400" /> Antrean online & loket admin</span>
            </div>
          </div>
          <div className="mt-6">
            <ColumnChart data={trend} highlightKey={todayISO} />
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Aktivitas terbaru</h2>
            <span className="text-[11px] text-slate-400">{formatClock(now)} WIB</span>
          </div>
          {activity.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Belum ada aktivitas. Aktivitas pasien & admin akan muncul di sini.</p>
          ) : (
            <ol className="mt-4 space-y-3.5">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <FiUserCheck className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs leading-relaxed text-slate-700">{a.text}</p>
                    <p className="text-[11px] text-slate-400">
                      {a.by} · {timeAgo(a.at, now)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
            {accounts.length} akun pasien terdaftar · {activeOnline} janji online aktif
          </p>
        </section>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
