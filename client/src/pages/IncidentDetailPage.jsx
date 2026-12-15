import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getIncident, getIncidentOptions } from '../api/incidents.js';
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

const getDetailErrorMessage = (error) => {
  if (error?.status === 400) {
    return 'El identificador de la incidencia no es válido.';
  }

  if (error?.status === 403) {
    return 'No tienes permisos para ver esta incidencia.';
  }

  if (error?.status === 404) {
    return 'La incidencia no existe.';
  }

  if (error?.status === 0) {
    return 'No se ha podido conectar con la API. Inténtalo de nuevo.';
  }

  if (typeof error?.status === 'number' && error.status >= 500) {
    return 'No se ha podido cargar la incidencia. Inténtalo de nuevo.';
  }

  return error?.message || 'No se ha podido cargar la incidencia.';
};

const canRetry = (error) =>
  error?.status === 0 ||
  (typeof error?.status === 'number' && error.status >= 500);

export default function IncidentDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { logout } = useAuth();
  const [incident, setIncident] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      const [incidentResult, optionsResult] = await Promise.allSettled([
        getIncident(id),
        getIncidentOptions(),
      ]);

      if (cancelled) {
        return;
      }

      const unauthorized = [incidentResult, optionsResult].find(
        (result) =>
          result.status === 'rejected' && result.reason?.status === 401,
      );

      if (unauthorized) {
        logout();
        return;
      }

      if (incidentResult.status === 'rejected') {
        setIncident(null);
        setError(incidentResult.reason);
        setLoading(false);
        return;
      }

      setIncident(incidentResult.value.incident);
      setOptions(
        optionsResult.status === 'fulfilled' ? optionsResult.value : null,
      );
      setLoading(false);
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [id, logout, reloadKey]);

  if (loading) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Detalle de la incidencia</h2>
        <p role="status">Cargando incidencia…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Detalle de la incidencia</h2>
        <p role="alert">{getDetailErrorMessage(error)}</p>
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

  if (!incident) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Detalle de la incidencia</h2>
        <p role="status">Cargando incidencia…</p>
      </main>
    );
  }

  return (
    <main>
      <h1>AulaFix</h1>
      <h2>{incident.title}</h2>

      {location.state?.created === true && (
        <p role="status">Incidencia creada correctamente.</p>
      )}

      <dl>
        <dt>Estado</dt>
        <dd>{STATUS_LABELS[incident.status] ?? incident.status}</dd>

        <dt>Categoría</dt>
        <dd>{getLabel(options?.categories, incident.category)}</dd>

        <dt>Espacio</dt>
        <dd>{getLabel(options?.spaces, incident.location?.space)}</dd>

        <dt>Planta</dt>
        <dd>{getLabel(options?.floors, incident.location?.floor)}</dd>

        {incident.location?.detail && (
          <>
            <dt>Detalle</dt>
            <dd>{incident.location.detail}</dd>
          </>
        )}

        <dt>Descripción</dt>
        <dd>{incident.description}</dd>

        <dt>Fecha</dt>
        <dd>{formatDate(incident.createdAt)}</dd>
      </dl>

      <Link to="/incidents/new">Crear otra incidencia</Link>
      <Link to="/">Volver al inicio</Link>
    </main>
  );
}
