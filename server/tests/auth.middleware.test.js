import { randomBytes } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { requireAuth, requireRole } from '../src/middlewares/auth.middleware.js';
import { errorHandler, notFoundHandler } from '../src/middlewares/errorHandler.js';

const TEST_JWT_SECRET = randomBytes(32).toString('hex');
const OTHER_JWT_SECRET = randomBytes(32).toString('hex');
const originalJwtSecret = process.env.JWT_SECRET;

const testApp = express();

testApp.get('/protected', requireAuth, (req, res) => {
  res.status(200).json({ user: req.user });
});

testApp.get('/admin', requireAuth, requireRole('ADMIN'), (req, res) => {
  res.status(200).json({ user: req.user });
});

testApp.get('/role-only', requireRole('ADMIN'), (_req, res) => {
  res.status(200).json({ ok: true });
});

testApp.use(notFoundHandler);
testApp.use(errorHandler);

const signToken = (payload, options = { subject: 'user-1' }) =>
  jwt.sign(payload, TEST_JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
    ...options,
  });

const toBase64Url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

const createUnsignedToken = (payload) =>
  `${toBase64Url({ alg: 'none', typ: 'JWT' })}.${toBase64Url(payload)}.`;

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
});

afterAll(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe('requireAuth', () => {
  it('devuelve 401 cuando falta la cabecera Authorization', async () => {
    const response = await request(testApp).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
  });

  it('devuelve 401 cuando el esquema no es Bearer', async () => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Token token-de-prueba');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token de autenticación requerido',
    });
  });

  it('devuelve 401 cuando el token está mal formado', async () => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer esto-no-es-un-jwt');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('devuelve 401 cuando la firma es incorrecta', async () => {
    const token = jwt.sign({ role: 'TEACHER' }, OTHER_JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '1h',
      subject: 'user-1',
    });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('devuelve 401 cuando el token ha caducado', async () => {
    const token = signToken({ role: 'TEACHER' }, { expiresIn: '-1s', subject: 'user-1' });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('devuelve 401 cuando el token usa alg none sin firma', async () => {
    const token = createUnsignedToken({ sub: 'user-1', role: 'TEACHER' });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('deja pasar un token válido y rellena req.user', async () => {
    const token = signToken({ role: 'TEACHER' });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: 'user-1', role: 'TEACHER' },
    });
  });

  it('devuelve 401 cuando el payload no incluye sub', async () => {
    const token = signToken({ role: 'TEACHER' }, {});

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('devuelve 401 cuando el payload incluye un rol desconocido', async () => {
    const token = signToken({ role: 'HACKER' });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Token inválido o caducado',
    });
  });

  it('devuelve 500 cuando JWT_SECRET no está configurado', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = signToken({ role: 'TEACHER' });
    delete process.env.JWT_SECRET;

    try {
      const response = await request(testApp)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Error interno del servidor',
      });
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe('requireRole', () => {
  it('lanza al configurarse con un rol desconocido', () => {
    expect(() => requireRole('ALUMNO')).toThrow('Rol desconocido: ALUMNO');
  });

  it('devuelve 401 cuando no hay usuario autenticado', async () => {
    const response = await request(testApp).get('/role-only');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Autenticación requerida',
    });
  });

  it('devuelve 403 cuando el rol no está permitido', async () => {
    const token = signToken({ role: 'TEACHER' });

    const response = await request(testApp)
      .get('/admin')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Permisos insuficientes',
    });
  });

  it('deja pasar cuando el rol está permitido', async () => {
    const token = signToken({ role: 'ADMIN' });

    const response = await request(testApp)
      .get('/admin')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: 'user-1', role: 'ADMIN' },
    });
  });
});
