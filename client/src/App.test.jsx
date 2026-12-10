import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { createIncident } from './api/incidents.js';
import { SESSION_KEY } from './auth/session.js';

const MOCK_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  email: 'carmen.teacher@aulafix.local',
  role: 'TEACHER',
  active: true,
};

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

const createFetchMock = ({ me, health } = {}) =>
  vi.fn((url) => {
    if (url === '/api/auth/me') {
      if (me instanceof Error) {
        return Promise.reject(me);
      }

      return Promise.resolve(me ?? jsonResponse({ user: MOCK_USER }));
    }

    if (url === '/api/health') {
      if (health instanceof Error) {
        return Promise.reject(health);
      }

      return Promise.resolve(health ?? jsonResponse({}));
    }

    return Promise.reject(new Error(`URL no esperada: ${url}`));
  });

const renderApp = (initialEntries = ['/']) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>,
  );

const saveSession = (user = MOCK_USER) => {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: 'stored-token', user }),
  );
};

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  it('redirige a /login cuando se abre / sin sesión', async () => {
    const fetchMock = createFetchMock();
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/']);

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('redirige a /login cuando se abre /incidents/new sin sesión', async () => {
    const fetchMock = createFetchMock();
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/incidents/new']);

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('muestra el formulario de nueva incidencia con sesión', async () => {
    saveSession();
    vi.stubGlobal('fetch', createFetchMock());

    renderApp(['/incidents/new']);

    expect(
      await screen.findByRole('heading', { name: 'Nueva incidencia' }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('Espacio')).toBeInTheDocument();
  });

  it('redirige a /login cuando se abre /incidents/:id sin sesión', async () => {
    const fetchMock = createFetchMock();
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/incidents/6756b2c3d4e5f67890123456']);

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('muestra el detalle de una incidencia con sesión', async () => {
    saveSession();
    const { incident } = await createIncident({
      title: 'Proyector no enciende',
      description: 'El proyector no da señal.',
      category: 'IT_EQUIPMENT',
      location: { space: 'CLASSROOM', floor: 'FIRST' },
    });
    vi.stubGlobal('fetch', createFetchMock());

    renderApp([`/incidents/${incident._id}`]);

    expect(
      await screen.findByRole('heading', { name: 'Proyector no enciende' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Pendiente')).toBeInTheDocument();
  });

  it('restaura la sesión y muestra los datos actuales del usuario', async () => {
    saveSession({ name: 'Dato antiguo', role: 'STUDENT' });
    const fetchMock = createFetchMock({ me: jsonResponse({ user: MOCK_USER }) });
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/']);

    expect(await screen.findByText('Hola, Carmen López')).toBeInTheDocument();
    expect(screen.getByText('Rol: Profesor/a')).toBeInTheDocument();
    expect(await screen.findByText('La API responde y MongoDB también')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', {
      headers: { Authorization: 'Bearer stored-token' },
    });
    expect(JSON.parse(sessionStorage.getItem(SESSION_KEY))).toEqual({
      token: 'stored-token',
      user: MOCK_USER,
    });
  });

  it('limpia la sesión y vuelve a /login cuando /api/auth/me responde 401', async () => {
    saveSession();
    const fetchMock = createFetchMock({
      me: jsonResponse({ status: 'error', message: 'Token inválido o caducado' }, 401),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/']);

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', expect.any(Object));
  });

  it('muestra un error y no enseña contenido privado si falla la red al validar', async () => {
    saveSession();
    vi.stubGlobal('fetch', createFetchMock({ me: new Error('Network error') }));

    renderApp(['/']);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido validar la sesión',
    );
    expect(screen.queryByText('Hola, Carmen López')).not.toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('no muestra contenido privado mientras valida la sesión', async () => {
    saveSession();
    let resolveMe;
    const mePromise = new Promise((resolve) => {
      resolveMe = resolve;
    });
    const fetchMock = vi.fn((url) => {
      if (url === '/api/auth/me') {
        return mePromise;
      }

      if (url === '/api/health') {
        return Promise.resolve(jsonResponse({}));
      }

      return Promise.reject(new Error(`URL no esperada: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/']);

    expect(screen.getByRole('status')).toHaveTextContent('Comprobando sesión…');
    expect(screen.queryByText('Hola, Carmen López')).not.toBeInTheDocument();

    await act(async () => {
      resolveMe(jsonResponse({ user: MOCK_USER }));
    });

    expect(await screen.findByText('Hola, Carmen López')).toBeInTheDocument();
    expect(await screen.findByText('La API responde y MongoDB también')).toBeInTheDocument();
  });

  it('cierra la sesión y vuelve a /login', async () => {
    saveSession();
    vi.stubGlobal('fetch', createFetchMock());

    renderApp(['/']);

    expect(await screen.findByText('Hola, Carmen López')).toBeInTheDocument();
    await screen.findByText('La API responde y MongoDB también');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
