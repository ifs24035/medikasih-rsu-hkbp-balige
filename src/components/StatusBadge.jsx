import PropTypes from 'prop-types';

const TONES = {
  available: 'bg-brand-50 text-brand-600 ring-brand-100',
  ongoing: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  upcoming: 'bg-amber-50 text-amber-700 ring-amber-100',
  later: 'bg-amber-50 text-amber-700 ring-amber-100',
  full: 'bg-accent-50 text-accent-600 ring-accent-100',
  finished: 'bg-slate-100 text-slate-500 ring-slate-200',
  closed: 'bg-slate-100 text-slate-500 ring-slate-200',
  oncall: 'bg-violet-50 text-violet-700 ring-violet-100',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
};

const DOTS = {
  available: 'bg-brand-500',
  ongoing: 'bg-emerald-500 animate-pulse',
  open: 'bg-emerald-500 animate-pulse',
  upcoming: 'bg-amber-500',
  later: 'bg-amber-500',
  full: 'bg-accent-500',
  finished: 'bg-slate-400',
  closed: 'bg-slate-400',
  oncall: 'bg-violet-500',
  cancelled: 'bg-slate-400',
};

function StatusBadge({ type, label }) {
  return (
    <span className={`chip whitespace-nowrap ring-1 ring-inset ${TONES[type] || TONES.finished}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[type] || DOTS.finished}`} />
      {label}
    </span>
  );
}

StatusBadge.propTypes = {
  type: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
};

export default StatusBadge;
