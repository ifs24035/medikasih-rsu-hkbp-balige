import PropTypes from 'prop-types';
import { getInitials } from '../helpers/toolsHelper';

const PALETTE = [
  'bg-brand-50 text-brand-600',
  'bg-accent-50 text-accent-600',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-violet-50 text-violet-700',
];

function DoctorAvatar({ name, size = 'md' }) {
  const index = name.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % PALETTE.length;
  const dim = { sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-14 w-14 text-base' }[size];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${dim} ${PALETTE[index]}`}
    >
      {getInitials(name)}
    </span>
  );
}

DoctorAvatar.propTypes = {
  name: PropTypes.string.isRequired,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
};

export default DoctorAvatar;
