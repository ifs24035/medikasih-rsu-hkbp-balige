import { useMemo, useState } from 'react';
import {
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiGrid,
  FiList,
  FiPhoneCall,
  FiSearch,
} from 'react-icons/fi';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../../components/EmptyState';
import PageHeader from '../../../components/PageHeader';
import UpdateTag from '../../../components/UpdateTag';
import { DOCTORS, POLIES, SCHEDULE_WEEKS_AHEAD } from '../../../data/hospitalData';
import {
  addDays,
  diffInDays,
  formatLongDate,
  formatShortDate,
  parseISODate,
  startOfDay,
  toISODate,
} from '../../../helpers/dateHelper';
import {
  getScheduleForDate,
  getSessionStatus,
  getSundayOnCallDoctor,
  STATUS_TYPES,
} from '../../../helpers/scheduleHelper';
import useNow from '../../../hooks/useNow';
import ScheduleEntryRow from '../components/ScheduleEntryRow';
import WeekDayStrip from '../components/WeekDayStrip';
import WeeklyMatrix from '../components/WeeklyMatrix';

const MAX_OFFSET = SCHEDULE_WEEKS_AHEAD - 1;

function SchedulePage() {
  const now = useNow();
  const tickets = useSelector((state) => state.tickets);
  const [searchParams, setSearchParams] = useSearchParams();
  const today = startOfDay(now);
  const todayISO = toISODate(today);

  // Tanggal & poli dapat dibawa dari halaman lain melalui query string
  const paramDate = parseISODate(searchParams.get('tanggal'));
  const initialDate =
    paramDate && diffInDays(paramDate, today) >= 0 && diffInDays(paramDate, today) < SCHEDULE_WEEKS_AHEAD * 7
      ? paramDate
      : today;

  const [selectedISO, setSelectedISO] = useState(toISODate(initialDate));
  const [weekOffset, setWeekOffset] = useState(Math.floor(diffInDays(initialDate, today) / 7));
  const [view, setView] = useState('harian');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const poliFilter = searchParams.get('poli') || 'all';
  const [statusFilter, setStatusFilter] = useState('all');

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, weekOffset * 7 + i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayISO, weekOffset],
  );

  const matchQuery = (doctor) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [doctor.name, doctor.specialty, doctor.poliName].some((t) => t.toLowerCase().includes(q));
  };

  // Jumlah dokter praktik per hari (mengikuti filter poli & pencarian)
  const counts = useMemo(() => {
    const result = {};
    days.forEach((day) => {
      result[toISODate(day)] = getScheduleForDate(day, { poliId: poliFilter }).filter((e) =>
        matchQuery(e.doctor),
      ).length;
    });
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, poliFilter, query]);

  const selectedDate = parseISODate(selectedISO);
  const entries = useMemo(
    () =>
      getScheduleForDate(selectedDate, { poliId: poliFilter })
        .filter((e) => matchQuery(e.doctor))
        .map((entry) => ({ entry, status: getSessionStatus(entry, now, tickets) }))
        .filter(({ status }) => statusFilter === 'all' || status.type === statusFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedISO, poliFilter, query, statusFilter, now, tickets],
  );

  const matrixDoctors = DOCTORS.filter(
    (d) => !d.onCall && (poliFilter === 'all' || d.poliId === poliFilter) && matchQuery(d),
  );

  const changeWeek = (delta) => {
    const next = Math.min(MAX_OFFSET, Math.max(0, weekOffset + delta));
    setWeekOffset(next);
    setSelectedISO(toISODate(addDays(today, next * 7)));
  };

  const setPoli = (value) => {
    const params = new URLSearchParams(searchParams);
    if (value === 'all') params.delete('poli');
    else params.set('poli', value);
    setSearchParams(params, { replace: true });
  };

  const onCallDoctor = getSundayOnCallDoctor(selectedDate);
  const rangeStart = days[0];
  const rangeEnd = days[6];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Jadwal Dokter"
        description="Jadwal praktik seluruh dokter spesialis RSU HKBP Balige dapat dilihat hingga 4 minggu ke depan, sehingga Anda bisa merencanakan konsultasi lebih awal."
        crumbs={[{ label: 'Jadwal Dokter' }]}
      >
        <UpdateTag number={1}>Jadwal 1 minggu ke depan</UpdateTag>
      </PageHeader>

      {/* Filter */}
      <div className="card p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:gap-4">
          <div className="sm:col-span-2 lg:col-span-5">
            <label htmlFor="jadwal-search" className="label-field">Cari dokter</label>
            <div className="relative">
              <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="jadwal-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nama dokter, spesialis, atau poli..."
                className="input-field pl-10"
              />
            </div>
          </div>
          <div className="lg:col-span-4">
            <label htmlFor="jadwal-poli" className="label-field">Poliklinik</label>
            <select id="jadwal-poli" value={poliFilter} onChange={(e) => setPoli(e.target.value)} className="input-field">
              <option value="all">Semua poliklinik ({POLIES.length})</option>
              {POLIES.filter((p) => !p.onCall).map((p) => (
                <option key={p.id} value={p.id}>Poli {p.name}</option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="jadwal-status" className="label-field">Ketersediaan</label>
            <select
              id="jadwal-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
              disabled={view === 'mingguan'}
            >
              <option value="all">Semua status</option>
              {Object.entries(STATUS_TYPES).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Navigasi minggu & mode tampilan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeWeek(-1)}
            disabled={weekOffset === 0}
            aria-label="Minggu sebelumnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <FiChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 px-1">
            <p className="text-sm font-bold text-slate-900">
              {formatShortDate(rangeStart)} – {formatShortDate(rangeEnd)}
            </p>
            <p className="text-[11px] text-slate-400">
              {weekOffset === 0 ? '7 hari ke depan' : `Minggu ke-${weekOffset + 1} dari ${SCHEDULE_WEEKS_AHEAD}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => changeWeek(1)}
            disabled={weekOffset === MAX_OFFSET}
            aria-label="Minggu berikutnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <FiChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 sm:self-auto">
          {[
            { id: 'harian', label: 'Per hari', icon: FiList },
            { id: 'mingguan', label: 'Mingguan', icon: FiGrid },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                view === id ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'harian' ? (
        <>
          <WeekDayStrip
            days={days}
            selected={selectedISO}
            onSelect={setSelectedISO}
            counts={counts}
            todayISO={todayISO}
          />

          <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{formatLongDate(selectedDate)}</h2>
              <p className="text-xs text-slate-500">
                {entries.length} sesi praktik ditemukan
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live · status mengikuti jam saat ini
            </span>
          </div>

          {onCallDoctor && (
            <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-4 text-sm text-violet-800">
              <FiPhoneCall className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <strong>Dinas hari Minggu Bedah Umum (ON CALL):</strong> {onCallDoctor.name}. Pelayanan melalui IGD
                yang buka 24 jam.
              </p>
            </div>
          )}

          <div className="card overflow-hidden">
            <div className="hidden grid-cols-12 gap-4 border-b border-slate-100 px-5 py-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase md:grid">
              <span className="col-span-5">Dokter / Spesialis</span>
              <span className="col-span-4">Poliklinik & jam praktik</span>
              <span className="col-span-3 text-right">Ketersediaan</span>
            </div>
            {entries.length ? (
              <div className="divide-y divide-slate-100">
                {entries.map(({ entry, status }) => (
                  <ScheduleEntryRow key={entry.key} entry={entry} status={status} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FiCalendar}
                title="Tidak ada jadwal yang sesuai"
                description="Coba pilih tanggal lain pada strip di atas, ubah filter poli, atau kosongkan pencarian."
              />
            )}
          </div>
        </>
      ) : (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 px-4 py-3 text-[11px] text-slate-500 sm:px-5">
            <span className="font-bold text-slate-700">Keterangan:</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-brand-100" /> Bisa dipesan (klik)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent-100" /> Kuota penuh</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-200" /> Sesi selesai</span>
            <span className="text-slate-400 md:ml-auto">Geser tabel ke samping di layar kecil →</span>
          </div>
          {matrixDoctors.length ? (
            <WeeklyMatrix doctors={matrixDoctors} days={days} now={now} tickets={tickets} todayISO={todayISO} />
          ) : (
            <EmptyState icon={FiCalendar} title="Tidak ada dokter yang sesuai filter" />
          )}
        </div>
      )}

      <p className="text-center text-[11px] text-slate-400">
        Dokter Anestesi bertugas ON CALL. IGD, pemeriksaan Faal Hemostasis, dan Swab Antigen tersedia 24 jam. Jadwal
        dapat berubah sewaktu-waktu.
      </p>
    </div>
  );
}

export default SchedulePage;
