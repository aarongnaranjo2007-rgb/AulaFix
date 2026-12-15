import mongoose from 'mongoose';
import {
  DEFAULT_INCIDENT_STATUS,
  INCIDENT_CATEGORIES,
  INCIDENT_FLOORS,
  INCIDENT_SPACES,
  INCIDENT_STATUSES,
} from './incident.constants.js';

const locationSchema = new mongoose.Schema(
  {
    space: {
      type: String,
      required: [true, 'El espacio es obligatorio'],
      enum: {
        values: INCIDENT_SPACES,
        message: 'El espacio no es válido',
      },
    },
    floor: {
      type: String,
      required: [true, 'La planta es obligatoria'],
      enum: {
        values: INCIDENT_FLOORS,
        message: 'La planta no es válida',
      },
    },
    detail: {
      type: String,
      trim: true,
      maxlength: [200, 'El detalle no puede superar los 200 caracteres'],
    },
  },
  { _id: false },
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'El título es obligatorio'],
      trim: true,
      minlength: [3, 'El título debe tener al menos 3 caracteres'],
      maxlength: [100, 'El título no puede superar los 100 caracteres'],
    },
    description: {
      type: String,
      required: [true, 'La descripción es obligatoria'],
      trim: true,
      minlength: [10, 'La descripción debe tener al menos 10 caracteres'],
      maxlength: [1000, 'La descripción no puede superar los 1000 caracteres'],
    },
    category: {
      type: String,
      required: [true, 'La categoría es obligatoria'],
      enum: {
        values: INCIDENT_CATEGORIES,
        message: 'La categoría no es válida',
      },
    },
    location: {
      type: locationSchema,
      required: [true, 'La ubicación es obligatoria'],
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'El estado no es válido',
      },
      default: DEFAULT_INCIDENT_STATUS,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El usuario que reporta es obligatorio'],
    },
  },
  {
    timestamps: true,
  },
);

incidentSchema.index({ status: 1, 'location.space': 1 });
incidentSchema.index({ reportedBy: 1, createdAt: -1 });

incidentSchema.set('toJSON', {
  transform: (_document, returnedObject) => {
    delete returnedObject.__v;
    return returnedObject;
  },
});

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
