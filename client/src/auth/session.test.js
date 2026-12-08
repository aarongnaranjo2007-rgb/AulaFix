import { beforeEach, describe, expect, it } from 'vitest';
import { SESSION_KEY, clearSession, readSession, saveSession } from './session.js';

const session = {
  token: 'token-123',
  user: { name: 'Carmen López', role: 'TEACHER' },
};

describe('session storage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('guarda y lee la sesión', () => {
    saveSession(session);

    expect(readSession()).toEqual(session);
  });

  it('devuelve null si no hay sesión', () => {
    expect(readSession()).toBeNull();
  });

  it('devuelve null si el contenido no es JSON válido', () => {
    sessionStorage.setItem(SESSION_KEY, 'no-es-json');

    expect(readSession()).toBeNull();
  });

  it('devuelve null si faltan token o user', () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'token-123' }));

    expect(readSession()).toBeNull();
  });

  it('elimina la sesión', () => {
    saveSession(session);

    clearSession();

    expect(readSession()).toBeNull();
  });
});
