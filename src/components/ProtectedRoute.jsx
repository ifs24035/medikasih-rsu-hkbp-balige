import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

// Halaman privat: jika belum masuk, arahkan ke login lalu kembali ke halaman asal
function ProtectedRoute({ children }) {
  const isAuthLogin = useSelector((state) => state.isAuthLogin);
  const location = useLocation();
  if (!isAuthLogin) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return children;
}

ProtectedRoute.propTypes = { children: PropTypes.node.isRequired };

export default ProtectedRoute;
