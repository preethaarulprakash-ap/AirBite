import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from './LoadingState';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState />;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname, expectedRole: role }} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'owner' ? '/owner' : '/home'} replace />;
  }
  return children;
}
