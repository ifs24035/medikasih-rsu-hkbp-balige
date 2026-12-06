import { parseISODate, startOfDay } from '../../../helpers/dateHelper';

// Tiket aktif yang tanggalnya hari ini atau ke depan, diurutkan dari yang terdekat
export const getUpcomingTickets = (tickets, now = new Date()) => {
  const today = startOfDay(now);
  return tickets
    .filter((t) => t.status === 'active' && parseISODate(t.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
};

export const getPastTickets = (tickets, now = new Date()) => {
  const today = startOfDay(now);
  return tickets
    .filter((t) => t.status !== 'active' || parseISODate(t.date) < today)
    .sort((a, b) => b.date.localeCompare(a.date));
};
