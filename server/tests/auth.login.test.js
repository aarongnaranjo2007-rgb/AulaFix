import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const findOneMock = vi.hoisted(() => vi.fn());

vi.mock('../src/models/user.model.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    default: {
      findOne: findOneMock,
    },
  };
});

import app from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

const USER_ID = '507f1f77bcf86cd799439011';
const VALID_PASSWORD = 'MockPassword123!';
const TEST_JWT_SECRET = 'test-jwt-secret-for-login';
const originalEnv = {
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  USE_MOCK_AUTH: process.env.USE_MOCK_AUTH,
};

let passwordHash;
let selectMock;

const createUserDocument = (overrides = {}) => ({
  _id: USER_ID,
  name: 'Carmen López',
  email: 'carmen.teacher@aulafix.local',
  role: 'TEACHER',
  active: true,
  passwordHash,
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

const mockUserLookup = (user) => {
  selectMock = vi.fn().mockResolvedValue(user);
  findOneMock.mockReturnValue({ select: selectMock });
};

beforeAll(async () => {
  passwordHash = await hashPassword(VALID_PASSWORD);
});

beforeEach(() => {
  findOneMock.mockReset();
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  process.env.JWT_EXPIRES_IN = '8h';
  process.env.USE_MOCK_AUTH = 'true';
});

afterAll(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe('POST /api/auth/login', () => {
  it('devuelve token, expiresIn y usuario sin passwordHash con credenciales válidas', async () => {
    mockUserLookup(createUserDocument());

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: '  Carmen.Teacher@AulaFix.local ', password: VALID_PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.expiresIn).toBe('8h');
    expect(response.body.user).toEqual({
      _id: USER_ID,
      name: 'Carmen López',
      email: 'carmen.teacher@aulafix.local',
      role: 'TEACHER',
      active: true,
    });
    expect(findOneMock).toHaveBeenCalledWith({ email: 'carmen.teacher@aulafix.local' });
    expect(selectMock).toHaveBeenCalledWith('+passwordHash');

    const payload = jwt.verify(response.body.token, TEST_JWT_SECRET, { algorithms: ['HS256'] });
    expect(payload.sub).toBe(USER_ID);
    expect(payload.role).toBe('TEACHER');
  });

  it('devuelve 401 cuando el usuario no existe', async () => {
    mockUserLookup(null);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@aulafix.local', password: VALID_PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ status: 'error', message: 'Credenciales inválidas' });
  });

  it('devuelve 401 cuando la contraseña es incorrecta', async () => {
    mockUserLookup(createUserDocument());

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carmen.teacher@aulafix.local', password: 'OtraPassword123!' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ status: 'error', message: 'Credenciales inválidas' });
  });

  it('devuelve 401 cuando el usuario está inactivo', async () => {
    mockUserLookup(createUserDocument({ active: false }));

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carmen.teacher@aulafix.local', password: VALID_PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ status: 'error', message: 'Credenciales inválidas' });
  });

  it.each([
    ['falta el email', { password: VALID_PASSWORD }],
    ['falta la contraseña', { email: 'carmen.teacher@aulafix.local' }],
    ['el email no es un string', { email: { $ne: null }, password: VALID_PASSWORD }],
    ['la contraseña no es un string', { email: 'carmen.teacher@aulafix.local', password: 123 }],
  ])('devuelve 400 cuando %s', async (_case, body) => {
    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Email y contraseña son obligatorios',
    });
    expect(findOneMock).not.toHaveBeenCalled();
  });

  it('devuelve 503 cuando la autenticación mock está desactivada', async () => {
    process.env.USE_MOCK_AUTH = 'false';

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carmen.teacher@aulafix.local', password: VALID_PASSWORD });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error', message: 'Autenticación mock desactivada' });
    expect(findOneMock).not.toHaveBeenCalled();
  });

  it('devuelve 500 cuando JWT_SECRET no está configurado', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockUserLookup(createUserDocument());
    delete process.env.JWT_SECRET;

    try {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'carmen.teacher@aulafix.local', password: VALID_PASSWORD });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ status: 'error', message: 'Error interno del servidor' });
    } finally {
      consoleError.mockRestore();
    }
  });
});
