import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyIncidents } from '../api/incidents.js';
import { useAuth } from '../auth/useAuth.js';

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  IN_REVIEW: 'En revisión',
  IN_REPAIR: 'En reparación',
  RESOLVED: 'Resuelta',
  DISMISSED: 'Desestimada',
};

const formatDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('es-ES');
};

const getErrorMessage = (error) => {
  if (error?.status === 401) {
    return 'Tu sesión ha caducado. Vuelve a entrar para ver tus incidencias.';
  }

  if (error?.status === 403) {
    return 'No tienes permisos para consultar estas incidencias.';
  }

  if (error?.status === 0) {
    return 'No se ha podido conectar con la API. Inténtalo de nuevo.';
  }

  if (typeof error?.status === 'number' && error.status >= 500) {
    return 'No se han podido cargar tus incidencias. Inténtalo de nuevo.';
  }

  return error?.message || 'No se han podido cargar tus incidencias.';
};

const canRetry = (error) =>
  error?.status === 0 ||
  (typeof error?.status === 'number' && error.status >= 500);

export default function MyIncidentsPage() {
  const { logout } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setUpdated(false);
      setIncidents([]);

      try {
        const body = await getMyIncidents();

        if (cancelled) {
          return;
        }

        setIncidents(body.incidents);
        setUpdated(reloadKey > 0);
      } catch (loadError) {
        if (cancelled) {
          return;
        }

        setIncidents([]);
        setError(loadError);

        if (loadError?.status === 401) {
          setLoading(false);
          logout();
          return;
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [logout, reloadKey]);

  const retry = () => setReloadKey((currentKey) => currentKey + 1);

  return (
    <main>
      <h1>AulaFix</h1>
      <h2>Mis incidencias</h2>

      {loading && <p role="status">Cargando incidencias…</p>}

      {!loading && error && (
        <div>
          <p role="alert">{getErrorMessage(error)}</p>
          {canRetry(error) && (
            <button type="button" onClick={retry}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {!loading && !error && updated && (
        <p role="status">Lista actualizada.</p>
      )}

      {!loading && !error && incidents.length === 0 && (
        <p role="status">No tienes incidencias propias todavía.</p>
      )}

      {!loading && !error && incidents.length > 0 && (
        <ul>
          {incidents.map((incident) => (
            <li key={incident._id}>
              <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
              <p>{`Estado: ${STATUS_LABELS[incident.status] ?? incident.status}`}</p>
              <p>{`Fecha: ${formatDate(incident.createdAt)}`}</p>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={retry}>
        Actualizar
      </button>
      <Link to="/">Volver al inicio</Link>
    </main>
  );
}
