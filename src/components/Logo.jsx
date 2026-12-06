import PropTypes from 'prop-types';

function Logo({ className = 'h-9 sm:h-10' }) {
  return (
    <img
      src="/logo-medikasih.png"
      alt="MediKasih"
      className={`${className} w-auto object-contain`}
      width="900"
      height="224"
    />
  );
}

Logo.propTypes = { className: PropTypes.string };

export default Logo;
