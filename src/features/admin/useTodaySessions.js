import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { toISODate, startOfDay } from '../../helpers/dateHelper';
import { buildSessionQueue } from '../../helpers/queueBuilder';
import { getScheduleForDate, getServingNumber, getSessionStatus } from '../../helpers/scheduleHelper';

// Seluruh sesi praktik pada satu tanggal lengkap dengan status & antreannya
export const useSessionsOnDate = (date, now) => {
  const tickets = useSelector((state) => state.tickets);
  const adminConfig = useSelector((state) => state.adminConfig);
  const iso = toISODate(date);
  return useMemo(() => {
    const today = startOfDay(now);
    return getScheduleForDate(date).map((entry) => {
      const status = getSessionStatus(entry, now, tickets);
      const queue = buildSessionQueue({ doctor: entry.doctor, dateISO: iso, tickets, today, now });
      const serving = iso === toISODate(now)
        ? getServingNumber(entry.doctor.id, iso, entry.slot, now, queue.quota.filled)
        : null;
      return { entry, status, queue, serving };
    });
    // adminConfig ikut menjadi dependensi agar perubahan admin langsung tampil
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso, now, tickets, adminConfig]);
};

export default useSessionsOnDate;
