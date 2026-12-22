import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRoleLabel } from '../auth/roles.js';
import { useAuth } from '../auth/useAuth.js';

export default function HomePage() {
  const { user, logout } = useAuth();
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch('/api/health');

        if (response.ok) {
          setStatusMessage('La API responde y MongoDB también');
        } else if (response.status === 503) {
          setStatusMessage('La API responde, pero MongoDB no está disponible');
        } else {
          setStatusMessage('No se ha podido consultar la API');
        }
      } catch {
        setStatusMessage('No se ha podido consultar la API');
      }
    };

    checkHealth();
  }, []);

  return (
    <main>
      <h1>AulaFix</h1>
      {user && (
        <section aria-label="Sesión actual">
          <p>{`Hola, ${user.name}`}</p>
          <p>{`Rol: ${getRoleLabel(user.role)}`}</p>
        </section>
      )}
      <Link to="/incidents/new">Nueva incidencia</Link>
      <Link to="/incidents/mine">Mis incidencias</Link>
      {(user?.role === 'MAINTENANCE' || user?.role === 'ADMIN') && (
        <Link to="/maintenance">Bandeja de mantenimiento</Link>
      )}
      <button type="button" onClick={logout}>
        Cerrar sesión
      </button>
      {statusMessage && <p>{statusMessage}</p>}
    </main>
  );
}
