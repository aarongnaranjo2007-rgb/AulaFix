import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import app from '../src/app.js';
import { errorHandler, notFoundHandler } from '../src/middlewares/errorHandler.js';

describe('Manejo de errores y rutas inexistentes', () => {
  it('devuelve 404 en JSON cuando la ruta no existe', async () => {
    const response = await request(app).get('/api/ruta-que-no-existe');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Ruta no encontrada',
    });
  });

  it('devuelve 500 en JSON cuando un controlador async lanza un error', async () => {
    // Usa una mini app para demostrar que Express 5 propaga automáticamente
    // los errores lanzados por controladores async al errorHandler, sin try/catch.
    const testApp = express();
    testApp.get('/boom', async () => {
      throw new Error('boom');
    });
    testApp.use(notFoundHandler);
    testApp.use(errorHandler);

    const response = await request(testApp).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Error interno del servidor',
    });
  });
});
