import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const findByIdMock = vi.hoisted(() => vi.fn());

vi.mock('../src/models/user.model.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    default: {
      findById: findByIdMock,
    },
  };
});

import app from '../src/app.js';

const USER_ID = '507f1f77bcf86cd799439011';
const TEST_JWT_SECRET = 'test-jwt-secret-for-me';
const originalJwtSecret = process.env.JWT_SECRET;

const createUserDocument = (overrides = {}) => ({
  _id: USER_ID,
  name: 'Carmen López',
  email: 'carmen.teacher@aulafix.local',
  role: 'TEACHER',
  active: true,
  passwordHash: 'scrypt$salt$hash',
  toJSON() {
    return {
      _id: this._id,
      name: this.name,
      email: this.email,
      role: this.role,
      active: this.active,
    };
  },
  ...overrides,
});

const signToken = (payload = { role: 'TEACHER' }, options = { subject: USER_ID }) =>
  jwt.sign(payload, TEST_JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
    ...options,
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
  it('devuelve 401 cuando falta el token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el token es inválido', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token-invalido');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el sub del token no es un ObjectId válido', async () => {
    const token = signToken({ role: 'TEACHER' }, { subject: 'user-1' });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('devuelve 401 cuando el usuario no existe', async () => {
    findByIdMock.mockResolvedValue(null);
    const token = signToken();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).toHaveBeenCalledWith(USER_ID);
  });

  it('devuelve 401 cuando el usuario está inactivo', async () => {
    findByIdMock.mockResolvedValue(createUserDocument({ active: false }));
    const token = signToken();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
    expect(findByIdMock).toHaveBeenCalledWith(USER_ID);
  });

  it('devuelve 200 y el usuario sin passwordHash con un token válido', async () => {
    findByIdMock.mockResolvedValue(createUserDocument());
    const token = signToken();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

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
});
