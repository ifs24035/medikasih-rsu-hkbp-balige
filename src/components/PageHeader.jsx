import PropTypes from 'prop-types';
import { FiChevronRight } from 'react-icons/fi';
import { Link } from 'react-router-dom';

function PageHeader({ title, description, crumbs = [], children }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
          <Link to="/" className="hover:text-brand-500">Beranda</Link>
          {crumbs.map((crumb) => (
            <span key={crumb.label} className="inline-flex items-center gap-1">
              <FiChevronRight className="h-3 w-3" />
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-brand-500">{crumb.label}</Link>
              ) : (
                <span className="font-medium text-slate-600">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}

PageHeader.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  crumbs: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, to: PropTypes.string })),
  children: PropTypes.node,
};

export default PageHeader;
