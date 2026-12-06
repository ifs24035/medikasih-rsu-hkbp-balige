import PropTypes from 'prop-types';

function HkbpLogo({ className = 'h-9 w-9' }) {
  return (
    <img
      src="/logo-hkbp.png"
      alt="Logo HKBP"
      className={`${className} shrink-0 object-contain`}
    />
  );
}

HkbpLogo.propTypes = { className: PropTypes.string };

export default HkbpLogo;