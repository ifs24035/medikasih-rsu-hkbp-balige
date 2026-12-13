import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

// Halaman khusus admin: jika belum masuk sebagai admin, arahkan ke login admin
function AdminRoute({ children }) {
  const adminUser = useSelector((state) => state.adminUser);
  const location = useLocation();
  if (!adminUser) {
    return <Navigate to="/admin/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return children;
}

AdminRoute.propTypes = { children: PropTypes.node.isRequired };

export default AdminRoute;
