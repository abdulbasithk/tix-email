import { Navigate, Outlet, useLocation } from 'react-router-dom';

export function AuthGuard() {
  const token = localStorage.getItem('admin_token');
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
