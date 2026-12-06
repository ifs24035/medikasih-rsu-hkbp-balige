import PropTypes from 'prop-types';
import { FiArrowRight, FiUsers } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/StatusBadge';
import { DAY_SHORT } from '../../../helpers/dateHelper';
import { getPoliStatusNow, getPoliWeeklyHours } from '../../../helpers/scheduleHelper';

// Kartu poli: status hari ini + jam operasional 7 hari
function PoliCard({ poli, now }) {
  const status = getPoliStatusNow(poli, now);
  const weekly = getPoliWeeklyHours(poli);
  const todayDay = now.getDay();

  return (
    <article className="card flex h-full flex-col p-5 transition hover:border-brand-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-base font-extrabold text-brand-500">
            {poli.prefix}
          </span>
          <div className="min-w-0">
            <h3 className="text-base leading-snug font-bold text-slate-900">Poli {poli.name}</h3>
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <FiUsers className="h-3 w-3" /> {poli.doctors.length} dokter spesialis
            </p>
          </div>
        </div>
        <StatusBadge type={status.type} label={status.label} />
      </div>

      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">{poli.description}</p>

      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
        <p className="mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">Jam operasional</p>
        {poli.onCall ? (
          <p className="text-xs font-semibold text-violet-700">ON CALL — sesuai kebutuhan tindakan operasi</p>
        ) : (
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-xs min-[420px]:grid-cols-2">
            {weekly.map(({ day, hours }) => (
              <li
                key={day}
                className={`flex justify-between gap-2 rounded-md px-1.5 py-0.5 ${day === todayDay ? 'bg-white font-bold ring-1 ring-brand-100' : ''}`}
              >
                <span className={hours ? 'text-slate-600' : 'text-slate-300'}>{DAY_SHORT[day]}</span>
                <span className={hours ? 'text-slate-800' : 'text-slate-300'}>{hours ? hours.label : 'Tutup'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="min-w-0 truncate text-[11px] text-slate-400">{status.sub}</p>
        <Link
          to={`/poliklinik/${poli.id}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-800"
        >
          Detail <FiArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

PoliCard.propTypes = {
  poli: PropTypes.object.isRequired,
  now: PropTypes.instanceOf(Date).isRequired,
};

export default PoliCard;
