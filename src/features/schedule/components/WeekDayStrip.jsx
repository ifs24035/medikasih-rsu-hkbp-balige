import PropTypes from 'prop-types';
import { DAY_SHORT, MONTH_SHORT, toISODate } from '../../../helpers/dateHelper';

// Strip 7 hari: dapat digeser horizontal di ponsel, menjadi grid 7 kolom di layar lebar
function WeekDayStrip({ days, selected, onSelect, counts, todayISO }) {
  return (
    <div className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0">
      {days.map((day) => {
        const iso = toISODate(day);
        const active = iso === selected;
        const count = counts[iso] || 0;
        const isToday = iso === todayISO;
        return (
          <button
            key={iso}
            type="button"
            onClick={() => onSelect(iso)}
            aria-pressed={active}
            className={`min-w-[4.6rem] shrink-0 snap-start rounded-2xl border p-2.5 text-center transition sm:min-w-0 sm:p-3 ${
              active
                ? 'border-accent-500 bg-accent-500 text-white shadow-md shadow-accent-500/25'
                : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300'
            }`}
          >
            <span className={`block text-[11px] font-semibold ${active ? 'text-white/85' : 'text-slate-400'}`}>
              {isToday ? 'Hari ini' : DAY_SHORT[day.getDay()]}
            </span>
            <span className="mt-0.5 block text-xl leading-tight font-extrabold">{day.getDate()}</span>
            <span className={`block text-[10px] ${active ? 'text-white/80' : 'text-slate-400'}`}>
              {MONTH_SHORT[day.getMonth()]}
            </span>
            <span
              className={`mt-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                active
                  ? 'bg-white/20 text-white'
                  : count
                    ? 'bg-brand-50 text-brand-600'
                    : 'bg-slate-100 text-slate-400'
              }`}
            >
              {count ? `${count} dokter` : 'Libur'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

WeekDayStrip.propTypes = {
  days: PropTypes.arrayOf(PropTypes.instanceOf(Date)).isRequired,
  selected: PropTypes.string.isRequired,
  onSelect: PropTypes.func.isRequired,
  counts: PropTypes.objectOf(PropTypes.number).isRequired,
  todayISO: PropTypes.string.isRequired,
};

export default WeekDayStrip;
