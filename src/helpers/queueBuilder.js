// =====================================================================
// Penyusun daftar antrean sebuah sesi praktik untuk panel admin.
// Menggabungkan tiket online nyata (dari browser ini) dengan pendaftar
// simulasi (mewakili pasien yang mendaftar lewat loket/perangkat lain).
// =====================================================================
import { getPoliById } from '../data/hospitalData';
import { getQueueControl, getSessionMarks } from './adminConfig';
import { parseISODate, toISODate } from './dateHelper';
import {
  countBookings,
  formatQueueNumber,
  getDoctorSlotsOnDate,
  getQuotaInfo,
  getServingNumber,
  getEffectiveSlot,
  hashString,
  slotEndMinutes,
} from './scheduleHelper';
import { getOverride } from './adminConfig';

const FIRST_NAMES = [
  'Rosmawati', 'Togar', 'Lamtiur', 'Hotman', 'Rinto', 'Dameria', 'Sahat', 'Lenny', 'Parulian', 'Marudut',
  'Nurhayati', 'Bonar', 'Tiurma', 'Jonggi', 'Ruth', 'Daniel', 'Maria', 'Samuel', 'Ester', 'Yohana',
  'Hendrik', 'Mangasi', 'Romauli', 'Pardamean', 'Sondang', 'Benget', 'Rotua', 'Agustina', 'Fernando', 'Kristina',
];
const MARGA = [
  'Siahaan', 'Simanjuntak', 'Hutapea', 'Sitorus', 'Pardede', 'Manurung', 'Sirait', 'Tampubolon', 'Napitupulu',
  'Marpaung', 'Siregar', 'Panjaitan', 'Hutagalung', 'Nainggolan', 'Butarbutar', 'Situmorang', 'Silalahi', 'Sianipar',
];
const PAYMENTS = ['BPJS Kesehatan', 'BPJS Kesehatan', 'BPJS Kesehatan', 'Umum / Mandiri', 'Asuransi Swasta'];
const SOURCES = ['Loket pendaftaran', 'Aplikasi (perangkat lain)', 'Loket pendaftaran', 'Telepon / WhatsApp'];

const pick = (list, seed) => list[Math.floor(seed * list.length) % list.length];

const simulatedPatient = (doctorId, dateISO, n) => {
  const s1 = hashString(`${doctorId}|${dateISO}|${n}|a`);
  const s2 = hashString(`${doctorId}|${dateISO}|${n}|b`);
  const s3 = hashString(`${doctorId}|${dateISO}|${n}|c`);
  const rmNum = String(Math.floor(s3 * 899999) + 100000);
  return {
    name: `${pick(FIRST_NAMES, s1)} ${pick(MARGA, s2)}`,
    rm: `${rmNum.slice(0, 2)}-${rmNum.slice(2, 4)}-${rmNum.slice(4)}`,
    payment: pick(PAYMENTS, s3),
    channel: pick(SOURCES, s2 * 0.7 + s1 * 0.3),
  };
};

export const ENTRY_STATUS = {
  waiting: { label: 'Menunggu', type: 'upcoming' },
  called: { label: 'Dipanggil', type: 'ongoing' },
  served: { label: 'Selesai', type: 'served' },
  noshow: { label: 'Tidak hadir', type: 'noshow' },
  cancelled: { label: 'Dibatalkan', type: 'cancelled' },
};

// now (opsional): jika diisi dan petugas belum mengambil alih antrean, status pendaftar
// simulasi mengikuti perkiraan waktu (yang sudah lewat dianggap selesai dilayani).
export const buildSessionQueue = ({ doctor, dateISO, tickets, today, now = null }) => {
  const poli = getPoliById(doctor.poliId);
  const own = (tickets || []).filter((t) => t.doctorId === doctor.id && t.date === dateISO);
  const live = own.filter((t) => t.status !== 'cancelled');
  const quota = getQuotaInfo(doctor.id, dateISO, today, countBookings(tickets, doctor.id, dateISO));
  const marks = getSessionMarks(doctor.id, dateISO);
  const control = getQueueControl(doctor.id, dateISO);
  const taken = new Set(live.map((t) => t.queueNo));

  const entries = live.map((t) => ({
    key: t.id,
    ticketId: t.id,
    queueNo: t.queueNo,
    number: t.number,
    name: t.patientName,
    rm: t.rm,
    payment: t.payment,
    complaint: t.complaint,
    channel: t.source === 'loket' ? 'Loket (admin)' : 'Antrean online',
    simulated: false,
    status: { active: 'waiting', served: 'served', noshow: 'noshow' }[t.status] || 'waiting',
  }));

  let added = 0;
  for (let n = 1; added < quota.base && n <= 200; n += 1) {
    if (!taken.has(n)) {
      const p = simulatedPatient(doctor.id, dateISO, n);
      entries.push({
        key: `sim-${n}`,
        queueNo: n,
        number: formatQueueNumber(poli.prefix, n),
        ...p,
        complaint: '',
        simulated: true,
        status: marks[n] || 'waiting',
      });
      added += 1;
    }
  }

  entries.sort((a, b) => a.queueNo - b.queueNo);

  let autoServing = null;
  if (now && !control?.serving) {
    const todayISO = toISODate(now);
    const slot = getDoctorSlotsOnDate(doctor, parseISODate(dateISO))[0];
    const override = getOverride(doctor.id, dateISO);
    if (slot && override?.status !== 'absent') {
      const ended = dateISO < todayISO
        || (dateISO === todayISO && now.getHours() * 60 + now.getMinutes() >= slotEndMinutes(getEffectiveSlot(slot, override)));
      autoServing = ended ? Infinity : dateISO === todayISO ? getServingNumber(doctor.id, dateISO, slot, now, quota.filled) : null;
      if (autoServing) {
        entries.forEach((e) => {
          if (e.simulated && e.status === 'waiting' && e.queueNo < autoServing) e.status = 'served';
        });
      }
    }
  }

  if (control?.serving) {
    entries.forEach((e) => {
      if (e.queueNo === control.serving && e.status === 'waiting') e.status = 'called';
    });
  }

  const cancelled = own
    .filter((t) => t.status === 'cancelled')
    .map((t) => ({
      key: t.id,
      ticketId: t.id,
      queueNo: t.queueNo,
      number: t.number,
      name: t.patientName,
      rm: t.rm,
      payment: t.payment,
      complaint: t.complaint,
      channel: t.cancelledBy === 'admin' ? `Dibatalkan petugas: ${t.cancelReason}` : 'Dibatalkan pasien',
      simulated: false,
      status: 'cancelled',
    }));

  const count = (st) => entries.filter((e) => e.status === st).length;
  return {
    poli,
    quota,
    control,
    autoServing: Number.isFinite(autoServing) ? autoServing : null,
    entries,
    cancelled,
    stats: {
      total: entries.length,
      waiting: count('waiting'),
      called: count('called'),
      served: count('served'),
      noshow: count('noshow'),
      online: live.length,
    },
  };
};
