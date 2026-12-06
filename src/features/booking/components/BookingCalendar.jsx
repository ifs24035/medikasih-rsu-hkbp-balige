import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { MONTH_NAMES, toISODate } from '../../../helpers/dateHelper';

const HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Kalender bulanan untuk memilih tanggal kunjungan (rentang reservasi diperluas)
// getDayInfo(date) -> { state: 'available' | 'full' | 'closed' | 'finished' | 'out', note }
function BookingCalendar({ minDate, maxDate, selected, onSelect, getDayInfo }) {
  const initial = selected ? new Date(selected) : minDate;
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));

  const minMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const maxMonth = new Date(maxDate.getFullYear(), maxDate.getMonth(), 1);

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7; // Senin sebagai awal minggu
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const list = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      list.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    }
    while (list.length % 7) list.push(null);
    return list;
  }, [cursor]);

  const moveMonth = (delta) =>
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));

  const selectedISO = selected ? toISODate(selected) : null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          disabled={cursor <= minMonth}
          aria-label="Bulan sebelumnya"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
        >
          <FiChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-bold text-slate-900">
          {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
        </p>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          disabled={cursor >= maxMonth}
          aria-label="Bulan berikutnya"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
        >
          <FiChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:gap-1.5">
        {HEADERS.map((h) => (
          <span key={h} className="py-1">{h}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((date, index) => {
          if (!date) return <span key={`e-${index}`} />;
          const iso = toISODate(date);
          const inRange = date >= minDate && date <= maxDate;
          const info = inRange ? getDayInfo(date) : { state: 'out' };
          const isSelected = iso === selectedISO;
          const clickable = info.state === 'available';

          let tone = 'text-slate-300';
          if (isSelected) tone = 'bg-accent-500 text-white shadow-md shadow-accent-500/30';
          else if (info.state === 'available') tone = 'bg-brand-50 text-brand-700 hover:bg-brand-100 ring-1 ring-inset ring-brand-100';
          else if (info.state === 'full') tone = 'bg-accent-50 text-accent-400 line-through';
          else if (info.state === 'closed' || info.state === 'finished') tone = 'text-slate-300';

          return (
            <button
              key={iso}
              type="button"
              disabled={!clickable}
              onClick={() => onSelect(date)}
              title={info.note || ''}
              aria-label={`${date.getDate()} ${MONTH_NAMES[date.getMonth()]}${info.note ? `, ${info.note}` : ''}`}
              aria-pressed={isSelected}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-bold transition sm:aspect-[1.15] ${tone}`}
            >
              {date.getDate()}
              {info.state === 'available' && !isSelected && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand-500 sm:bottom-1.5" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-brand-100 ring-1 ring-brand-200" /> Dokter praktik & tersedia</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent-100" /> Kuota penuh</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent-500" /> Dipilih</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-slate-200" /> Tidak praktik / di luar rentang</span>
      </div>
    </div>
  );
}

BookingCalendar.propTypes = {
  minDate: PropTypes.instanceOf(Date).isRequired,
  maxDate: PropTypes.instanceOf(Date).isRequired,
  selected: PropTypes.instanceOf(Date),
  onSelect: PropTypes.func.isRequired,
  getDayInfo: PropTypes.func.isRequired,
};

export default BookingCalendar;
