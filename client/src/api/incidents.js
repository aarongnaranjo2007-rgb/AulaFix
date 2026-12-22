import { readSession } from '../auth/session.js';

export class IncidentApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'IncidentApiError';
    this.status = status;
    this.errors = errors;
  }
}

const getAuthToken = () => {
  const session = readSession();

  if (!session?.token) {
    throw new IncidentApiError('Token de autenticación requerido', 401);
  }

  return session.token;
};

const readJson = async (response) => {
  if (typeof response.json !== 'function') {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
};

const request = async (path, options = {}) => {
  const token = getAuthToken();
  let response;

  try {
    response = await fetch(path, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new IncidentApiError('No se ha podido conectar con la API', 0);
  }

  const body = await readJson(response);

  if (!response.ok) {
    throw new IncidentApiError(
      typeof body?.message === 'string'
        ? body.message
        : 'No se ha podido completar la operación',
      response.status,
      body?.errors ?? null,
    );
  }

  return body;
};

const isIncident = (value) =>
  Boolean(value) &&
  typeof value === 'object' &&
  typeof value._id === 'string';

const INCIDENT_STATUSES = new Set([
  'PENDING',
  'IN_REVIEW',
  'IN_REPAIR',
  'RESOLVED',
  'DISMISSED',
]);

const isListedIncident = (value) =>
  isIncident(value) &&
  typeof value.title === 'string' &&
  INCIDENT_STATUSES.has(value.status) &&
  typeof value.createdAt === 'string';

export const getIncidentOptions = async () => {
  const body = await request('/api/incidents/options');

  if (
    !body ||
    !Array.isArray(body.categories) ||
    !Array.isArray(body.spaces) ||
    !Array.isArray(body.floors)
  ) {
    throw new IncidentApiError('Respuesta de la API no válida', 500);
  }

  return body;
};

export const createIncident = async (input) => {
  const body = await request('/api/incidents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!body || !isIncident(body.incident)) {
    throw new IncidentApiError('Respuesta de la API no válida', 500);
  }

  return { incident: body.incident };
};

export const getMyIncidents = async () => {
  const body = await request('/api/incidents/mine');

  if (
    !body ||
    !Array.isArray(body.incidents) ||
    !body.incidents.every(isListedIncident)
  ) {
    throw new IncidentApiError('Respuesta de la API no válida', 500);
  }

  return { incidents: body.incidents };
};

export const getIncident = async (id) => {
  const body = await request(`/api/incidents/${encodeURIComponent(id)}`);

  if (!body || !isIncident(body.incident)) {
    throw new IncidentApiError('Respuesta de la API no válida', 500);
  }

  return { incident: body.incident };
};

const isIncidentLocation = (value) =>
  Boolean(value) &&
  typeof value === 'object' &&
  typeof value.space === 'string' &&
  typeof value.floor === 'string';

const isInboxIncident = (value) =>
  Boolean(value) &&
  typeof value === 'object' &&
  typeof value._id === 'string' &&
  typeof value.title === 'string' &&
  typeof value.category === 'string' &&
  typeof value.status === 'string' &&
  isIncidentLocation(value.location);

export const getMaintenanceInbox = async (order = 'asc') => {
  const body = await request(
    `/api/incidents/maintenance?order=${encodeURIComponent(order)}`,
  );

  if (!body || !Array.isArray(body.incidents) || !body.incidents.every(isInboxIncident)) {
    throw new IncidentApiError('Respuesta de la API no válida', 500);
  }

  return { incidents: body.incidents };
};
