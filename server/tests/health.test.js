import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const pingMock = vi.hoisted(() => vi.fn());
const readyState = vi.hoisted(() => ({ value: 1 }));

vi.mock('mongoose', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    default: {
      ...actual.default,
      connection: {
        get readyState() {
          return readyState.value;
        },
        db: {
          admin: () => ({
            ping: pingMock,
          }),
        },
      },
    },
  };
});

import app from '../src/app.js';

describe('GET /api/health', () => {
  beforeEach(() => {
    readyState.value = 1;
    pingMock.mockReset();
  });

  it('devuelve 200 cuando MongoDB responde al ping', async () => {
    pingMock.mockResolvedValueOnce({ ok: 1 });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', db: 'up' });
    expect(pingMock).toHaveBeenCalledTimes(1);
  });

  it('devuelve 503 cuando el ping de MongoDB falla', async () => {
    pingMock.mockRejectedValueOnce(new Error('ping failed'));

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
    expect(pingMock).toHaveBeenCalledTimes(1);
  });
});
