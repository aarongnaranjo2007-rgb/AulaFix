import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import Incident from '../src/models/incident.model.js';
import {
  DEFAULT_INCIDENT_STATUS,
  INCIDENT_CATEGORIES,
  INCIDENT_FLOORS,
  INCIDENT_SPACES,
  INCIDENT_STATUSES,
} from '../src/models/incident.constants.js';

const validIncident = {
  title: 'Proyector no enciende',
  description: 'El proyector del techo parpadea en rojo y no da señal HDMI.',
  category: 'IT_EQUIPMENT',
  location: {
    space: 'CLASSROOM',
    floor: 'FIRST',
    detail: 'Aula 104, mesa del profesor',
  },
  reportedBy: new mongoose.Types.ObjectId(),
};

describe('Incident model', () => {
  it('valida un documento correcto', () => {
    const incident = new Incident(validIncident);

    expect(incident.validateSync()).toBeUndefined();
  });

  it('aplica PENDING como estado por defecto', () => {
    const incident = new Incident(validIncident);

    expect(incident.status).toBe(DEFAULT_INCIDENT_STATUS);
    expect(incident.status).toBe('PENDING');
  });

  it('aplica trim a los campos de texto', () => {
    const incident = new Incident({
      ...validIncident,
      title: '  Proyector no enciende  ',
      description: '  El proyector del techo parpadea en rojo y no da señal HDMI.  ',
      location: {
        ...validIncident.location,
        detail: '  Aula 104, mesa del profesor  ',
      },
    });

    expect(incident.title).toBe('Proyector no enciende');
    expect(incident.description).toBe(
      'El proyector del techo parpadea en rojo y no da señal HDMI.',
    );
    expect(incident.location.detail).toBe('Aula 104, mesa del profesor');
  });

  it('falla la validación cuando falta el título', () => {
    const incident = new Incident({ ...validIncident, title: undefined });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.title).toBeDefined();
  });

  it('falla la validación cuando el título solo tiene espacios', () => {
    const incident = new Incident({ ...validIncident, title: '   ' });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.title).toBeDefined();
  });

  it('falla la validación cuando falta la descripción', () => {
    const incident = new Incident({ ...validIncident, description: undefined });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.description).toBeDefined();
  });

  it('falla la validación cuando falta la categoría', () => {
    const incident = new Incident({ ...validIncident, category: undefined });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.category).toBeDefined();
  });

  it('falla la validación cuando falta el espacio', () => {
    const incident = new Incident({
      ...validIncident,
      location: { ...validIncident.location, space: undefined },
    });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors['location.space']).toBeDefined();
  });

  it('falla la validación cuando falta la planta', () => {
    const incident = new Incident({
      ...validIncident,
      location: { ...validIncident.location, floor: undefined },
    });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors['location.floor']).toBeDefined();
  });

  it('falla la validación cuando falta reportedBy', () => {
    const incident = new Incident({ ...validIncident, reportedBy: undefined });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.reportedBy).toBeDefined();
  });

  it('falla la validación cuando la categoría no está permitida', () => {
    const incident = new Incident({ ...validIncident, category: 'NETWORK' });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.category).toBeDefined();
  });

  it('falla la validación cuando el espacio no está permitido', () => {
    const incident = new Incident({
      ...validIncident,
      location: { ...validIncident.location, space: 'PARKING' },
    });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors['location.space']).toBeDefined();
  });

  it('falla la validación cuando la planta no está permitida', () => {
    const incident = new Incident({
      ...validIncident,
      location: { ...validIncident.location, floor: 'FOURTH' },
    });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors['location.floor']).toBeDefined();
  });

  it('falla la validación cuando el estado no está permitido', () => {
    const incident = new Incident({ ...validIncident, status: 'OPEN' });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.status).toBeDefined();
  });

  it('falla la validación cuando el título es demasiado corto', () => {
    const incident = new Incident({ ...validIncident, title: 'PC' });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.title).toBeDefined();
  });

  it('falla la validación cuando el título es demasiado largo', () => {
    const incident = new Incident({ ...validIncident, title: 'a'.repeat(101) });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.title).toBeDefined();
  });

  it('falla la validación cuando el detalle supera los 200 caracteres', () => {
    const incident = new Incident({
      ...validIncident,
      location: { ...validIncident.location, detail: 'a'.repeat(201) },
    });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors['location.detail']).toBeDefined();
  });

  it('falla la validación cuando reportedBy no es un ObjectId válido', () => {
    const incident = new Incident({ ...validIncident, reportedBy: 'not-an-id' });

    const error = incident.validateSync();

    expect(error).toBeDefined();
    expect(error.errors.reportedBy).toBeDefined();
  });

  it('no incluye __v ni _id dentro de location en toJSON()', () => {
    const incident = new Incident(validIncident);

    const json = incident.toJSON();

    expect(json).not.toHaveProperty('__v');
    expect(json.location).not.toHaveProperty('_id');
  });

  it('expone las claves esperadas en toJSON()', () => {
    const incident = new Incident(validIncident);

    const json = incident.toJSON();

    expect(Object.keys(json).sort()).toEqual(
      ['_id', 'category', 'description', 'location', 'reportedBy', 'status', 'title'].sort(),
    );
    expect(Object.keys(json.location).sort()).toEqual(['detail', 'floor', 'space'].sort());
  });

  it('no incluye campos desconocidos en toJSON()', () => {
    const incident = new Incident({ ...validIncident, foo: 'bar' });

    const json = incident.toJSON();

    expect(json).not.toHaveProperty('foo');
  });

  it('declara las listas fijas y los índices del contrato', () => {
    expect(INCIDENT_STATUSES).toEqual([
      'PENDING',
      'IN_REVIEW',
      'IN_REPAIR',
      'RESOLVED',
      'DISMISSED',
    ]);
    expect(INCIDENT_CATEGORIES).toEqual([
      'ELECTRICITY',
      'PLUMBING',
      'FURNITURE',
      'IT_EQUIPMENT',
      'CLEANING',
      'OTHER',
    ]);
    expect(INCIDENT_SPACES).toEqual([
      'CLASSROOM',
      'LAB',
      'LIBRARY',
      'GYM',
      'CAFETERIA',
      'RESTROOMS',
      'CORRIDOR',
      'COURTYARD',
      'OTHER',
    ]);
    expect(INCIDENT_FLOORS).toEqual(['GROUND', 'FIRST', 'SECOND', 'THIRD', 'OUTDOOR']);

    expect(Incident.schema.path('status').defaultValue).toBe('PENDING');
    expect(Incident.schema.path('status').enumValues).toEqual(INCIDENT_STATUSES);
    expect(Incident.schema.path('category').enumValues).toEqual(INCIDENT_CATEGORIES);
    expect(Incident.schema.path('createdAt')).toBeDefined();
    expect(Incident.schema.path('updatedAt')).toBeDefined();

    const indexes = Incident.schema.indexes().map(([fields]) => fields);
    expect(indexes).toContainEqual({ status: 1, 'location.space': 1 });
    expect(indexes).toContainEqual({ reportedBy: 1, createdAt: -1 });
  });
});
