import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IncidentApiError } from '../api/incidents.js';
import { AuthContext } from '../auth/authContext.js';
import AuthProvider from '../auth/AuthProvider.jsx';
import ProtectedRoute from '../auth/ProtectedRoute.jsx';
import { SESSION_KEY, saveSession } from '../auth/session.js';
import MaintenanceInboxPage from './MaintenanceInboxPage.jsx';

const apiMocks = vi.hoisted(() => ({
  getMaintenanceInbox: vi.fn(),
  getIncidentOptions: vi.fn(),
}));

vi.mock('../api/incidents.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    getMaintenanceInbox: apiMocks.getMaintenanceInbox,
    getIncidentOptions: apiMocks.getIncidentOptions,
  };
});

const OPTIONS = {
  categories: [{ value: 'IT_EQUIPMENT', label: 'Equipos TIC' }],
  spaces: [{ value: 'CLASSROOM', label: 'Aula' }],
  floors: [{ value: 'FIRST', label: 'Primera planta' }],
};

const BASE_INCIDENT = {
  _id: '6756b2c3d4e5f67890123456',
  title: 'Proyector no enciende',
  category: 'IT_EQUIPMENT',
  location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 104' },
  status: 'PENDING',
  createdAt: '2026-12-09T12:00:00.000Z',
  reportedBy: { _id: '507f1f77bcf86cd799439011', name: 'Ana García', role: 'STUDENT' },
  photo: null,
};

const logoutMock = vi.fn();

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/maintenance']}>
      <AuthContext.Provider value={{ logout: logoutMock }}>
        <Routes>
          <Route path="/maintenance" element={<MaintenanceInboxPage />} />
          <Route path="/incidents/:id" element={<p>Detalle de incidencia</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

const renderProtectedPage = () => {
  const user = { _id: BASE_INCIDENT.reportedBy._id, name: 'Luis', role: 'STUDENT' };
  saveSession({ token: 'test-token', user });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(jsonResponse({ user })),
  );

  render(
    <MemoryRouter initialEntries={['/maintenance']}>
      <Routes>
        <Route element={<AuthProvider />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/maintenance" element={<MaintenanceInboxPage />} />
          </Route>
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  sessionStorage.clear();
  logoutMock.mockReset();
  apiMocks.getMaintenanceInbox.mockReset();
  apiMocks.getIncidentOptions.mockReset();
  apiMocks.getIncidentOptions.mockResolvedValue(OPTIONS);
  apiMocks.getMaintenanceInbox.mockResolvedValue({ incidents: [] });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MaintenanceInboxPage', () => {
  it('muestra el estado de carga', () => {
    apiMocks.getMaintenanceInbox.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando incidencias…');
  });

  it('muestra el estado vacío cuando no hay incidencias', async () => {
    renderPage();

    expect(
      await screen.findByText('No hay incidencias pendientes en la bandeja.'),
    ).toBeInTheDocument();
    expect(apiMocks.getMaintenanceInbox).toHaveBeenCalledWith('asc');
  });

  it('muestra los datos de la bandeja y enlaza al detalle', async () => {
    apiMocks.getMaintenanceInbox.mockResolvedValue({
      incidents: [{ ...BASE_INCIDENT }],
    });

    renderPage();

    const link = await screen.findByRole('link', { name: BASE_INCIDENT.title });
    expect(link).toHaveAttribute('href', `/incidents/${BASE_INCIDENT._id}`);
    expect(screen.getByText('Aula · Primera planta · Aula 104')).toBeInTheDocument();
    expect(screen.getByText('Equipos TIC')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Ana García')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('muestra la foto cuando llega como string o como objeto con url', async () => {
    apiMocks.getMaintenanceInbox.mockResolvedValue({
      incidents: [
        { ...BASE_INCIDENT, _id: '6756b2c3d4e5f67890123451', photo: '/fotos/aula.jpg' },
        {
          ...BASE_INCIDENT,
          _id: '6756b2c3d4e5f67890123452',
          photo: { url: '/fotos/aula-2.jpg' },
        },
        { ...BASE_INCIDENT, _id: '6756b2c3d4e5f67890123453', photo: {} },
      ],
    });

    renderPage();

    const images = await screen.findAllByRole('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', '/fotos/aula.jpg');
    expect(images[1]).toHaveAttribute('src', '/fotos/aula-2.jpg');
  });

  it('muestra autor no disponible cuando reportedBy es null', async () => {
    apiMocks.getMaintenanceInbox.mockResolvedValue({
      incidents: [{ ...BASE_INCIDENT, reportedBy: null }],
    });

    renderPage();

    expect(await screen.findByText('Autor no disponible')).toBeInTheDocument();
  });

  it('permite cambiar el orden y vuelve a consultar', async () => {
    renderPage();

    await screen.findByText('No hay incidencias pendientes en la bandeja.');
    fireEvent.change(screen.getByLabelText('Orden'), { target: { value: 'desc' } });

    expect(
      await screen.findByText('No hay incidencias pendientes en la bandeja.'),
    ).toBeInTheDocument();
    expect(apiMocks.getMaintenanceInbox).toHaveBeenLastCalledWith('desc');
  });

  it('muestra el 403 sin lista ni controles', async () => {
    apiMocks.getMaintenanceInbox.mockRejectedValue(
      new IncidentApiError('Permisos insuficientes', 403),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No tienes permisos para acceder a la bandeja de mantenimiento.',
    );
    expect(screen.queryByText(BASE_INCIDENT.title)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Orden')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('muestra el error de red, ofrece reintentar y recarga', async () => {
    apiMocks.getMaintenanceInbox.mockRejectedValueOnce(
      new IncidentApiError('offline', 0),
    );
    apiMocks.getMaintenanceInbox.mockResolvedValueOnce({
      incidents: [{ ...BASE_INCIDENT }],
    });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con la API. Inténtalo de nuevo.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('link', { name: BASE_INCIDENT.title }),
    ).toBeInTheDocument();
    expect(apiMocks.getMaintenanceInbox).toHaveBeenCalledTimes(2);
  });

  it('si la API responde 401, cierra la sesión y vuelve al login', async () => {
    apiMocks.getMaintenanceInbox.mockRejectedValue(
      new IncidentApiError('Token inválido', 401),
    );

    renderProtectedPage();

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
