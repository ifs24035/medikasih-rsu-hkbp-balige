import { getPoliById, getDoctorById } from '../../../data/hospitalData';
import { parseISODate, startOfDay } from '../../../helpers/dateHelper';
import {
  countBookings,
  formatQueueNumber,
  getDoctorSlotsOnDate,
  getQuotaInfo,
  getSessionStatus,
} from '../../../helpers/scheduleHelper';
import { getLocal, setLocal, STORAGE_KEYS } from '../../../helpers/storageHelper';

export const ActionType = {
  SET_TICKETS: 'queue/SET_TICKETS',
  SET_READ_NOTIFICATIONS: 'queue/SET_READ_NOTIFICATIONS',
};

export const setTicketsActionCreator = (tickets) => ({
  type: ActionType.SET_TICKETS,
  payload: { tickets },
});

export const setReadNotificationsActionCreator = (ids) => ({
  type: ActionType.SET_READ_NOTIFICATIONS,
  payload: { ids },
});

export const loadTickets = () => {
  const stored = getLocal(STORAGE_KEYS.tickets, []);
  return Array.isArray(stored) ? stored : [];
};

export const loadReadNotifications = () => {
  const stored = getLocal(STORAGE_KEYS.readNotifications, []);
  return Array.isArray(stored) ? stored : [];
};

const saveTickets = (dispatch, tickets) => {
  setLocal(STORAGE_KEYS.tickets, tickets);
  dispatch(setTicketsActionCreator(tickets));
};

const randomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

// Membuat janji temu & nomor antrean baru
export const asyncCreateTicket =
  ({ doctorId, date, slotStart, complaint, payment, patientName }) =>
  (dispatch, getState) => {
    const { authUser, tickets } = getState();
    if (!authUser) return { success: false, message: 'Silakan masuk terlebih dahulu.' };

    const doctor = getDoctorById(doctorId);
    const poli = doctor && getPoliById(doctor.poliId);
    const dateObj = parseISODate(date);
    const slot =
      doctor && dateObj && getDoctorSlotsOnDate(doctor, dateObj).find((s) => s.start === slotStart);
    if (!doctor || !slot) {
      return { success: false, message: 'Jadwal dokter yang dipilih tidak ditemukan.' };
    }

    const now = new Date();
    const status = getSessionStatus(
      { doctor, slot, date, poli },
      now,
      tickets,
    );
    if (!status.bookable) {
      return { success: false, message: `Sesi tidak dapat dipesan: ${status.label}.` };
    }

    const duplicate = tickets.find(
      (t) =>
        t.ownerRm === authUser.rm &&
        t.status === 'active' &&
        t.doctorId === doctorId &&
        t.date === date,
    );
    if (duplicate) {
      return {
        success: false,
        message: `Anda sudah memiliki antrean ${duplicate.number} untuk dokter & tanggal ini.`,
      };
    }

    const booked = countBookings(tickets, doctorId, date);
    const quota = getQuotaInfo(doctorId, date, startOfDay(now), booked);
    const queueNo = quota.filled + 1;

    const ticket = {
      id: `tkt-${Date.now()}`,
      code: randomCode(),
      ownerRm: authUser.rm,
      patientName: patientName || authUser.name,
      rm: authUser.rm,
      poliId: poli.id,
      poliName: poli.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      date,
      start: slot.start,
      end: slot.end,
      queueNo,
      number: formatQueueNumber(poli.prefix, queueNo),
      complaint: complaint || '',
      payment: payment || authUser.insurance || 'Umum / Mandiri',
      status: 'active',
      createdAt: now.toISOString(),
    };

    saveTickets(dispatch, [ticket, ...tickets]);
    return { success: true, message: 'Janji temu berhasil dibuat.', ticket };
  };

export const asyncCancelTicket = (id) => (dispatch, getState) => {
  const { tickets } = getState();
  const next = tickets.map((t) =>
    t.id === id ? { ...t, status: 'cancelled', cancelledAt: new Date().toISOString() } : t,
  );
  saveTickets(dispatch, next);
  return { success: true, message: 'Janji temu telah dibatalkan.' };
};

// ===== Aksi oleh admin/petugas =====
// Pendaftaran pasien di loket (walk-in) langsung ke antrean sesi tertentu
export const asyncAdminCreateTicket =
  ({ doctorId, date, patientName, rm, payment, complaint, ownerRm }) =>
  (dispatch, getState) => {
    const { tickets } = getState();
    const doctor = getDoctorById(doctorId);
    const poli = doctor && getPoliById(doctor.poliId);
    const dateObj = parseISODate(date);
    const slot = doctor && dateObj && getDoctorSlotsOnDate(doctor, dateObj)[0];
    if (!doctor || !slot) return { success: false, message: 'Sesi praktik tidak ditemukan.' };
    if (!patientName?.trim()) return { success: false, message: 'Nama pasien wajib diisi.' };
    const now = new Date();
    const booked = countBookings(tickets, doctorId, date);
    const quota = getQuotaInfo(doctorId, date, startOfDay(now), booked);
    if (quota.isFull) return { success: false, message: 'Kuota sesi ini sudah penuh. Tambah kuota di menu Jadwal & Status.' };
    const queueNo = quota.filled + 1;
    const ticket = {
      id: `tkt-${Date.now()}`,
      code: randomCode(),
      ownerRm: ownerRm || `LOKET-${Date.now()}`,
      patientName: patientName.trim(),
      rm: rm?.trim() || 'Pasien baru (loket)',
      poliId: poli.id,
      poliName: poli.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      date,
      start: slot.start,
      end: slot.end,
      queueNo,
      number: formatQueueNumber(poli.prefix, queueNo),
      complaint: complaint || '',
      payment: payment || 'Umum / Mandiri',
      status: 'active',
      source: 'loket',
      createdAt: now.toISOString(),
    };
    saveTickets(dispatch, [ticket, ...tickets]);
    return { success: true, message: `Pasien didaftarkan dengan nomor ${ticket.number}.`, ticket };
  };

export const asyncAdminCancelTicket = (id, reason) => (dispatch, getState) => {
  const { tickets } = getState();
  const next = tickets.map((t) =>
    t.id === id
      ? { ...t, status: 'cancelled', cancelledBy: 'admin', cancelReason: reason || 'Dibatalkan oleh petugas', cancelledAt: new Date().toISOString() }
      : t,
  );
  saveTickets(dispatch, next);
  return { success: true, message: 'Janji temu pasien dibatalkan.' };
};

export const asyncMarkNotificationsRead = (ids) => (dispatch, getState) => {
  const merged = Array.from(new Set([...getState().readNotifications, ...ids]));
  setLocal(STORAGE_KEYS.readNotifications, merged);
  dispatch(setReadNotificationsActionCreator(merged));
};
