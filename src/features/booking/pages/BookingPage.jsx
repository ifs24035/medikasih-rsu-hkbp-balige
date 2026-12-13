import { useMemo, useState } from 'react';
import { FiCalendar, FiCheck, FiClock, FiInfo, FiUser } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorAvatar from '../../../components/DoctorAvatar';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import UpdateTag from '../../../components/UpdateTag';
import {
  BOOKING_RANGE_DAYS,
  getDoctorById,
  getPoliById,
  POLIES,
} from '../../../data/hospitalData';
import {
  addDays,
  DAY_NAMES,
  formatLongDate,
  formatShortDate,
  parseISODate,
  relativeDayLabel,
  startOfDay,
  toISODate,
  WEEK_ORDER,
} from '../../../helpers/dateHelper';
import {
  formatHours,
  getDoctorSlotsOnDate,
  getSessionStatus,
} from '../../../helpers/scheduleHelper';
import { showErrorDialog } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import TicketModal from '../../queue/components/TicketModal';
import { asyncCreateTicket } from '../../queue/states/action';
import BookingCalendar from '../components/BookingCalendar';

const BOOKABLE_POLIES = POLIES.filter((p) => !p.onCall);
const PAYMENTS = ['BPJS Kesehatan', 'Asuransi Swasta', 'Umum / Mandiri'];

function StepTitle({ number, title, done, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            done ? 'bg-emerald-500 text-white' : 'bg-brand-500 text-white'
          }`}
        >
          {done ? <FiCheck className="h-4 w-4" /> : number}
        </span>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function BookingPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const now = useNow();
  const today = startOfDay(now);
  const maxDate = addDays(today, BOOKING_RANGE_DAYS);
  const tickets = useSelector((state) => state.tickets);
  const authUser = useSelector((state) => state.authUser);
  const [searchParams] = useSearchParams();

  // ----- Nilai awal dari query string (?poli=, ?dokter=, ?tanggal=) -----
  const paramDoctor = getDoctorById(searchParams.get('dokter'));
  const initialDoctor = paramDoctor && !paramDoctor.onCall ? paramDoctor : null;
  const paramPoli = getPoliById(searchParams.get('poli'));
  const initialPoliId = initialDoctor?.poliId || (paramPoli && !paramPoli.onCall ? paramPoli.id : '');

  const [poliId, setPoliId] = useState(initialPoliId);
  const [doctorId, setDoctorId] = useState(initialDoctor?.id || '');
  const [dateISO, setDateISO] = useState(() => {
    const d = parseISODate(searchParams.get('tanggal'));
    if (!d || !initialDoctor) return '';
    const slots = getDoctorSlotsOnDate(initialDoctor, d);
    const ok = slots.some(
      (slot) => getSessionStatus({ doctor: initialDoctor, slot, date: toISODate(d) }, new Date(), tickets).bookable,
    );
    return ok ? toISODate(d) : '';
  });
  const [slotStart, setSlotStart] = useState('');
  const [payment, setPayment] = useState(
    authUser?.insurance?.startsWith('BPJS') ? 'BPJS Kesehatan' : authUser?.insurance ? 'Asuransi Swasta' : 'Umum / Mandiri',
  );
  const [complaint, setComplaint] = useState('');
  const [agree, setAgree] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  const poli = getPoliById(poliId);
  const doctor = getDoctorById(doctorId);
  const selectedDate = parseISODate(dateISO);

  // Status setiap sesi dokter pada tanggal tertentu
  const getSlotStatuses = (date) =>
    getDoctorSlotsOnDate(doctor, date).map((slot) => ({
      slot,
      status: getSessionStatus({ doctor, slot, date: toISODate(date) }, now, tickets),
    }));

  const getDayInfo = (date) => {
    if (!doctor) return { state: 'closed' };
    const list = getSlotStatuses(date);
    if (!list.length) return { state: 'closed', note: 'Dokter tidak praktik' };
    const bookable = list.find((x) => x.status.bookable);
    if (bookable) return { state: 'available', note: bookable.status.sub };
    if (list.some((x) => x.status.type === 'absent')) return { state: 'full', note: 'Dokter berhalangan' };
    if (list.some((x) => x.status.type === 'full')) return { state: 'full', note: 'Kuota penuh' };
    if (list.some((x) => x.status.type === 'blocked')) return { state: 'finished', note: 'Pendaftaran ditutup' };
    return { state: 'finished', note: 'Sesi sudah berakhir' };
  };

  // Tanggal tersedia terdekat dalam rentang reservasi
  const nearestDates = useMemo(() => {
    if (!doctor) return [];
    const result = [];
    for (let i = 0; i <= BOOKING_RANGE_DAYS && result.length < 6; i += 1) {
      const date = addDays(today, i);
      if (getDayInfo(date).state === 'available') result.push(date);
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, tickets, toISODate(today)]);

  const availableCount = useMemo(() => {
    if (!doctor) return 0;
    let count = 0;
    for (let i = 0; i <= BOOKING_RANGE_DAYS; i += 1) {
      if (getDayInfo(addDays(today, i)).state === 'available') count += 1;
    }
    return count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, tickets, toISODate(today)]);

  const slotOptions = selectedDate && doctor ? getSlotStatuses(selectedDate) : [];
  const activeSlot =
    slotOptions.find((x) => x.slot.start === slotStart && x.status.bookable) ||
    slotOptions.find((x) => x.status.bookable) ||
    null;

  const choosePoli = (id) => {
    setPoliId(id);
    const p = getPoliById(id);
    // Jika poli hanya punya satu dokter, langsung pilihkan
    setDoctorId(p.doctors.length === 1 ? p.doctors[0].id : '');
    setDateISO('');
    setSlotStart('');
  };

  const chooseDoctor = (id) => {
    setDoctorId(id);
    setDateISO('');
    setSlotStart('');
  };

  const chooseDate = (date) => {
    setDateISO(toISODate(date));
    setSlotStart('');
  };

  const canSubmit = doctor && selectedDate && activeSlot && agree;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    const result = dispatch(
      asyncCreateTicket({
        doctorId,
        date: dateISO,
        slotStart: activeSlot.slot.start,
        complaint,
        payment,
      }),
    );
    if (!result.success) {
      showErrorDialog(result.message);
      return;
    }
    setCreatedTicket(result.ticket);
  };

  const steps = [
    { label: 'Poli', done: Boolean(poli) },
    { label: 'Dokter', done: Boolean(doctor) },
    { label: 'Tanggal', done: Boolean(selectedDate && activeSlot) },
    { label: 'Konfirmasi', done: false },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Buat Janji Temu"
        description={`Pilih poli, dokter, dan tanggal kunjungan hingga ${BOOKING_RANGE_DAYS} hari ke depan. Nomor antrean langsung diterbitkan setelah konfirmasi.`}
        crumbs={[{ label: 'Antrean Online', to: '/antrean' }, { label: 'Buat Janji Temu' }]}
      >
        <UpdateTag number={3}>Pilihan tanggal lebih luas</UpdateTag>
      </PageHeader>

      {/* Indikator langkah */}
      <ol className="card grid grid-cols-4 gap-1 p-2 sm:p-3">
        {steps.map((step, i) => (
          <li
            key={step.label}
            className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-center sm:flex-row sm:justify-center sm:gap-2 ${
              step.done ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                step.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {step.done ? <FiCheck className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className="text-[11px] font-semibold sm:text-xs">{step.label}</span>
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Poli */}
          <section className="card p-5 sm:p-6">
            <StepTitle number={1} title="Pilih poliklinik" done={Boolean(poli)} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {BOOKABLE_POLIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choosePoli(p.id)}
                  aria-pressed={poliId === p.id}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    poliId === p.id
                      ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100'
                      : 'border-slate-200 bg-white hover:border-brand-300'
                  }`}
                >
                  <span className="block truncate text-xs font-bold text-slate-900 sm:text-sm">{p.name}</span>
                  <span className="block text-[11px] text-slate-400">{p.doctors.length} dokter</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Dokter */}
          <section className={`card p-5 sm:p-6 ${poli ? '' : 'opacity-60'}`}>
            <StepTitle number={2} title="Pilih dokter" done={Boolean(doctor)} />
            {!poli ? (
              <p className="text-sm text-slate-400">Pilih poliklinik terlebih dahulu.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {poli.doctors.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => chooseDoctor(d.id)}
                    aria-pressed={doctorId === d.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      doctorId === d.id
                        ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100'
                        : 'border-slate-200 bg-white hover:border-brand-300'
                    }`}
                  >
                    <DoctorAvatar name={d.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">{d.name}</span>
                      <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">
                        {WEEK_ORDER.flatMap((day) =>
                          d.schedule.filter((s) => s.day === day).map((s) => `${DAY_NAMES[day]} ${formatHours(s)}`),
                        ).join(' · ')}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 3. Tanggal & sesi */}
          <section className={`card p-5 sm:p-6 ${doctor ? '' : 'opacity-60'}`}>
            <StepTitle number={3} title="Pilih tanggal & sesi kunjungan" done={Boolean(selectedDate && activeSlot)}>
              <span className="chip bg-brand-50 text-brand-600">
                <FiCalendar className="h-3 w-3" /> Rentang {BOOKING_RANGE_DAYS} hari
              </span>
            </StepTitle>

            {!doctor ? (
              <p className="text-sm text-slate-400">Pilih dokter untuk melihat tanggal yang tersedia.</p>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <BookingCalendar
                    key={doctorId}
                    minDate={today}
                    maxDate={maxDate}
                    selected={selectedDate}
                    onSelect={chooseDate}
                    getDayInfo={getDayInfo}
                  />
                </div>
                <div className="space-y-4 xl:col-span-2">
                  <div>
                    <p className="label-field">Tanggal tersedia terdekat</p>
                    {nearestDates.length ? (
                      <div className="flex flex-wrap gap-2">
                        {nearestDates.map((date) => {
                          const iso = toISODate(date);
                          return (
                            <button
                              key={iso}
                              type="button"
                              onClick={() => chooseDate(date)}
                              className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                                iso === dateISO
                                  ? 'border-accent-500 bg-accent-500 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
                              }`}
                            >
                              <span className="block font-bold">{formatShortDate(date)}</span>
                              <span className={`block text-[10px] ${iso === dateISO ? 'text-white/80' : 'text-slate-400'}`}>
                                {relativeDayLabel(date, today)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Belum ada tanggal tersedia dalam {BOOKING_RANGE_DAYS} hari.</p>
                    )}
                    <p className="mt-2 text-[11px] text-slate-400">
                      {availableCount} tanggal dapat dipilih hingga {formatShortDate(maxDate)}.
                    </p>
                  </div>

                  <div>
                    <p className="label-field">Sesi praktik</p>
                    {!selectedDate ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                        Pilih tanggal pada kalender.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {slotOptions.map(({ slot, status }) => {
                          const active = activeSlot?.slot.start === slot.start;
                          return (
                            <button
                              key={slot.start}
                              type="button"
                              disabled={!status.bookable}
                              onClick={() => setSlotStart(slot.start)}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                                active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 bg-white'
                              } disabled:opacity-50`}
                            >
                              <span>
                                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                  <FiClock className="h-4 w-4 text-brand-500" /> {formatHours(status.slot || slot)} WIB
                                </span>
                                <span className="mt-0.5 block text-[11px] text-slate-500">{status.sub}</span>
                              </span>
                              <StatusBadge type={status.type} label={status.label} />
                            </button>
                          );
                        })}
                        {activeSlot && (
                          <div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-brand-500"
                                style={{ width: `${(activeSlot.status.quota.filled / activeSlot.status.quota.quota) * 100}%` }}
                              />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {activeSlot.status.quota.filled} dari {activeSlot.status.quota.quota} kuota terisi
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 4. Data pasien */}
          <section className="card p-5 sm:p-6">
            <StepTitle number={4} title="Data pasien & konfirmasi" done={false} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field" htmlFor="b-name">Nama pasien</label>
                <input id="b-name" value={authUser?.name || ''} readOnly className="input-field bg-slate-50" />
              </div>
              <div>
                <label className="label-field" htmlFor="b-rm">No. rekam medis</label>
                <input id="b-rm" value={authUser?.rm || ''} readOnly className="input-field bg-slate-50" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field" htmlFor="b-pay">Penjamin / cara bayar</label>
                <select id="b-pay" value={payment} onChange={(e) => setPayment(e.target.value)} className="input-field">
                  {PAYMENTS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label-field" htmlFor="b-complaint">Keluhan singkat (opsional)</label>
                <textarea
                  id="b-complaint"
                  rows={3}
                  value={complaint}
                  maxLength={300}
                  onChange={(e) => setComplaint(e.target.value)}
                  placeholder="Contoh: kontrol rutin tekanan darah"
                  className="input-field"
                />
              </div>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-500"
              />
              Data yang saya isi sudah benar dan saya bersedia datang 30 menit sebelum jam praktik.
            </label>
          </section>
        </div>

        {/* Ringkasan */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <div className="card overflow-hidden">
            <div className="bg-brand-500 p-5 text-white">
              <p className="text-[11px] font-semibold tracking-wider text-white/80 uppercase">Ringkasan janji temu</p>
              <p className="mt-1 text-lg font-bold">{poli ? `Poli ${poli.name}` : 'Belum memilih poli'}</p>
            </div>
            <dl className="space-y-3 p-5 text-sm">
              <div className="flex items-start gap-3">
                <FiUser className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] text-slate-400">Dokter</dt>
                  <dd className="font-semibold text-slate-900">{doctor ? doctor.name : '—'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiCalendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] text-slate-400">Tanggal</dt>
                  <dd className="font-semibold text-slate-900">{selectedDate ? formatLongDate(selectedDate) : '—'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiClock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] text-slate-400">Jam praktik</dt>
                  <dd className="font-semibold text-slate-900">{activeSlot ? `${formatHours(activeSlot.slot)} WIB` : '—'}</dd>
                </div>
              </div>
              {activeSlot && (
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  Perkiraan nomor antrean:{' '}
                  <strong className="text-slate-900">
                    {poli.prefix}-{String(activeSlot.status.quota.filled + 1).padStart(3, '0')}
                  </strong>
                </div>
              )}
            </dl>
            <div className="border-t border-slate-100 p-5">
              <button type="submit" disabled={!canSubmit} className="btn-primary w-full py-3">
                Konfirmasi & Ambil Nomor Antrean
              </button>
              {!canSubmit && (
                <p className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-400">
                  <FiInfo className="mt-0.5 h-3 w-3 shrink-0" />
                  Lengkapi pilihan poli, dokter, tanggal, lalu centang persetujuan.
                </p>
              )}
            </div>
          </div>
        </aside>
      </form>

      {createdTicket && (
        <TicketModal
          ticket={createdTicket}
          title="Janji Temu Berhasil"
          onClose={() => {
            setCreatedTicket(null);
            navigate('/antrean');
          }}
        />
      )}
    </div>
  );
}

export default BookingPage;
