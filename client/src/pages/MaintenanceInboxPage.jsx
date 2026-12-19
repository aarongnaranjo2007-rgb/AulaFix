import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getIncidentOptions, getMaintenanceInbox } from '../api/incidents.js';
import { useAuth } from '../auth/useAuth.js';

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  IN_REVIEW: 'En revisión',
  IN_REPAIR: 'En reparación',
  RESOLVED: 'Resuelta',
  DISMISSED: 'Desestimada',
};

const getLabel = (options, value) =>
  options?.find((option) => option.value === value)?.label ?? value;

const formatDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('es-ES');
};

const getPhotoUrl = (photo) => {
  if (typeof photo === 'string' && photo.trim().length > 0) {
    return photo;
  }

  if (
    photo &&
    typeof photo === 'object' &&
    typeof photo.url === 'string' &&
    photo.url.trim().length > 0
  ) {
    return photo.url;
  }

  return null;
};

const getInboxErrorMessage = (error) => {
  if (error?.status === 400) {
    return 'El orden solicitado no es válido.';
  }

  if (error?.status === 403) {
    return 'No tienes permisos para acceder a la bandeja de mantenimiento.';
  }

  if (error?.status === 0) {
    return 'No se ha podido conectar con la API. Inténtalo de nuevo.';
  }

  if (typeof error?.status === 'number' && error.status >= 500) {
    return 'No se ha podido cargar la bandeja. Inténtalo de nuevo.';
  }

  return error?.message || 'No se ha podido cargar la bandeja.';
};

const canRetry = (error) =>
  error?.status === 0 ||
  (typeof error?.status === 'number' && error.status >= 500);

export default function MaintenanceInboxPage() {
  const { logout } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [options, setOptions] = useState(null);
  const [order, setOrder] = useState('asc');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      const [inboxResult, optionsResult] = await Promise.allSettled([
        getMaintenanceInbox(order),
        getIncidentOptions(),
      ]);

      if (cancelled) {
        return;
      }

      if (
        [inboxResult, optionsResult].some(
          (result) => result.status === 'rejected' && result.reason?.status === 401,
        )
      ) {
        logout();
        return;
      }

      if (inboxResult.status === 'rejected') {
        setIncidents([]);
        setError(inboxResult.reason);
        setLoading(false);
        return;
      }

      setIncidents(inboxResult.value.incidents);
      setOptions(optionsResult.status === 'fulfilled' ? optionsResult.value : null);
      setLoading(false);
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [order, logout, reloadKey]);

  if (loading) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Bandeja de mantenimiento</h2>
        <p role="status">Cargando incidencias…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Bandeja de mantenimiento</h2>
        <p role="alert">{getInboxErrorMessage(error)}</p>
        {canRetry(error) && (
          <button
            type="button"
            onClick={() => setReloadKey((currentKey) => currentKey + 1)}
          >
            Reintentar
          </button>
        )}
        <Link to="/">Volver al inicio</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>AulaFix</h1>
      <h2>Bandeja de mantenimiento</h2>

      <label htmlFor="incident-order">Orden</label>
      <select
        id="incident-order"
        value={order}
        onChange={(event) => setOrder(event.target.value)}
      >
        <option value="asc">Más antiguas primero</option>
        <option value="desc">Más recientes primero</option>
      </select>

      {incidents.length === 0 ? (
        <p role="status">No hay incidencias pendientes en la bandeja.</p>
      ) : (
        <ul>
          {incidents.map((incident) => {
            const photoUrl = getPhotoUrl(incident.photo);
            const author = incident.reportedBy?.name ?? 'Autor no disponible';
            const location = [
              getLabel(options?.spaces, incident.location?.space),
              getLabel(options?.floors, incident.location?.floor),
              incident.location?.detail,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <li key={incident._id}>
                <h3>
                  <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
                </h3>
                <p>{location}</p>
                <p>{getLabel(options?.categories, incident.category)}</p>
                <p>{STATUS_LABELS[incident.status] ?? incident.status}</p>
                <p>{author}</p>
                <p>{formatDate(incident.createdAt)}</p>
                {photoUrl && <img src={photoUrl} alt={`Foto de ${incident.title}`} />}
              </li>
            );
          })}
        </ul>
      )}

      <Link to="/">Volver al inicio</Link>
    </main>
  );
}
