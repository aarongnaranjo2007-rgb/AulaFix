import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../auth/authContext.js';
import HomePage from './HomePage.jsx';

const MOCK_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  role: 'TEACHER',
};

const renderHome = (overrides = {}) => {
  const value = {
    status: 'authenticated',
    user: MOCK_USER,
    errorMessage: '',
    login: vi.fn(),
    logout: vi.fn(),
    retryValidation: vi.fn(),
    ...overrides,
  };

  render(
    <MemoryRouter>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/incidents/new" element={<p>Formulario de incidencia</p>} />
          <Route path="/maintenance" element={<p>Bandeja de mantenimiento</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  return value;
};

describe('HomePage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('muestra el nombre y el rol del usuario en español', async () => {
    renderHome();

    expect(screen.getByRole('heading', { name: 'AulaFix' })).toBeInTheDocument();
    expect(screen.getByText('Hola, Carmen López')).toBeInTheDocument();
    expect(screen.getByText('Rol: Profesor/a')).toBeInTheDocument();
    expect(
      await screen.findByText('La API responde y MongoDB también'),
    ).toBeInTheDocument();
  });

  it('llama a logout al pulsar Cerrar sesión', async () => {
    const { logout } = renderHome();

    await screen.findByText('La API responde y MongoDB también');
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('enlaza a la pantalla de nueva incidencia', async () => {
    renderHome();

    await screen.findByText('La API responde y MongoDB también');
    const link = screen.getByRole('link', { name: 'Nueva incidencia' });

    expect(link).toHaveAttribute('href', '/incidents/new');

    fireEvent.click(link);

    expect(
      await screen.findByText('Formulario de incidencia'),
    ).toBeInTheDocument();
  });

  it.each([
    ['MAINTENANCE', 'Mantenimiento'],
    ['ADMIN', 'Administrador'],
  ])('enlaza a la bandeja para el rol %s', async (role) => {
    renderHome({ user: { ...MOCK_USER, role } });

    await screen.findByText('La API responde y MongoDB también');

    const link = screen.getByRole('link', { name: 'Bandeja de mantenimiento' });
    expect(link).toHaveAttribute('href', '/maintenance');
  });

  it.each(['STUDENT', 'TEACHER'])(
    'no enlaza a la bandeja para el rol %s',
    async (role) => {
      renderHome({ user: { ...MOCK_USER, role } });

      await screen.findByText('La API responde y MongoDB también');

      expect(
        screen.queryByRole('link', { name: 'Bandeja de mantenimiento' }),
      ).not.toBeInTheDocument();
    },
  );

  it.each([
    ['200', { ok: true, status: 200 }, 'La API responde y MongoDB también'],
    [
      '503',
      { ok: false, status: 503 },
      'La API responde, pero MongoDB no está disponible',
    ],
    ['500', { ok: false, status: 500 }, 'No se ha podido consultar la API'],
  ])(
    'muestra el mensaje de salud cuando la API responde %s',
    async (_case, response, expected) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

      renderHome();

      expect(await screen.findByText(expected)).toBeInTheDocument();
    },
  );

  it('muestra el mensaje de salud cuando falla la red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    renderHome();

    expect(
      await screen.findByText('No se ha podido consultar la API'),
    ).toBeInTheDocument();
  });
});
