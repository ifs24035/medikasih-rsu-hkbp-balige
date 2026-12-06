import PropTypes from 'prop-types';
import { FiStar } from 'react-icons/fi';

// Penanda fitur hasil perbaikan dari wawancara pengguna
function UpdateTag({ number, children }) {
  return (
    <span className="chip bg-accent-50 text-accent-600 ring-1 ring-inset ring-accent-100">
      <FiStar className="h-3 w-3" />
      {children || `Pembaruan ${number}`}
    </span>
  );
}

UpdateTag.propTypes = { number: PropTypes.number, children: PropTypes.node };

export default UpdateTag;
