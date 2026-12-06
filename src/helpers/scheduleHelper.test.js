import { DOCTORS, getDoctorById, getPoliById, POLIES } from '../data/hospitalData';
import {
  formatHours,
  getPoliDayHours,
  getPoliStatusNow,
  getQueueProgress,
  getScheduleForDate,
  getSessionStatus,
  getSundayOnCallDoctor,
} from './scheduleHelper';

describe('data poli RSU HKBP Balige', () => {
  it('memuat 13 poli dan 21 dokter sesuai data jadwal', () => {
    expect(POLIES).toHaveLength(13);
    expect(DOCTORS).toHaveLength(21);
  });
});

describe('scheduleHelper', () => {
  it('menampilkan jadwal per tanggal (Senin 7 Des 2026)', () => {
    const entries = getScheduleForDate(new Date(2026, 11, 7));
    expect(entries.map((e) => e.doctor.id)).toContain('gopas-simanjuntak');
    expect(entries.map((e) => e.doctor.id)).not.toContain('yunita-tampubolon');
  });

  it('memformat jam praktik termasuk "selesai"', () => {
    expect(formatHours({ start: '09:00', end: '13:00' })).toBe('09.00 – 13.00');
    expect(formatHours({ start: '13:00', end: null })).toBe('13.00 – selesai');
  });

  it('menggabungkan jam operasional poli per hari', () => {
    const anak = getPoliById('anak');
    expect(getPoliDayHours(anak, 1).label).toBe('11.30 – 14.00');
    expect(getPoliDayHours(anak, 0)).toBeNull();
  });

  it('menentukan status sesi berdasarkan waktu', () => {
    const doctor = getDoctorById('gopas-simanjuntak');
    const slot = doctor.schedule[0];
    const entry = { doctor, slot, date: '2026-12-07' };
    expect(getSessionStatus(entry, new Date(2026, 11, 7, 15, 0)).type).toBe('finished');
    const farEntry = { doctor, slot, date: '2026-12-28' };
    expect(getSessionStatus(farEntry, new Date(2026, 11, 7, 7, 0)).type).toBe('available');
  });

  it('menentukan dokter bedah ON CALL hari Minggu', () => {
    expect(getSundayOnCallDoctor(new Date(2026, 11, 13)).id).toBe('velrones-tampubolon');
    expect(getSundayOnCallDoctor(new Date(2026, 11, 14))).toBeNull();
  });

  it('menandai poli anestesi sebagai ON CALL', () => {
    expect(getPoliStatusNow(getPoliById('anestesi'), new Date()).type).toBe('oncall');
  });

  it('menghitung progres antrean pada hari kunjungan', () => {
    const ticket = { date: '2026-12-07', start: '09:00', end: '13:00', queueNo: 8, status: 'active' };
    const progress = getQueueProgress(ticket, new Date(2026, 11, 7, 9, 25));
    expect(progress.phase).toBe('ongoing');
    expect(progress.serving).toBe(3);
    expect(progress.ahead).toBe(4);
    expect(getQueueProgress(ticket, new Date(2026, 11, 5)).phase).toBe('scheduled');
  });
});
