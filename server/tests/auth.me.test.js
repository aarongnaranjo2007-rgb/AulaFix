import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const findByIdMock = vi.hoisted(() => vi.fn());

vi.mock('../src/models/user.model.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    default: { findById: findByIdMock },
  };
});

import app from '../src/app.js';

const USER_ID = '507f1f77bcf86cd799439011';
const TEST_JWT_SECRET = 'test-jwt-secret-for-me';
const originalJwtSecret = process.env.JWT_SECRET;

const createUserDocument = (overrides = {}) => {
  const user = {
    _id: USER_ID,
    name: 'Carmen López',
    email: 'carmen.teacher@aulafix.local',
    role: 'TEACHER',
    active: true,
    passwordHash: 'scrypt$sal$hash',
    ...overrides,
  };

  user.toJSON = function toJSON() {
    const returnedObject = { ...this };
    delete returnedObject.passwordHash;
    delete returnedObject.toJSON;
    return returnedObject;
  };

  return user;
};

const signToken = ({ role = 'TEACHER', subject = USER_ID, expiresIn = '1h' } = {}) =>
  jwt.sign({ role }, TEST_JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn,
    subject,
  });

beforeEach(() => {
  findByIdMock.mockReset();
  process.env.JWT_SECRET = TEST_JWT_SECRET;
});

afterAll(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe('GET /api/auth/me', () => {
  it('devuelve el usuario actual sin passwordHash con un token válido', async () => {
    findByIdMock.mockResolvedValue(createUserDocument());

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: {
        _id: USER_ID,
        name: 'Carmen López',
        email: 'carmen.teacher@aulafix.local',
        role: 'TEACHER',
        active: true,
      },
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(findByIdMock).toHaveBeenCalledWith(USER_ID);
  });

  it('devuelve el rol actual de MongoDB aunque el token tenga otro rol', async () => {
    findByIdMock.mockResolvedValue(createUserDocument({ role: 'ADMIN' }));

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken({ role: 'STUDENT' })}`);

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('ADMIN');
  });

  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el token no es válido', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer esto-no-es-un-jwt');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el token ha caducado', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken({ expiresIn: '-1s' })}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el usuario no existe', async () => {
    findByIdMock.mockResolvedValue(null);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken()}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Sesión no válida',
    });
  });

  it('devuelve 401 cuando el usuario está inactivo', async () => {
    findByIdMock.mockResolvedValue(createUserDocument({ active: false }));

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken()}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Sesión no válida',
    });
  });

  it('devuelve 401 cuando el sub no es un ObjectId válido', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken({ subject: 'not-an-object-id' })}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Sesión no válida',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el sub tiene 12 caracteres', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signToken({ subject: '123456789012' })}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Sesión no válida',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });
});
