import PropTypes from 'prop-types';
import { FiArrowRight, FiClock } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import DoctorAvatar from '../../../components/DoctorAvatar';
import StatusBadge from '../../../components/StatusBadge';
import { formatHours } from '../../../helpers/scheduleHelper';

// Satu baris jadwal: kartu bertumpuk di ponsel, baris tabel di desktop
function ScheduleEntryRow({ entry, status, compact = false }) {
  const bookingUrl = `/janji-temu?dokter=${entry.doctor.id}&tanggal=${entry.date}`;
  return (
    <div className="grid grid-cols-1 gap-3 px-4 py-4 transition hover:bg-slate-50/70 sm:px-5 md:grid-cols-12 md:items-center md:gap-4">
      <div className="flex min-w-0 items-center gap-3 md:col-span-5">
        <DoctorAvatar name={entry.doctor.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">{entry.doctor.name}</p>
          <p className="truncate text-xs text-slate-400">{entry.doctor.specialty}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:col-span-4 md:block">
        <Link to={`/poliklinik/${entry.poli.id}`} className="font-semibold text-slate-700 hover:text-brand-500">
          Poli {entry.poli.name}
        </Link>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 md:mt-0.5">
          <FiClock className="h-3.5 w-3.5" /> {formatHours(status.slot || entry.slot)} WIB
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 md:col-span-3 md:justify-end">
        <div className="md:text-right">
          <StatusBadge type={status.type} label={status.label} />
          {!compact && <p className="mt-1 text-[11px] text-slate-400">{status.sub}</p>}
        </div>
        {status.bookable ? (
          <Link
            to={bookingUrl}
            aria-label={`Buat janji dengan ${entry.doctor.name}`}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent-500 px-3 text-xs font-semibold text-white transition hover:bg-accent-700"
          >
            <span className={compact ? 'sr-only' : 'hidden sm:inline'}>Janji</span>
            <FiArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex h-9 shrink-0 items-center rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-400">
            —
          </span>
        )}
      </div>
    </div>
  );
}

ScheduleEntryRow.propTypes = {
  entry: PropTypes.object.isRequired,
  status: PropTypes.object.isRequired,
  compact: PropTypes.bool,
};

export default ScheduleEntryRow;
