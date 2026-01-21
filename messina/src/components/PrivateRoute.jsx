

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function PrivateRoute({ children, roleRequired }) {
  const { usuario } = useAuth();

  if (!usuario) return <Navigate to="/" replace />; //  redirige a Home si no logueado
  if (roleRequired && usuario.role !== roleRequired) return <Navigate to="/" replace />; // no es admin

  return children;
}

export default PrivateRoute;
