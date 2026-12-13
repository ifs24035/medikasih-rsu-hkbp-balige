import { getDoctorById, getPoliById } from '../data/hospitalData';
import { getAdminConfig, resetAdminConfig, saveAdminConfig, sessionKey } from './adminConfig';
import { buildSessionQueue } from './queueBuilder';
import { getQueueProgress, getQuotaInfo, getSessionStatus } from './scheduleHelper';

const doctor = getDoctorById('gopas-simanjuntak'); // Senin 09.00 - 13.00
const date = '2026-12-14'; // Senin
const entry = { doctor, poli: getPoliById(doctor.poliId), slot: doctor.schedule[0], date };
const key = sessionKey(doctor.id, date);
const withConfig = (patch) => saveAdminConfig({ ...resetAdminConfig(), ...patch });

describe('pengaturan admin memengaruhi sisi pasien', () => {
  it('dokter berhalangan membuat sesi tidak dapat dipesan', () => {
    withConfig({ overrides: { [key]: { status: 'absent', note: 'Seminar' } } });
    const status = getSessionStatus(entry, new Date(2026, 11, 10, 8, 0));
    expect(status.type).toBe('absent');
    expect(status.bookable).toBe(false);
  });

  it('dokter terlambat menggeser jam mulai dan tetap dapat dipesan', () => {
    withConfig({ overrides: { [key]: { status: 'late', delay: 30 } } });
    const status = getSessionStatus(entry, new Date(2026, 11, 14, 8, 50));
    expect(status.type).toBe('late');
    expect(status.slot.start).toBe('09:30');
    expect(status.bookable).toBe(true);
  });

  it('kuota khusus sesi dipakai dalam perhitungan kuota', () => {
    withConfig({ overrides: { [key]: { status: 'normal', quota: 30 } } });
    expect(getQuotaInfo(doctor.id, date, new Date(2026, 11, 14)).quota).toBe(30);
  });

  it('nomor yang dipanggil petugas menjadi acuan progres tiket', () => {
    withConfig({ queues: { [key]: { serving: 3 } } });
    const ticket = { doctorId: doctor.id, date, start: '09:00', end: '13:00', queueNo: 5, status: 'active' };
    const progress = getQueueProgress(ticket, new Date(2026, 11, 14, 9, 40));
    expect(progress.phase).toBe('ongoing');
    expect(progress.ahead).toBe(1);
    expect(progress.live).toBe(true);
    withConfig({ queues: { [key]: { serving: 5 } } });
    expect(getQueueProgress(ticket, new Date(2026, 11, 14, 9, 40)).phase).toBe('called');
    expect(getQueueProgress({ ...ticket, status: 'served' }, new Date(2026, 11, 14, 9, 40)).phase).toBe('served');
  });

  it('daftar antrean admin menggabungkan tiket online tanpa nomor ganda', () => {
    resetAdminConfig();
    const today = new Date(2026, 11, 14);
    const base = getQuotaInfo(doctor.id, date, today).base;
    const tickets = [{ id: 't1', doctorId: doctor.id, date, queueNo: 2, number: 'A-002', patientName: 'Uji', rm: '1', status: 'active' }];
    const queue = buildSessionQueue({ doctor, dateISO: date, tickets, today });
    const numbers = queue.entries.map((e) => e.queueNo);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(queue.entries.length).toBe(base + 1);
    expect(getAdminConfig().sessionQuota).toBe(20);
  });
});
