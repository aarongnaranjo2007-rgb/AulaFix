import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IncidentApiError } from '../api/incidents.js';
import { AuthContext } from '../auth/authContext.js';
import AuthProvider from '../auth/AuthProvider.jsx';
import ProtectedRoute from '../auth/ProtectedRoute.jsx';
import { SESSION_KEY, saveSession } from '../auth/session.js';
import IncidentDetailPage from './IncidentDetailPage.jsx';

const apiMocks = vi.hoisted(() => ({
  getIncident: vi.fn(),
  getIncidentOptions: vi.fn(),
}));

vi.mock('../api/incidents.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    getIncident: apiMocks.getIncident,
    getIncidentOptions: apiMocks.getIncidentOptions,
  };
});

const INCIDENT = {
  _id: '6756b2c3d4e5f67890123456',
  title: 'Proyector no enciende',
  description: 'El proyector del techo parpadea en rojo y no da señal HDMI.',
  category: 'IT_EQUIPMENT',
  location: {
    space: 'CLASSROOM',
    floor: 'FIRST',
    detail: 'Aula 104, mesa del profesor',
  },
  status: 'PENDING',
  reportedBy: '507f1f77bcf86cd799439011',
  createdAt: '2026-12-09T12:00:00.000Z',
  updatedAt: '2026-12-09T12:00:00.000Z',
};

const OPTIONS = {
  categories: [{ value: 'IT_EQUIPMENT', label: 'Equipos TIC' }],
  spaces: [{ value: 'CLASSROOM', label: 'Aula' }],
  floors: [{ value: 'FIRST', label: 'Primera planta' }],
};

const SESSION_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  email: 'carmen.teacher@aulafix.local',
  role: 'TEACHER',
  active: true,
};

const logoutMock = vi.fn();

const renderPage = ({ id = INCIDENT._id, state } = {}) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: `/incidents/${id}`, state }]}>
      <AuthContext.Provider value={{ logout: logoutMock }}>
        <Routes>
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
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
  saveSession({ token: 'test-token', user: SESSION_USER });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(jsonResponse({ user: SESSION_USER })),
  );

  render(
    <MemoryRouter initialEntries={[`/incidents/${INCIDENT._id}`]}>
      <Routes>
        <Route element={<AuthProvider />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/incidents/:id" element={<IncidentDetailPage />} />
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
  apiMocks.getIncident.mockReset();
  apiMocks.getIncidentOptions.mockReset();
  apiMocks.getIncident.mockResolvedValue({ incident: INCIDENT });
  apiMocks.getIncidentOptions.mockResolvedValue(OPTIONS);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('IncidentDetailPage', () => {
  it('muestra el estado de carga', () => {
    apiMocks.getIncident.mockReturnValue(new Promise(() => {}));
    apiMocks.getIncidentOptions.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando incidencia…');
  });

  it('muestra los datos de la incidencia con sus etiquetas', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: INCIDENT.title }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Equipos TIC')).toBeInTheDocument();
    expect(screen.getByText('Aula')).toBeInTheDocument();
    expect(screen.getByText('Primera planta')).toBeInTheDocument();
    expect(
      screen.getByText('Aula 104, mesa del profesor'),
    ).toBeInTheDocument();
    expect(screen.getByText(INCIDENT.description)).toBeInTheDocument();
    expect(
      screen.getByText(new Date(INCIDENT.createdAt).toLocaleString('es-ES')),
    ).toBeInTheDocument();
  });

  it('no muestra la confirmación si no se llega desde la creación', async () => {
    renderPage();

    await screen.findByRole('heading', { name: INCIDENT.title });

    expect(
      screen.queryByText('Incidencia creada correctamente.'),
    ).not.toBeInTheDocument();
  });

  it('muestra la confirmación al llegar desde la creación', async () => {
    renderPage({ state: { created: true } });

    expect(
      await screen.findByText('Incidencia creada correctamente.'),
    ).toBeInTheDocument();
  });

  it('muestra el error 400 de identificador no válido', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('Identificador no válido', 400),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El identificador de la incidencia no es válido.',
    );
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el error 403 de permisos', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('Permisos insuficientes', 403),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No tienes permisos para ver esta incidencia.',
    );
  });

  it('muestra el error 404 de incidencia no encontrada', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('Incidencia no encontrada', 404),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La incidencia no existe.',
    );
  });

  it('muestra el error de red y recarga al reintentar', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('No se ha podido conectar', 0),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con la API. Inténtalo de nuevo.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { name: INCIDENT.title }),
    ).toBeInTheDocument();
  });

  it('muestra el error 500, ofrece Reintentar y recarga la incidencia', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('Error interno', 500),
    );

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido cargar la incidencia. Inténtalo de nuevo.',
    );

    const retryButton = screen.getByRole('button', { name: 'Reintentar' });

    expect(retryButton).toBeInTheDocument();

    fireEvent.click(retryButton);

    expect(
      await screen.findByRole('heading', { name: INCIDENT.title }),
    ).toBeInTheDocument();
    expect(apiMocks.getIncident).toHaveBeenCalledTimes(2);
  });

  it('si la API responde 401, borra la sesión y vuelve a /login', async () => {
    apiMocks.getIncident.mockRejectedValueOnce(
      new IncidentApiError('Token inválido', 401),
    );

    renderProtectedPage();

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('muestra el valor técnico si fallan las opciones', async () => {
    apiMocks.getIncidentOptions.mockRejectedValueOnce(new Error('fallo'));

    renderPage();

    expect(
      await screen.findByRole('heading', { name: INCIDENT.title }),
    ).toBeInTheDocument();
    expect(screen.getByText('IT_EQUIPMENT')).toBeInTheDocument();
  });
});
