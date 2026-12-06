import {
  addDays,
  diffInDays,
  formatLongDate,
  formatTime,
  parseISODate,
  relativeDayLabel,
  toISODate,
  weekOfMonth,
} from './dateHelper';

describe('dateHelper', () => {
  it('mengubah tanggal ke format ISO lokal dan sebaliknya', () => {
    const date = new Date(2026, 11, 7);
    expect(toISODate(date)).toBe('2026-12-07');
    expect(toISODate(parseISODate('2026-12-07'))).toBe('2026-12-07');
    expect(parseISODate('salah')).toBeNull();
  });

  it('menghitung selisih hari dan label relatif', () => {
    const today = new Date(2026, 11, 6, 13, 0);
    expect(diffInDays(addDays(today, 30), today)).toBe(30);
    expect(relativeDayLabel(addDays(today, 1), today)).toBe('Besok');
    expect(relativeDayLabel(addDays(today, 5), today)).toBe('5 hari lagi');
  });

  it('memformat tanggal dan jam berbahasa Indonesia', () => {
    expect(formatLongDate(new Date(2026, 11, 7))).toBe('Senin, 7 Desember 2026');
    expect(formatTime('09:30')).toBe('09.30');
    expect(weekOfMonth(new Date(2026, 11, 13))).toBe(2);
  });
});
