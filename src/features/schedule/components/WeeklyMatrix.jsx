import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { DAY_SHORT, toISODate } from '../../../helpers/dateHelper';
import { formatHours, getDoctorSlotsOnDate, getSessionStatus } from '../../../helpers/scheduleHelper';

// Tampilan mingguan: dokter (baris) x 7 hari (kolom)
function WeeklyMatrix({ doctors, days, now, tickets, todayISO }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] sm:min-w-[860px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-100 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            <th className="sticky left-0 z-10 bg-white px-4 py-3 sm:px-5">Dokter / Poli</th>
            {days.map((day) => (
              <th
                key={toISODate(day)}
                className={`px-2 py-3 text-center ${toISODate(day) === todayISO ? 'text-accent-500' : ''}`}
              >
                {DAY_SHORT[day.getDay()]} {day.getDate()}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs">
          {doctors.map((doctor) => (
            <tr key={doctor.id} className="hover:bg-slate-50/60">
              <td className="sticky left-0 z-10 max-w-[140px] bg-white px-3 py-3 shadow-[4px_0_6px_-4px_rgba(15,23,42,0.12)] sm:max-w-[220px] sm:px-5">
                <p className="line-clamp-2 font-bold text-slate-900 sm:truncate">{doctor.name}</p>
                <p className="truncate text-[11px] text-slate-400">Poli {doctor.poliName}</p>
              </td>
              {days.map((day) => {
                const iso = toISODate(day);
                const slots = getDoctorSlotsOnDate(doctor, day);
                if (!slots.length) {
                  return (
                    <td key={iso} className="px-2 py-3 text-center text-slate-300">
                      —
                    </td>
                  );
                }
                return (
                  <td key={iso} className="px-1.5 py-2 text-center">
                    {slots.map((slot) => {
                      const status = getSessionStatus({ doctor, slot, date: iso }, now, tickets);
                      const tone = status.bookable
                        ? 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                        : ['full', 'absent'].includes(status.type)
                          ? 'bg-accent-50 text-accent-600'
                          : 'bg-slate-100 text-slate-400 line-through';
                      const content = (
                        <>
                          <span className="block font-bold whitespace-nowrap">{formatHours(status.slot || slot)}</span>
                          <span className="block text-[10px] font-medium opacity-80">
                            {{ full: 'Penuh', absent: 'Berhalangan', blocked: 'Ditutup', late: `Terlambat · sisa ${status.quota.remaining}` }[status.type] ||
                              (status.bookable ? `Sisa ${status.quota.remaining}` : 'Selesai')}
                          </span>
                        </>
                      );
                      return status.bookable ? (
                        <Link
                          key={slot.start}
                          to={`/janji-temu?dokter=${doctor.id}&tanggal=${iso}`}
                          className={`block rounded-lg px-1.5 py-1.5 transition ${tone}`}
                        >
                          {content}
                        </Link>
                      ) : (
                        <span key={slot.start} className={`block rounded-lg px-1.5 py-1.5 ${tone}`}>
                          {content}
                        </span>
                      );
                    })}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

WeeklyMatrix.propTypes = {
  doctors: PropTypes.array.isRequired,
  days: PropTypes.arrayOf(PropTypes.instanceOf(Date)).isRequired,
  now: PropTypes.instanceOf(Date).isRequired,
  tickets: PropTypes.array.isRequired,
  todayISO: PropTypes.string.isRequired,
};

export default WeeklyMatrix;
