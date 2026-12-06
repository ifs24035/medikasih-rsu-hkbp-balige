import {
  DOCTORS,
  getDoctorById,
  getPoliById,
  MINUTES_PER_PATIENT,
  POLIES,
  SESSION_QUOTA,
} from '../data/hospitalData';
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

export const getQuotaInfo = (doctorId, dateISO, today, bookedCount = 0) => {
  const [y, m, d] = dateISO.split('-').map(Number);
  const daysAhead = Math.max(0, diffInDays(new Date(y, m - 1, d), today));
  // Semakin dekat tanggalnya, semakin banyak kuota yang sudah terisi
  const factor = Math.max(0.12, 1 - daysAhead / 16);
  const base = Math.floor(hashString(`${doctorId}|${dateISO}`) * SESSION_QUOTA * 1.2 * factor);
  const filled = Math.min(SESSION_QUOTA, base + bookedCount);
  return {
    quota: SESSION_QUOTA,
    filled,
    base: Math.min(SESSION_QUOTA, base),
    remaining: SESSION_QUOTA - filled,
    isFull: filled >= SESSION_QUOTA,
  };
};

// ===== Status ketersediaan sebuah sesi praktik =====
export const STATUS_TYPES = {
  available: { label: 'Tersedia', tone: 'blue' },
  ongoing: { label: 'Sedang praktik', tone: 'green' },
  upcoming: { label: 'Belum dimulai', tone: 'amber' },
  full: { label: 'Kuota penuh', tone: 'red' },
  finished: { label: 'Praktik selesai', tone: 'slate' },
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

  const result = (type, sub) => ({
    type,
    label: STATUS_TYPES[type].label,
    sub,
    quota,
    bookable: ['available', 'ongoing', 'upcoming'].includes(type),
  });

  if (diff < 0) return result('finished', 'Tanggal sudah lewat');

  if (diff === 0) {
    const nowMin = minutesOfDay(now);
    if (nowMin >= slotEndMinutes(entry.slot)) {
      return result('finished', 'Sesi hari ini telah berakhir');
    }
    if (quota.isFull) return result('full', 'Pendaftaran ditutup');
    if (nowMin >= slotStartMinutes(entry.slot)) {
      return result('ongoing', `Sisa ${quota.remaining} kuota`);
    }
    return result('upcoming', `Mulai pukul ${formatTime(entry.slot.start)}`);
  }

  if (quota.isFull) return result('full', 'Pilih tanggal lain');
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
  const entries = getScheduleForDate(now, { poliId: poli.id });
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
      sub: `${next.doctor.name}`,
      entry: next,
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

// ===== Simulasi antrean berjalan untuk tiket =====
export const getQueueProgress = (ticket, now) => {
  const today = startOfDay(now);
  const [y, m, d] = ticket.date.split('-').map(Number);
  const diff = diffInDays(new Date(y, m - 1, d), today);
  const slot = { start: ticket.start, end: ticket.end };
  const myNumber = ticket.queueNo;

  if (ticket.status === 'cancelled') {
    return { phase: 'cancelled', serving: null, ahead: null, wait: null };
  }
  if (diff > 0) {
    return { phase: 'scheduled', serving: null, ahead: myNumber - 1, wait: null, daysLeft: diff };
  }
  if (diff < 0) return { phase: 'done', serving: null, ahead: 0, wait: 0 };

  const nowMin = minutesOfDay(now);
  const start = slotStartMinutes(slot);
  const end = slotEndMinutes(slot);
  if (nowMin < start) {
    return {
      phase: 'waiting',
      serving: 0,
      ahead: myNumber - 1,
      wait: start - nowMin + (myNumber - 1) * MINUTES_PER_PATIENT,
    };
  }
  if (nowMin >= end) return { phase: 'done', serving: myNumber, ahead: 0, wait: 0 };

  const serving = Math.max(1, Math.floor((nowMin - start) / MINUTES_PER_PATIENT) + 1);
  if (serving >= myNumber) {
    return { phase: serving === myNumber ? 'called' : 'passed', serving, ahead: 0, wait: 0 };
  }
  const ahead = myNumber - serving - 1;
  return { phase: 'ongoing', serving, ahead, wait: (ahead + 1) * MINUTES_PER_PATIENT };
};

export const formatQueueNumber = (prefix, number) =>
  `${prefix}-${String(number).padStart(3, '0')}`;

export const TOTAL_DOCTORS = DOCTORS.length;
export const TOTAL_POLIES = POLIES.length;
