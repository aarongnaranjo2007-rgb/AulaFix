import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './useAuth.js';

export default function ProtectedRoute() {
  const { status, errorMessage, logout, retryValidation } = useAuth();

  if (status === 'checking') {
    return (
      <main>
        <h1>AulaFix</h1>
        <p role="status">Comprobando sesión…</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main>
        <h1>AulaFix</h1>
        <p role="alert">{errorMessage}</p>
        <button type="button" onClick={retryValidation}>
          Reintentar
        </button>
        <button type="button" onClick={logout}>
          Cerrar sesión
        </button>
      </main>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
