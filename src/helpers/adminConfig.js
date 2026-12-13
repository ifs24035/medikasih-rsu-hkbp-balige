// =====================================================================
// Konfigurasi yang dikelola admin (disimpan di localStorage browser).
// Modul ini menyimpan salinan di memori agar helper jadwal yang bersifat
// "pure" tetap bisa membaca pengaturan admin tanpa mengubah signature-nya.
// =====================================================================
import { MINUTES_PER_PATIENT, SESSION_QUOTA } from '../data/hospitalData';
import { getLocal, setLocal, STORAGE_KEYS } from './storageHelper';

export const SESSION_STATUS_OPTIONS = [
  { id: 'normal', label: 'Normal', desc: 'Praktik sesuai jadwal' },
  { id: 'late', label: 'Dokter terlambat', desc: 'Jam mulai bergeser, pendaftaran tetap dibuka' },
  { id: 'closed', label: 'Pendaftaran ditutup', desc: 'Praktik berjalan, antrean online tidak menerima pasien baru' },
  { id: 'absent', label: 'Dokter berhalangan', desc: 'Praktik ditiadakan, pasien diminta menjadwalkan ulang' },
];

export const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'ann-default-1',
    title: 'Datang 30 menit sebelum jam praktik',
    message: 'Mohon konfirmasi kehadiran di loket poli dengan menunjukkan tiket antrean dan kartu penjamin (BPJS/asuransi).',
    level: 'info',
    active: true,
    until: '',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

export const DEFAULT_CONFIG = {
  sessionQuota: SESSION_QUOTA,
  minutesPerPatient: MINUTES_PER_PATIENT,
  voiceCall: true,
  overrides: {}, // { 'doctorId|YYYY-MM-DD': { status, delay, quota, note, updatedAt } }
  queues: {}, // { 'doctorId|YYYY-MM-DD': { serving, calledAt } }
  marks: {}, // { 'doctorId|YYYY-MM-DD': { [queueNo]: 'served' | 'noshow' } } untuk antrean simulasi
  announcements: DEFAULT_ANNOUNCEMENTS,
  activity: [], // log aktivitas admin terbaru
};

const merge = (stored) => ({
  ...DEFAULT_CONFIG,
  ...(stored && typeof stored === 'object' ? stored : {}),
});

let cache = null;

export const loadAdminConfig = () => {
  cache = merge(getLocal(STORAGE_KEYS.adminConfig, null));
  return cache;
};

export const getAdminConfig = () => cache || loadAdminConfig();

export const saveAdminConfig = (config) => {
  cache = merge(config);
  setLocal(STORAGE_KEYS.adminConfig, cache);
  return cache;
};

export const resetAdminConfig = () => {
  setLocal(STORAGE_KEYS.adminConfig, null);
  cache = merge(null);
  return cache;
};

export const sessionKey = (doctorId, dateISO) => `${doctorId}|${dateISO}`;

export const getOverride = (doctorId, dateISO) => {
  const override = getAdminConfig().overrides[sessionKey(doctorId, dateISO)];
  return override && override.status && override.status !== 'normal' ? override : null;
};

export const getSessionQuota = (doctorId, dateISO) => {
  const override = getAdminConfig().overrides[sessionKey(doctorId, dateISO)];
  return Number(override?.quota) || Number(getAdminConfig().sessionQuota) || SESSION_QUOTA;
};

export const getMinutesPerPatient = () =>
  Number(getAdminConfig().minutesPerPatient) || MINUTES_PER_PATIENT;

export const getQueueControl = (doctorId, dateISO) =>
  getAdminConfig().queues[sessionKey(doctorId, dateISO)] || null;

export const getSessionMarks = (doctorId, dateISO) =>
  getAdminConfig().marks[sessionKey(doctorId, dateISO)] || {};

// Pengumuman yang masih berlaku untuk ditampilkan ke pasien
export const getActiveAnnouncements = (config, todayISO) =>
  (config.announcements || [])
    .filter((a) => a.active && (!a.until || a.until >= todayISO))
    .sort((a, b) => (b.level === 'penting') - (a.level === 'penting') || b.createdAt.localeCompare(a.createdAt));
