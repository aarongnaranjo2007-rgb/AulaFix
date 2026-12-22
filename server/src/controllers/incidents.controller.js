import mongoose from 'mongoose';
import Incident from '../models/incident.model.js';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_OPTIONS,
  INCIDENT_FLOOR_OPTIONS,
  INCIDENT_FLOORS,
  INCIDENT_SPACE_OPTIONS,
  INCIDENT_SPACES,
} from '../models/incident.constants.js';

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 100;
const MIN_DESCRIPTION_LENGTH = 10;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_DETAIL_LENGTH = 200;

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const validateIncidentInput = (input) => {
  const errors = {};
  const data = isPlainObject(input) ? input : {};

  if (!isNonEmptyString(data.title)) {
    errors.title = 'El título es obligatorio';
  } else {
    const titleLength = data.title.trim().length;

    if (titleLength < MIN_TITLE_LENGTH) {
      errors.title = 'El título debe tener al menos 3 caracteres';
    } else if (titleLength > MAX_TITLE_LENGTH) {
      errors.title = 'El título no puede superar los 100 caracteres';
    }
  }

  if (!isNonEmptyString(data.description)) {
    errors.description = 'La descripción es obligatoria';
  } else {
    const descriptionLength = data.description.trim().length;

    if (descriptionLength < MIN_DESCRIPTION_LENGTH) {
      errors.description = 'La descripción debe tener al menos 10 caracteres';
    } else if (descriptionLength > MAX_DESCRIPTION_LENGTH) {
      errors.description = 'La descripción no puede superar los 1000 caracteres';
    }
  }

  if (!isNonEmptyString(data.category)) {
    errors.category = 'La categoría es obligatoria';
  } else if (!INCIDENT_CATEGORIES.includes(data.category)) {
    errors.category = 'La categoría no es válida';
  }

  const location = isPlainObject(data.location) ? data.location : null;

  if (!location) {
    errors.space = 'El espacio es obligatorio';
    errors.floor = 'La planta es obligatoria';
  } else {
    if (!isNonEmptyString(location.space)) {
      errors.space = 'El espacio es obligatorio';
    } else if (!INCIDENT_SPACES.includes(location.space)) {
      errors.space = 'El espacio no es válido';
    }

    if (!isNonEmptyString(location.floor)) {
      errors.floor = 'La planta es obligatoria';
    } else if (!INCIDENT_FLOORS.includes(location.floor)) {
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

export const getIncidentOptions = async (_req, res) => {
  return res.status(200).json({
    categories: INCIDENT_CATEGORY_OPTIONS.map((option) => ({ ...option })),
    spaces: INCIDENT_SPACE_OPTIONS.map((option) => ({ ...option })),
    floors: INCIDENT_FLOOR_OPTIONS.map((option) => ({ ...option })),
  });
};

export const createIncident = async (req, res) => {
  const errors = validateIncidentInput(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Datos de la incidencia no válidos',
      errors,
    });
  }

  const { title, description, category, location } = req.body;
  const detail = typeof location.detail === 'string' ? location.detail : '';

  const incident = await Incident.create({
    title: title.trim(),
    description: description.trim(),
    category,
    location: {
      space: location.space,
      floor: location.floor,
      detail,
    },
    status: 'PENDING',
    reportedBy: req.user.id,
  });

  return res.status(201).json({
    incident: incident.toJSON(),
  });
};

const MAINTENANCE_SORT_ORDERS = Object.freeze({ asc: 1, desc: -1 });

const toInboxAuthor = (reportedBy) => {
  if (!reportedBy || typeof reportedBy !== 'object') {
    return null;
  }

  return {
    _id: reportedBy._id,
    name: reportedBy.name,
    role: reportedBy.role,
  };
};

const toInboxIncident = (incident) => ({
  _id: incident._id,
  title: incident.title,
  category: incident.category,
  location: incident.location,
  status: incident.status,
  createdAt: incident.createdAt,
  reportedBy: toInboxAuthor(incident.reportedBy),
  photo: incident.photo ?? null,
});

export const getMaintenanceInbox = async (req, res) => {
  const requestedOrder = req.query.order ?? 'asc';
  const order = MAINTENANCE_SORT_ORDERS[requestedOrder];

  if (order === undefined) {
    throw createHttpError(400, 'El parámetro order no es válido');
  }

  const incidents = await Incident.find({})
    .sort({ createdAt: order, _id: order })
    .populate('reportedBy', 'name role');

  return res.status(200).json({
    incidents: incidents.map(toInboxIncident),
  });
};

export const getMyIncidents = async (req, res) => {
  const reportedBy = req.user?.id;

  if (!mongoose.isValidObjectId(reportedBy)) {
    throw createHttpError(401, 'Token inválido o caducado');
  }

  const incidents = await Incident.find({ reportedBy }).sort({ createdAt: -1 });

  return res.status(200).json({
    incidents: incidents.map((incident) => incident.toJSON()),
  });
};

export const getIncident = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'Identificador de incidencia no válido');
  }

  const incident = await Incident.findById(id);

  if (!incident) {
    throw createHttpError(404, 'Incidencia no encontrada');
  }

  const isOwner = incident.reportedBy.toString() === req.user.id;
  const isManager = req.user.role === 'MAINTENANCE' || req.user.role === 'ADMIN';

  if (!isOwner && !isManager) {
    throw createHttpError(403, 'Permisos insuficientes');
  }

  return res.status(200).json({
    incident: incident.toJSON(),
  });
};
