import { DOCTORS, getDoctorById, getPoliById, POLIES } from '../data/hospitalData';
import {
  getMinutesPerPatient,
  getOverride,
  getQueueControl,
  getSessionQuota,
} from './adminConfig';
import {
  diffInDays,
  formatTime,
  minutesOfDay,
  startOfDay,
  timeToMinutes,
  toISODate,
  WEEK_ORDER,
  weekOfMonth,
} from './dateHelper';

// Sesi "s.d. selesai" diasumsikan berlangsung 3 jam untuk keperluan status
const OPEN_END_DURATION = 180;

const shiftTime = (time, minutes) => {
  if (!time || !minutes) return time;
  const total = timeToMinutes(time) + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// Jam praktik efektif setelah memperhitungkan keterlambatan dokter (diatur admin)
export const getEffectiveSlot = (slot, override) => {
  const delay = override?.status === 'late' ? Number(override.delay) || 0 : 0;
  if (!delay) return slot;
  return { ...slot, start: shiftTime(slot.start, delay), end: slot.end ? shiftTime(slot.end, delay) : null, delay };
};

export const formatHours = (slot) =>
  `${formatTime(slot.start)} – ${slot.end ? formatTime(slot.end) : 'selesai'}`;

export const slotStartMinutes = (slot) => timeToMinutes(slot.start);

export const slotEndMinutes = (slot) =>
  slot.end ? timeToMinutes(slot.end) : timeToMinutes(slot.start) + OPEN_END_DURATION;

export const getDoctorSlotsOnDate = (doctor, date) =>
  (doctor?.schedule || []).filter((slot) => slot.day === date.getDay());

export const doctorPracticesOn = (doctor, date) =>
  getDoctorSlotsOnDate(doctor, date).length > 0;

// Semua jadwal praktik pada sebuah tanggal, diurutkan berdasarkan jam mulai
export const getScheduleForDate = (date, { poliId = 'all' } = {}) =>
  DOCTORS.filter((doctor) => poliId === 'all' || doctor.poliId === poliId)
    .flatMap((doctor) =>
      getDoctorSlotsOnDate(doctor, date).map((slot) => ({
        key: `${doctor.id}-${toISODate(date)}-${slot.start}`,
        doctor,
        poli: getPoliById(doctor.poliId),
        slot,
        date: toISODate(date),
      })),
    )
    .sort(
      (a, b) =>
        slotStartMinutes(a.slot) - slotStartMinutes(b.slot) ||
        a.poli.name.localeCompare(b.poli.name),
    );

// ===== Simulasi kuota (deterministik agar konsisten di setiap render) =====
const hashString = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
};

export const countBookings = (tickets, doctorId, dateISO) =>
  (tickets || []).filter(
    (t) => t.doctorId === doctorId && t.date === dateISO && t.status !== 'cancelled',
  ).length;

export { hashString };

export const getQuotaInfo = (doctorId, dateISO, today, bookedCount = 0) => {
  const [y, m, d] = dateISO.split('-').map(Number);
  const quota = getSessionQuota(doctorId, dateISO);
  const daysAhead = Math.max(0, diffInDays(new Date(y, m - 1, d), today));
  // Semakin dekat tanggalnya, semakin banyak kuota yang sudah terisi (simulasi pendaftar lain)
  const factor = Math.max(0.12, 1 - daysAhead / 16);
  const base = Math.min(quota, Math.floor(hashString(`${doctorId}|${dateISO}`) * 20 * 1.2 * factor));
  const filled = Math.min(quota, base + bookedCount);
  return {
    quota,
    filled,
    base,
    remaining: Math.max(0, quota - filled),
    isFull: filled >= quota,
  };
};

// ===== Status ketersediaan sebuah sesi praktik =====
export const STATUS_TYPES = {
  available: { label: 'Tersedia', tone: 'blue' },
  ongoing: { label: 'Sedang praktik', tone: 'green' },
  upcoming: { label: 'Belum dimulai', tone: 'amber' },
  full: { label: 'Kuota penuh', tone: 'red' },
  finished: { label: 'Praktik selesai', tone: 'slate' },
  late: { label: 'Dokter terlambat', tone: 'amber' },
  blocked: { label: 'Pendaftaran ditutup', tone: 'slate' },
  absent: { label: 'Dokter berhalangan', tone: 'red' },
};

export const getSessionStatus = (entry, now, tickets = []) => {
  const today = startOfDay(now);
  const [y, m, d] = entry.date.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const diff = diffInDays(date, today);
  const quota = getQuotaInfo(
    entry.doctor.id,
    entry.date,
    today,
    countBookings(tickets, entry.doctor.id, entry.date),
  );

  const override = getOverride(entry.doctor.id, entry.date);
  const slot = getEffectiveSlot(entry.slot, override);

  const result = (type, sub, label) => ({
    type,
    label: label || STATUS_TYPES[type].label,
    sub,
    quota,
    override,
    slot,
    bookable: ['available', 'ongoing', 'upcoming', 'late'].includes(type),
  });

  if (diff < 0) return result('finished', 'Tanggal sudah lewat');
  if (override?.status === 'absent') {
    return result('absent', override.note || 'Praktik ditiadakan, silakan pilih jadwal lain');
  }

  if (diff === 0) {
    const nowMin = minutesOfDay(now);
    if (nowMin >= slotEndMinutes(slot)) {
      return result('finished', 'Sesi hari ini telah berakhir');
    }
    if (override?.status === 'closed') {
      return result('blocked', override.note || 'Pendaftaran online ditutup petugas');
    }
    if (quota.isFull) return result('full', 'Pendaftaran ditutup');
    if (slot.delay && nowMin < slotStartMinutes(slot)) {
      return result('late', `Mulai ± pukul ${formatTime(slot.start)}`, `Terlambat ±${slot.delay} mnt`);
    }
    if (nowMin >= slotStartMinutes(slot)) {
      return result('ongoing', `Sisa ${quota.remaining} kuota`);
    }
    return result('upcoming', `Mulai pukul ${formatTime(slot.start)}`);
  }

  if (override?.status === 'closed') {
    return result('blocked', override.note || 'Pendaftaran online ditutup petugas');
  }
  if (quota.isFull) return result('full', 'Pilih tanggal lain');
  if (slot.delay) {
    return result('late', `Mulai ± pukul ${formatTime(slot.start)} · sisa ${quota.remaining} kuota`, `Terlambat ±${slot.delay} mnt`);
  }
  return result('available', `Sisa ${quota.remaining} dari ${quota.quota} kuota`);
};

// ===== Jam operasional poli per hari (gabungan seluruh dokter) =====
export const getPoliDayHours = (poli, day) => {
  const slots = poli.doctors.flatMap((doc) => doc.schedule.filter((s) => s.day === day));
  if (!slots.length) return null;
  const start = slots.reduce((min, s) => (s.start < min ? s.start : min), slots[0].start);
  const hasOpenEnd = slots.some((s) => !s.end);
  const latestEnd = slots
    .filter((s) => s.end)
    .reduce((max, s) => (s.end > max ? s.end : max), '00:00');
  const end = hasOpenEnd ? null : latestEnd;
  return {
    start,
    end,
    label: formatHours({ start, end }),
    doctorCount: new Set(
      poli.doctors.filter((doc) => doc.schedule.some((s) => s.day === day)).map((d) => d.id),
    ).size,
  };
};

export const getPoliWeeklyHours = (poli) =>
  WEEK_ORDER.map((day) => ({ day, hours: getPoliDayHours(poli, day) }));

export const getPoliPracticeDays = (poli) =>
  WEEK_ORDER.filter((day) => getPoliDayHours(poli, day));

// Status poli saat ini (buka / akan buka / tutup hari ini)
export const getPoliStatusNow = (poli, now) => {
  if (poli.onCall) {
    return { type: 'oncall', label: 'ON CALL', sub: 'Bertugas sesuai kebutuhan tindakan' };
  }
  const nowMin = minutesOfDay(now);
  const all = getScheduleForDate(now, { poliId: poli.id }).map((e) => {
    const override = getOverride(e.doctor.id, e.date);
    return { ...e, override, slot: getEffectiveSlot(e.slot, override), baseSlot: e.slot };
  });
  const entries = all.filter((e) => e.override?.status !== 'absent');
  const ongoing = entries.find(
    (e) => nowMin >= slotStartMinutes(e.slot) && nowMin < slotEndMinutes(e.slot),
  );
  if (ongoing) {
    return {
      type: 'open',
      label: 'Sedang buka',
      sub: `${ongoing.doctor.name} · ${formatHours(ongoing.slot)}`,
      entry: ongoing,
    };
  }
  const next = entries.find((e) => nowMin < slotStartMinutes(e.slot));
  if (next) {
    return {
      type: 'later',
      label: `Buka ${formatTime(next.slot.start)}`,
      sub: next.slot.delay ? `${next.doctor.name} · terlambat ±${next.slot.delay} mnt` : `${next.doctor.name}`,
      entry: next,
    };
  }
  if (all.length && !entries.length) {
    return {
      type: 'absent',
      label: 'Dokter berhalangan',
      sub: all[0].override.note || getNextPracticeLabel(poli, now),
    };
  }
  return {
    type: 'closed',
    label: entries.length ? 'Sudah tutup' : 'Libur hari ini',
    sub: getNextPracticeLabel(poli, now),
  };
};

export const getNextPracticeLabel = (poli, now) => {
  for (let i = 1; i <= 7; i += 1) {
    const date = new Date(startOfDay(now));
    date.setDate(date.getDate() + i);
    const hours = getPoliDayHours(poli, date.getDay());
    if (hours) {
      const dayName = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][
        date.getDay()
      ];
      return `Praktik berikutnya ${i === 1 ? 'besok' : dayName}, ${hours.label}`;
    }
  }
  return 'Belum ada jadwal praktik';
};

// Dokter bedah umum yang bertugas ON CALL pada hari Minggu
export const getSundayOnCallDoctor = (date) => {
  if (date.getDay() !== 0) return null;
  const poli = getPoliById('bedah-umum');
  const doctorId = poli.sundayOnCall[weekOfMonth(date)];
  return doctorId ? getDoctorById(doctorId) : null;
};

// ===== Progres antrean untuk tiket pasien =====
// Jika petugas sudah mengelola antrean (memanggil nomor) dari panel admin,
// nomor yang dilayani mengikuti panel admin. Jika belum, dipakai simulasi waktu.
export const getQueueProgress = (ticket, now) => {
  const today = startOfDay(now);
  const [y, m, d] = ticket.date.split('-').map(Number);
  const diff = diffInDays(new Date(y, m - 1, d), today);
  const override = getOverride(ticket.doctorId, ticket.date);
  const slot = getEffectiveSlot({ start: ticket.start, end: ticket.end }, override);
  const myNumber = ticket.queueNo;
  const perPatient = getMinutesPerPatient();

  if (ticket.status === 'cancelled') {
    return { phase: 'cancelled', serving: null, ahead: null, wait: null };
  }
  if (ticket.status === 'served') return { phase: 'served', serving: null, ahead: 0, wait: 0 };
  if (ticket.status === 'noshow') return { phase: 'noshow', serving: null, ahead: 0, wait: 0 };
  if (override?.status === 'absent' && diff >= 0) {
    return { phase: 'absent', serving: null, ahead: null, wait: null, daysLeft: diff, note: override.note };
  }
  if (diff > 0) {
    return { phase: 'scheduled', serving: null, ahead: myNumber - 1, wait: null, daysLeft: diff };
  }
  if (diff < 0) return { phase: 'done', serving: null, ahead: 0, wait: 0 };

  const control = getQueueControl(ticket.doctorId, ticket.date);
  if (control?.serving) {
    const serving = control.serving;
    if (serving === myNumber) return { phase: 'called', serving, ahead: 0, wait: 0, live: true };
    if (serving > myNumber) return { phase: 'passed', serving, ahead: 0, wait: 0, live: true };
    const ahead = myNumber - serving - 1;
    return { phase: 'ongoing', serving, ahead, wait: (ahead + 1) * perPatient, live: true };
  }

  const nowMin = minutesOfDay(now);
  const start = slotStartMinutes(slot);
  const end = slotEndMinutes(slot);
  if (nowMin < start) {
    return {
      phase: 'waiting',
      serving: 0,
      ahead: myNumber - 1,
      wait: start - nowMin + (myNumber - 1) * perPatient,
      delay: slot.delay,
    };
  }
  if (nowMin >= end) return { phase: 'done', serving: myNumber, ahead: 0, wait: 0 };

  const serving = Math.max(1, Math.floor((nowMin - start) / perPatient) + 1);
  if (serving >= myNumber) {
    return { phase: serving === myNumber ? 'called' : 'passed', serving, ahead: 0, wait: 0 };
  }
  const ahead = myNumber - serving - 1;
  return { phase: 'ongoing', serving, ahead, wait: (ahead + 1) * perPatient };
};

// Nomor yang sedang dilayani pada sebuah sesi hari ini (panel admin atau simulasi)
export const getServingNumber = (doctorId, dateISO, slot, now, filled) => {
  const override = getOverride(doctorId, dateISO);
  if (override?.status === 'absent') return null;
  const control = getQueueControl(doctorId, dateISO);
  if (control?.serving) return control.serving;
  const effective = getEffectiveSlot(slot, override);
  const nowMin = minutesOfDay(now);
  if (nowMin < slotStartMinutes(effective) || nowMin >= slotEndMinutes(effective)) return null;
  const n = Math.floor((nowMin - slotStartMinutes(effective)) / getMinutesPerPatient()) + 1;
  return Math.max(1, Math.min(n, Math.max(1, filled)));
};

export const formatQueueNumber = (prefix, number) =>
  `${prefix}-${String(number).padStart(3, '0')}`;

export const TOTAL_DOCTORS = DOCTORS.length;
export const TOTAL_POLIES = POLIES.length;
