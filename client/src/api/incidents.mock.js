import { readSession } from '../auth/session.js';

export const INCIDENT_OPTIONS = Object.freeze({
  categories: Object.freeze([
    { value: 'ELECTRICITY', label: 'Electricidad' },
    { value: 'PLUMBING', label: 'Fontanería' },
    { value: 'FURNITURE', label: 'Mobiliario y cerrajería' },
    { value: 'IT_EQUIPMENT', label: 'Equipos TIC' },
    { value: 'CLEANING', label: 'Limpieza' },
    { value: 'OTHER', label: 'Otros' },
  ]),
  spaces: Object.freeze([
    { value: 'CLASSROOM', label: 'Aula' },
    { value: 'LAB', label: 'Laboratorio / Taller' },
    { value: 'LIBRARY', label: 'Biblioteca' },
    { value: 'GYM', label: 'Gimnasio / Pista' },
    { value: 'CAFETERIA', label: 'Cafetería' },
    { value: 'RESTROOMS', label: 'Aseos' },
    { value: 'CORRIDOR', label: 'Pasillo' },
    { value: 'COURTYARD', label: 'Patio / Exteriores' },
    { value: 'OTHER', label: 'Otro espacio' },
  ]),
  floors: Object.freeze([
    { value: 'GROUND', label: 'Planta baja' },
    { value: 'FIRST', label: 'Primera planta' },
    { value: 'SECOND', label: 'Segunda planta' },
    { value: 'THIRD', label: 'Tercera planta' },
    { value: 'OUTDOOR', label: 'Exterior' },
  ]),
});

const ALLOWED_ROLES = new Set(['STUDENT', 'TEACHER', 'MAINTENANCE', 'ADMIN']);
const MANAGEMENT_ROLES = new Set(['MAINTENANCE', 'ADMIN']);
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;
const MAX_DETAIL_LENGTH = 200;

let incidents = new Map();
const USERS_BY_ID = new Map();

export class IncidentApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'IncidentApiError';
    this.status = status;
    this.errors = errors;
  }
}

const getAuthenticatedUser = () => {
  const session = readSession();

  if (!session) {
    throw new IncidentApiError('Token de autenticación requerido', 401);
  }

  if (!session.user || typeof session.user !== 'object') {
    throw new IncidentApiError('Sesión no válida', 401);
  }

  return session.user;
};

const getUserId = (user) => user._id ?? user.id ?? null;

const requireAllowedRole = (user) => {
  if (!ALLOWED_ROLES.has(user.role)) {
    throw new IncidentApiError('Permisos insuficientes', 403);
  }
};

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const isOption = (options, value) =>
  typeof value === 'string' && options.some((option) => option.value === value);

const validateIncidentInput = (input) => {
  const errors = {};
  const data = input && typeof input === 'object' ? input : {};

  if (!isNonEmptyString(data.title)) {
    errors.title = 'El título es obligatorio';
  }

  if (!isNonEmptyString(data.description)) {
    errors.description = 'La descripción es obligatoria';
  }

  if (!isNonEmptyString(data.category)) {
    errors.category = 'La categoría es obligatoria';
  } else if (!isOption(INCIDENT_OPTIONS.categories, data.category)) {
    errors.category = 'La categoría no es válida';
  }

  const location =
    data.location && typeof data.location === 'object' && !Array.isArray(data.location)
      ? data.location
      : null;

  if (!location) {
    errors.space = 'El espacio es obligatorio';
    errors.floor = 'La planta es obligatoria';
  } else {
    if (!isNonEmptyString(location.space)) {
      errors.space = 'El espacio es obligatorio';
    } else if (!isOption(INCIDENT_OPTIONS.spaces, location.space)) {
      errors.space = 'El espacio no es válido';
    }

    if (!isNonEmptyString(location.floor)) {
      errors.floor = 'La planta es obligatoria';
    } else if (!isOption(INCIDENT_OPTIONS.floors, location.floor)) {
      errors.floor = 'La planta no es válida';
    }

    if (location.detail !== undefined && location.detail !== null) {
      if (typeof location.detail !== 'string') {
        errors.detail = 'El detalle no es válido';
      } else if (location.detail.length > MAX_DETAIL_LENGTH) {
        errors.detail = `El detalle no puede superar los ${MAX_DETAIL_LENGTH} caracteres`;
      }
    }
  }

  return errors;
};

const createObjectId = () => {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

const cloneIncident = (incident) => ({
  ...incident,
  location: { ...incident.location },
});

const copyOptions = () => ({
  categories: INCIDENT_OPTIONS.categories.map((option) => ({ ...option })),
  spaces: INCIDENT_OPTIONS.spaces.map((option) => ({ ...option })),
  floors: INCIDENT_OPTIONS.floors.map((option) => ({ ...option })),
});

export const getIncidentOptions = async () => {
  getAuthenticatedUser();

  return copyOptions();
};

export const createIncident = async (input) => {
  const user = getAuthenticatedUser();
  requireAllowedRole(user);

  const errors = validateIncidentInput(input);

  if (Object.keys(errors).length > 0) {
    throw new IncidentApiError('Datos de la incidencia no válidos', 400, errors);
  }

  const reportedBy = getUserId(user);

  if (!reportedBy) {
    throw new IncidentApiError('Sesión no válida', 401);
  }

  USERS_BY_ID.set(reportedBy, {
    _id: reportedBy,
    name: user.name ?? 'Autor no disponible',
    role: user.role,
  });

  const now = new Date().toISOString();
  const detail =
    typeof input.location.detail === 'string' ? input.location.detail : '';
  const incident = {
    _id: createObjectId(),
    title: input.title,
    description: input.description,
    category: input.category,
    location: {
      space: input.location.space,
      floor: input.location.floor,
      detail,
    },
    status: 'PENDING',
    reportedBy,
    createdAt: now,
    updatedAt: now,
  };

  incidents.set(incident._id, incident);

  return { incident: cloneIncident(incident) };
};

export const getIncident = async (id) => {
  const user = getAuthenticatedUser();

  if (typeof id !== 'string' || !OBJECT_ID_PATTERN.test(id)) {
    throw new IncidentApiError('Identificador de incidencia no válido', 400);
  }

  const incident = incidents.get(id.toLowerCase());

  if (!incident) {
    throw new IncidentApiError('Incidencia no encontrada', 404);
  }

  const isOwner = incident.reportedBy === getUserId(user);
  const isManager = MANAGEMENT_ROLES.has(user.role);

  if (!isOwner && !isManager) {
    throw new IncidentApiError('Permisos insuficientes', 403);
  }

  return { incident: cloneIncident(incident) };
};

const toInboxIncident = (incident, user) => ({
  _id: incident._id,
  title: incident.title,
  category: incident.category,
  location: { ...incident.location },
  status: incident.status,
  createdAt: incident.createdAt,
  reportedBy: {
    _id: incident.reportedBy,
    name: user?.name ?? 'Autor no disponible',
    role: user?.role ?? 'STUDENT',
  },
  photo: incident.photo ?? null,
});

export const getMaintenanceInbox = async (order = 'asc') => {
  const user = getAuthenticatedUser();

  if (!MANAGEMENT_ROLES.has(user.role)) {
    throw new IncidentApiError('Permisos insuficientes', 403);
  }

  if (order !== 'asc' && order !== 'desc') {
    throw new IncidentApiError('El parámetro order no es válido', 400);
  }

  const direction = order === 'asc' ? 1 : -1;
  const sorted = [...incidents.values()].sort((a, b) =>
    a.createdAt === b.createdAt
      ? a._id.localeCompare(b._id) * direction
      : a.createdAt.localeCompare(b.createdAt) * direction,
  );

  return {
    incidents: sorted.map((incident) =>
      toInboxIncident(incident, USERS_BY_ID.get(incident.reportedBy)),
    ),
  };
};

export const resetIncidentMock = () => {
  incidents = new Map();
  USERS_BY_ID.clear();
};
