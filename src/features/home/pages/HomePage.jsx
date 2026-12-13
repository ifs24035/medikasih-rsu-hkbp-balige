import { useMemo, useState } from 'react';
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowRight,
  FiInfo,
  FiCalendar,
  FiClock,
  FiGrid,
  FiLock,
  FiSearch,
  FiUser,
} from 'react-icons/fi';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import StatusBadge from '../../../components/StatusBadge';
import HkbpLogo from '../../../components/HkbpLogo';
import { BOOKING_RANGE_DAYS, DOCTORS, getPoliById, POLIES } from '../../../data/hospitalData';
import {
  addDays,
  formatLongDate,
  formatShortDate,
  parseISODate,
  relativeDayLabel,
  startOfDay,
  toISODate,
} from '../../../helpers/dateHelper';
import {
  formatHours,
  formatQueueNumber,
  getPoliStatusNow,
  getQueueProgress,
  getScheduleForDate,
  getSessionStatus,
} from '../../../helpers/scheduleHelper';
import { getActiveAnnouncements } from '../../../helpers/adminConfig';
import useMyTickets from '../../../hooks/useMyTickets';
import useNow from '../../../hooks/useNow';
import ScheduleEntryRow from '../../schedule/components/ScheduleEntryRow';
import WeekDayStrip from '../../schedule/components/WeekDayStrip';
import { getUpcomingTickets } from '../../queue/states/selectors';

const UPDATES = [
  {
    number: 1,
    title: 'Jadwal dokter 1 minggu ke depan',
    before: 'Sulit merencanakan konsultasi jauh hari.',
    after: 'Jadwal dan ketersediaan dokter terlihat minimal 1 minggu ke depan.',
    to: '/jadwal',
    cta: 'Lihat jadwal mingguan',
    icon: FiCalendar,
  },
  {
    number: 2,
    title: 'Daftar poli lengkap + jam operasional',
    before: 'Pilihan poli terbatas dan kurang rinci.',
    after: `Semua ${POLIES.length} poli tersedia lengkap dengan jam operasionalnya.`,
    to: '/poliklinik',
    cta: 'Lihat semua poli',
    icon: FiGrid,
  },
  {
    number: 3,
    title: 'Pilihan tanggal kunjungan lebih luas',
    before: 'Opsi tanggal reservasi terlalu sedikit.',
    after: `Rentang diperluas hingga ${BOOKING_RANGE_DAYS} hari, lebih fleksibel menyesuaikan agenda.`,
    to: '/janji-temu',
    cta: 'Coba buat janji',
    icon: FiClock,
  },
];

function HomePage() {
  const navigate = useNavigate();
  const now = useNow();
  const today = startOfDay(now);
  const todayISO = toISODate(today);
  const isAuthLogin = useSelector((state) => state.isAuthLogin);
  const authUser = useSelector((state) => state.authUser);
  const tickets = useSelector((state) => state.tickets);
  const myTickets = useMyTickets();
  const adminConfig = useSelector((state) => state.adminConfig);
  const announcements = getActiveAnnouncements(adminConfig, todayISO);
  const [keyword, setKeyword] = useState('');
  const [selectedISO, setSelectedISO] = useState(todayISO);

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayISO],
  );
  const counts = useMemo(() => {
    const result = {};
    days.forEach((d) => {
      result[toISODate(d)] = getScheduleForDate(d).length;
    });
    return result;
  }, [days]);

  const selectedDate = parseISODate(selectedISO);
  const entries = getScheduleForDate(selectedDate).map((entry) => ({
    entry,
    status: getSessionStatus(entry, now, tickets),
  }));

  const nextTicket = getUpcomingTickets(myTickets, now)[0] || null;
  const progress = nextTicket ? getQueueProgress(nextTicket, now) : null;
  const openNow = POLIES.filter((p) => getPoliStatusNow(p, now).type === 'open').length;

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(`/jadwal${keyword.trim() ? `?q=${encodeURIComponent(keyword.trim())}` : ''}`);
  };

  return (
    <div className="animate-fade-in space-y-8 lg:space-y-10">
      {announcements.length > 0 && (
        <section aria-label="Pengumuman rumah sakit" className="space-y-2.5">
          {announcements.slice(0, 3).map((a) => (
            <div
              key={a.id}
              className={`flex items-start gap-3 rounded-2xl border p-4 ${a.level === 'penting' ? 'border-accent-200 bg-accent-50' : 'border-brand-100 bg-brand-50'}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${a.level === 'penting' ? 'bg-accent-500' : 'bg-brand-500'}`}>
                {a.level === 'penting' ? <FiAlertTriangle className="h-4 w-4" /> : <FiInfo className="h-4 w-4" />}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">Pengumuman RSU HKBP Balige</p>
                <p className="text-sm font-bold text-slate-900">{a.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{a.message}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* HERO */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-center py-2 lg:col-span-8">
          <p className="eyebrow">Selamat datang di MediKasih · RSU HKBP Balige</p>
          <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[44px]">
            Kesehatan Anda, <span className="text-brand-500">prioritas kami.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Lihat jadwal {DOCTORS.length} dokter spesialis di {POLIES.length} poliklinik, rencanakan kunjungan hingga{' '}
            {BOOKING_RANGE_DAYS} hari ke depan, dan pantau antrean Anda dalam satu tempat.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-6 flex max-w-2xl flex-col items-stretch gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-3 px-3">
              <FiSearch className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Cari nama dokter atau poliklinik..."
                aria-label="Cari dokter atau poli"
                className="w-full py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button type="submit" className="btn-primary px-6">
              Cari <FiArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Populer:</span>
            {['penyakit-dalam', 'anak', 'kandungan', 'jantung'].map((id) => (
              <Link
                key={id}
                to={`/poliklinik/${id}`}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-600 hover:border-brand-300 hover:text-brand-600"
              >
                Poli {getPoliById(id).name}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-brand-500 p-6 text-white shadow-sm sm:p-7 lg:col-span-4">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5">
                <HkbpLogo className="h-full w-full" />
              </span>
              <span className="text-xs leading-tight font-semibold text-white/85">
                Rumah Sakit Umum
                <br />
                HKBP Balige
              </span>
            </div>
            <h2 className="text-xl font-bold">Melayani dengan kasih.</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Pendamping kesehatan Anda dan keluarga, dari pendaftaran hingga perawatan.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-2xl font-extrabold">{openNow}</p>
                <p className="text-[11px] text-white/75">Poli buka saat ini</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-2xl font-extrabold">{counts[todayISO]}</p>
                <p className="text-[11px] text-white/75">Sesi dokter hari ini</p>
              </div>
            </div>
          </div>
          <Link
            to="/status"
            className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-sm font-medium text-white/95 hover:text-white"
          >
            <span className="inline-flex items-center gap-2">
              <FiActivity className="h-4 w-4" /> IGD siap melayani 24 jam
            </span>
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* AKSI CEPAT */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {[
          { to: '/janji-temu', title: 'Buat janji temu', sub: `Pilih dokter & tanggal s.d. ${BOOKING_RANGE_DAYS} hari`, icon: FiCalendar, tone: 'bg-accent-50 text-accent-500' },
          { to: '/status', title: 'Cek status klinik', sub: 'Ketersediaan poli saat ini', icon: FiActivity, tone: 'bg-brand-50 text-brand-500' },
          { to: '/portal', title: 'Portal pasien', sub: isAuthLogin ? 'Data akun & riwayat Anda' : 'Masuk untuk data akun & tiket', icon: FiUser, tone: 'bg-slate-100 text-brand-500' },
        ].map(({ to, title, sub, icon: Icon, tone }) => (
          <Link key={to} to={to} className="card group flex items-center justify-between p-4 transition hover:border-brand-200 sm:p-5">
            <span className="flex items-center gap-3.5">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">{title}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{sub}</span>
              </span>
            </span>
            <FiArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </section>

      {/* JADWAL 1 MINGGU + ANTREAN */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Jadwal dokter 7 hari ke depan</h2>
              <p className="text-xs text-slate-500">Pilih tanggal untuk melihat dokter yang praktik.</p>
            </div>
            <Link to={`/jadwal?tanggal=${selectedISO}`} className="text-xs font-bold text-brand-600 hover:text-brand-800">
              Jadwal lengkap →
            </Link>
          </div>
          <WeekDayStrip days={days} selected={selectedISO} onSelect={setSelectedISO} counts={counts} todayISO={todayISO} />
          <div className="card mt-4 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
              <span className="text-sm font-bold text-slate-800">{formatLongDate(selectedDate)}</span>
              <span className="text-[11px] text-slate-400">{entries.length} sesi</span>
            </div>
            {entries.length ? (
              <div className="divide-y divide-slate-100">
                {entries.slice(0, 5).map(({ entry, status }) => (
                  <ScheduleEntryRow key={entry.key} entry={entry} status={status} compact />
                ))}
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-sm text-slate-400">
                Tidak ada praktik poli pada tanggal ini. IGD tetap buka 24 jam.
              </p>
            )}
            {entries.length > 5 && (
              <Link
                to={`/jadwal?tanggal=${selectedISO}`}
                className="block border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-center text-xs font-bold text-slate-700 hover:text-brand-600"
              >
                Lihat {entries.length - 5} jadwal lainnya →
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">Antrean Anda</h2>
            <p className="text-xs text-slate-500">Pantau kunjungan tanpa menunggu lama.</p>
          </div>
          <div className="card overflow-hidden">
            {!isAuthLogin ? (
              <div className="space-y-4 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                  <FiLock className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Tiket Antrean Terkunci</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Masuk dengan nama lengkap & kata sandi untuk mengambil nomor antrean dan mengunduh tiket.
                  </p>
                </div>
                <Link to="/auth/login" state={{ from: '/antrean' }} className="btn-primary w-full py-3">
                  Masuk untuk Lihat Antrean
                </Link>
                <Link to="/auth/register" className="block text-xs font-semibold text-brand-600 hover:underline">
                  Belum punya akun? Daftar pasien baru
                </Link>
              </div>
            ) : !nextTicket ? (
              <div className="space-y-4 p-6 text-center">
                <h3 className="text-sm font-bold text-slate-900">Belum Ada Antrean Aktif</h3>
                <p className="text-xs leading-relaxed text-slate-500">
                  Halo <strong>{authUser.name}</strong>, Anda belum memiliki jadwal kunjungan.
                </p>
                <Link to="/janji-temu" className="btn-primary w-full py-3">
                  Buat Janji Temu Sekarang
                </Link>
              </div>
            ) : (
              <>
                <div className="bg-brand-500 p-5 text-white">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white/80">
                    <span>{progress.phase === 'scheduled' ? 'NOMOR ANTREAN ANDA' : 'SEDANG DILAYANI'}</span>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-white">Poli {nextTicket.poliName}</span>
                  </div>
                  <p className="mt-2 text-4xl font-extrabold tracking-tight">
                    {progress.phase === 'scheduled'
                      ? nextTicket.number
                      : progress.serving
                        ? formatQueueNumber(getPoliById(nextTicket.poliId).prefix, progress.serving)
                        : '—'}
                  </p>
                  <p className="mt-1 text-[11px] text-white/75">
                    {progress.phase === 'scheduled' ? 'Antrean dibuka pada hari kunjungan' : 'Diperbarui otomatis'}
                  </p>
                </div>
                <div className="space-y-4 p-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{nextTicket.doctorName}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {relativeDayLabel(parseISODate(nextTicket.date), today)} · {formatShortDate(parseISODate(nextTicket.date))},{' '}
                      {formatHours(nextTicket)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/70 bg-slate-50 p-3.5">
                    <div>
                      <p className="text-[11px] text-slate-400">Nomor Anda</p>
                      <p className="mt-0.5 text-lg font-extrabold text-slate-900">{nextTicket.number}</p>
                    </div>
                    <div className="border-l border-slate-200 pl-3">
                      <p className="text-[11px] text-slate-400">Status</p>
                      <div className="mt-1">
                        <StatusBadge type="available" label="Terkonfirmasi" />
                      </div>
                    </div>
                  </div>
                  <Link to="/antrean" className="btn-primary w-full py-3">
                    Lihat detail antrean <FiArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* PEMBARUAN SISTEM */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Berdasarkan masukan 25 pengguna</p>
            <h2 className="text-lg font-bold text-slate-900">Yang baru di MediKasih</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {UPDATES.map(({ number, title, before, after, to, cta, icon: Icon }) => (
            <article key={number} className="card flex flex-col p-5">
              <div className="flex items-center justify-between">
                <span className="chip bg-accent-500 text-white">UPDATE {number}</span>
                <Icon className="h-5 w-5 text-brand-400" />
              </div>
              <h3 className="mt-3 text-base leading-snug font-bold text-slate-900">{title}</h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div>
                  <dt className="inline rounded bg-accent-50 px-1.5 py-0.5 text-[10px] font-bold text-accent-600">SEBELUMNYA</dt>
                  <dd className="mt-1 text-slate-500">{before}</dd>
                </div>
                <div>
                  <dt className="inline rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">SEKARANG</dt>
                  <dd className="mt-1 text-slate-700">{after}</dd>
                </div>
              </dl>
              <Link to={to} className="mt-auto pt-4 text-xs font-bold text-brand-600 hover:text-brand-800">
                {cta} →
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* POLI */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{POLIES.length} Poliklinik spesialis</h2>
            <p className="text-xs text-slate-500">Status hari ini, diperbarui otomatis.</p>
          </div>
          <Link to="/poliklinik" className="text-xs font-bold text-brand-600 hover:text-brand-800">
            Semua poli & jam operasional →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {POLIES.map((poli) => {
            const status = getPoliStatusNow(poli, now);
            return (
              <Link
                key={poli.id}
                to={`/poliklinik/${poli.id}`}
                className="card flex flex-col items-start gap-2 p-4 transition hover:border-brand-200"
              >
                <span className="w-full min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">Poli {poli.name}</span>
                  <span className="block truncate text-[11px] text-slate-400">
                    {poli.doctors.length} dokter · {status.sub}
                  </span>
                </span>
                <StatusBadge type={status.type} label={status.label} />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
