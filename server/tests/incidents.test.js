import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { createMock, findByIdMock, findMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  findByIdMock: vi.fn(),
  findMock: vi.fn(),
}));

vi.mock('../src/models/incident.model.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    default: {
      create: createMock,
      findById: findByIdMock,
      find: findMock,
    },
  };
});

import app from '../src/app.js';

const REPORTER_ID = '507f1f77bcf86cd799439011';
const OTHER_USER_ID = '507f1f77bcf86cd799439012';
const INCIDENT_ID = '65f1a2b3c4d5e6f7a8b9c0d1';
const TEST_JWT_SECRET = 'test-jwt-secret-for-incidents';
const originalJwtSecret = process.env.JWT_SECRET;

const createIncidentDocument = (overrides = {}) => ({
  _id: INCIDENT_ID,
  title: 'Proyector no enciende',
  description: 'El proyector del aula no responde al botón de encendido.',
  category: 'IT_EQUIPMENT',
  location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 101' },
  status: 'PENDING',
  reportedBy: REPORTER_ID,
  createdAt: '2026-03-10T10:00:00.000Z',
  updatedAt: '2026-03-10T10:00:00.000Z',
  toJSON() {
    return {
      _id: this._id,
      title: this.title,
      description: this.description,
      category: this.category,
      location: this.location,
      status: this.status,
      reportedBy: this.reportedBy,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  },
  ...overrides,
});

const signToken = (payload = { role: 'TEACHER' }, options = { subject: REPORTER_ID }) =>
  jwt.sign(payload, TEST_JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
    ...options,
  });

const validIncidentPayload = (overrides = {}) => ({
  title: 'Proyector no enciende',
  description: 'El proyector del aula no responde al botón de encendido.',
  category: 'IT_EQUIPMENT',
  location: {
    space: 'CLASSROOM',
    floor: 'FIRST',
    detail: 'Aula 101',
  },
  ...overrides,
});

beforeEach(() => {
  createMock.mockReset();
  findByIdMock.mockReset();
  findMock.mockReset();
  process.env.JWT_SECRET = TEST_JWT_SECRET;
});

afterAll(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe('GET /api/incidents/options', () => {
  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).get('/api/incidents/options');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
  });

  it('devuelve 200 con las opciones de categoría, espacio y planta', async () => {
    const token = signToken();

    const response = await request(app)
      .get('/api/incidents/options')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      categories: [
        { value: 'ELECTRICITY', label: 'Electricidad' },
        { value: 'PLUMBING', label: 'Fontanería' },
        { value: 'FURNITURE', label: 'Mobiliario y cerrajería' },
        { value: 'IT_EQUIPMENT', label: 'Equipos TIC' },
        { value: 'CLEANING', label: 'Limpieza' },
        { value: 'OTHER', label: 'Otros' },
      ],
      spaces: [
        { value: 'CLASSROOM', label: 'Aula' },
        { value: 'LAB', label: 'Laboratorio / Taller' },
        { value: 'LIBRARY', label: 'Biblioteca' },
        { value: 'GYM', label: 'Gimnasio / Pista' },
        { value: 'CAFETERIA', label: 'Cafetería' },
        { value: 'RESTROOMS', label: 'Aseos' },
        { value: 'CORRIDOR', label: 'Pasillo' },
        { value: 'COURTYARD', label: 'Patio / Exteriores' },
        { value: 'OTHER', label: 'Otro espacio' },
      ],
      floors: [
        { value: 'GROUND', label: 'Planta baja' },
        { value: 'FIRST', label: 'Primera planta' },
        { value: 'SECOND', label: 'Segunda planta' },
        { value: 'THIRD', label: 'Tercera planta' },
        { value: 'OUTDOOR', label: 'Exterior' },
      ],
    });
  });
});

describe('POST /api/incidents', () => {
  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).post('/api/incidents').send(validIncidentPayload());

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it('devuelve 400 con mapa de errores cuando faltan o son inválidos los campos', async () => {
    const token = signToken();

    const response = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'ab',
        description: 'corta',
        category: 'INVALID',
        location: {
          space: 'NOPE',
          floor: '',
          detail: 'x'.repeat(201),
        },
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Datos de la incidencia no válidos',
      errors: {
        title: 'El título debe tener al menos 3 caracteres',
        description: 'La descripción debe tener al menos 10 caracteres',
        category: 'La categoría no es válida',
        space: 'El espacio no es válido',
        floor: 'La planta es obligatoria',
        detail: 'El detalle no puede superar los 200 caracteres',
      },
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it('devuelve 400 cuando faltan campos obligatorios', async () => {
    const token = signToken();

    const response = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Datos de la incidencia no válidos',
      errors: {
        title: 'El título es obligatorio',
        description: 'La descripción es obligatoria',
        category: 'La categoría es obligatoria',
        space: 'El espacio es obligatorio',
        floor: 'La planta es obligatoria',
      },
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it('crea la incidencia con reportedBy del token y estado PENDING, ignorando el body', async () => {
    const token = signToken({ role: 'STUDENT' }, { subject: REPORTER_ID });
    createMock.mockResolvedValue(createIncidentDocument({ reportedBy: REPORTER_ID }));

    const response = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...validIncidentPayload(),
        reportedBy: OTHER_USER_ID,
        status: 'RESOLVED',
      });

    expect(response.status).toBe(201);
    expect(createMock).toHaveBeenCalledWith({
      title: 'Proyector no enciende',
      description: 'El proyector del aula no responde al botón de encendido.',
      category: 'IT_EQUIPMENT',
      location: {
        space: 'CLASSROOM',
        floor: 'FIRST',
        detail: 'Aula 101',
      },
      status: 'PENDING',
      reportedBy: REPORTER_ID,
    });
    expect(response.body).toEqual({
      incident: {
        _id: INCIDENT_ID,
        title: 'Proyector no enciende',
        description: 'El proyector del aula no responde al botón de encendido.',
        category: 'IT_EQUIPMENT',
        location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 101' },
        status: 'PENDING',
        reportedBy: REPORTER_ID,
        createdAt: '2026-03-10T10:00:00.000Z',
        updatedAt: '2026-03-10T10:00:00.000Z',
      },
    });
  });
});

describe('GET /api/incidents/mine', () => {
  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).get('/api/incidents/mine');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
    expect(findMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el id del token no es un ObjectId válido', async () => {
    const token = signToken({ role: 'STUDENT' }, { subject: 'not-a-valid-object-id' });

    const response = await request(app)
      .get('/api/incidents/mine')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findMock).not.toHaveBeenCalled();
  });

  it('devuelve 200 con array vacío cuando el usuario no tiene incidencias', async () => {
    const sortMock = vi.fn().mockResolvedValue([]);
    findMock.mockReturnValue({ sort: sortMock });
    const token = signToken({ role: 'STUDENT' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get('/api/incidents/mine')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ incidents: [] });
    expect(findMock).toHaveBeenCalledWith({ reportedBy: REPORTER_ID });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('devuelve 200 solo con las incidencias del usuario autenticado', async () => {
    const ownIncident = createIncidentDocument({ reportedBy: REPORTER_ID });
    const sortMock = vi.fn().mockResolvedValue([ownIncident]);
    findMock.mockReturnValue({ sort: sortMock });
    const token = signToken({ role: 'TEACHER' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get('/api/incidents/mine')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      incidents: [
        {
          _id: INCIDENT_ID,
          title: 'Proyector no enciende',
          description: 'El proyector del aula no responde al botón de encendido.',
          category: 'IT_EQUIPMENT',
          location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 101' },
          status: 'PENDING',
          reportedBy: REPORTER_ID,
          createdAt: '2026-03-10T10:00:00.000Z',
          updatedAt: '2026-03-10T10:00:00.000Z',
        },
      ],
    });
    expect(findMock).toHaveBeenCalledTimes(1);
    expect(findMock).toHaveBeenCalledWith({ reportedBy: REPORTER_ID });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('ignora un reportedBy pasado por query y filtra por el id del token', async () => {
    const sortMock = vi.fn().mockResolvedValue([]);
    findMock.mockReturnValue({ sort: sortMock });
    const token = signToken({ role: 'STUDENT' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get('/api/incidents/mine')
      .query({ reportedBy: OTHER_USER_ID })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ incidents: [] });
    expect(findMock).toHaveBeenCalledWith({ reportedBy: REPORTER_ID });
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });
});

describe('GET /api/incidents/:id', () => {
  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).get(`/api/incidents/${INCIDENT_ID}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 400 cuando el id no es un ObjectId válido', async () => {
    const token = signToken();

    const response = await request(app)
      .get('/api/incidents/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Identificador de incidencia no válido',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 404 cuando la incidencia no existe', async () => {
    findByIdMock.mockResolvedValue(null);
    const token = signToken({ role: 'ADMIN' }, { subject: OTHER_USER_ID });

    const response = await request(app)
      .get(`/api/incidents/${INCIDENT_ID}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Incidencia no encontrada',
    });
    expect(findByIdMock).toHaveBeenCalledWith(INCIDENT_ID);
  });

  it('devuelve 403 cuando un STUDENT intenta leer una incidencia de otro usuario', async () => {
    findByIdMock.mockResolvedValue(createIncidentDocument({ reportedBy: OTHER_USER_ID }));
    const token = signToken({ role: 'STUDENT' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get(`/api/incidents/${INCIDENT_ID}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Permisos insuficientes',
    });
    expect(findByIdMock).toHaveBeenCalledWith(INCIDENT_ID);
  });

  it('devuelve 200 cuando quien la creó consulta su incidencia', async () => {
    findByIdMock.mockResolvedValue(createIncidentDocument({ reportedBy: REPORTER_ID }));
    const token = signToken({ role: 'TEACHER' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get(`/api/incidents/${INCIDENT_ID}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      incident: {
        _id: INCIDENT_ID,
        title: 'Proyector no enciende',
        description: 'El proyector del aula no responde al botón de encendido.',
        category: 'IT_EQUIPMENT',
        location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 101' },
        status: 'PENDING',
        reportedBy: REPORTER_ID,
        createdAt: '2026-03-10T10:00:00.000Z',
        updatedAt: '2026-03-10T10:00:00.000Z',
      },
    });
    expect(findByIdMock).toHaveBeenCalledWith(INCIDENT_ID);
  });

  it('devuelve 200 cuando MAINTENANCE consulta una incidencia de otro usuario', async () => {
    findByIdMock.mockResolvedValue(createIncidentDocument({ reportedBy: OTHER_USER_ID }));
    const token = signToken({ role: 'MAINTENANCE' }, { subject: REPORTER_ID });

    const response = await request(app)
      .get(`/api/incidents/${INCIDENT_ID}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.incident._id).toBe(INCIDENT_ID);
    expect(findByIdMock).toHaveBeenCalledWith(INCIDENT_ID);
  });
});
