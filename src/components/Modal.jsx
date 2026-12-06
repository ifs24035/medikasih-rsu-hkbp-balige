import PropTypes from 'prop-types';
import { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

function Modal({ title, subtitle, onClose, children, size = 'md', bare = false }) {
  // Tutup modal dengan tombol Escape & kunci scroll halaman
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size];

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/50 backdrop-blur-sm">
      <div
        role="presentation"
        onClick={handleBackdropClick}
        className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`animate-fade-in w-full ${width} overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl ${bare ? '' : 'p-5 sm:p-6'}`}
        >
          {!bare && (
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

Modal.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  bare: PropTypes.bool,
};

export default Modal;
