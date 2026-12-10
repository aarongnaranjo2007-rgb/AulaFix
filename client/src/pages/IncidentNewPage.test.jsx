import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IncidentApiError } from '../api/incidents.js';
import { AuthContext } from '../auth/authContext.js';
import AuthProvider from '../auth/AuthProvider.jsx';
import ProtectedRoute from '../auth/ProtectedRoute.jsx';
import { SESSION_KEY, saveSession } from '../auth/session.js';
import IncidentNewPage from './IncidentNewPage.jsx';

const apiMocks = vi.hoisted(() => ({
  createIncident: vi.fn(),
  getIncidentOptions: vi.fn(),
}));

vi.mock('../api/incidents.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    createIncident: apiMocks.createIncident,
    getIncidentOptions: apiMocks.getIncidentOptions,
  };
});

const OPTIONS = {
  categories: [
    { value: 'IT_EQUIPMENT', label: 'Equipos TIC' },
    { value: 'OTHER', label: 'Otros' },
  ],
  spaces: [
    { value: 'CLASSROOM', label: 'Aula' },
    { value: 'LAB', label: 'Laboratorio / Taller' },
  ],
  floors: [
    { value: 'FIRST', label: 'Primera planta' },
    { value: 'GROUND', label: 'Planta baja' },
  ],
};

const INCIDENT = {
  _id: '6756b2c3d4e5f67890123456',
  title: 'Proyector no enciende',
  description: 'El proyector no da señal.',
  category: 'IT_EQUIPMENT',
  location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 104' },
  status: 'PENDING',
  reportedBy: '507f1f77bcf86cd799439011',
  createdAt: '2026-12-09T12:00:00.000Z',
  updatedAt: '2026-12-09T12:00:00.000Z',
};

const SESSION_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  email: 'carmen.teacher@aulafix.local',
  role: 'TEACHER',
  active: true,
};

const logoutMock = vi.fn();

const DetailStub = () => {
  const { id } = useParams();
  const location = useLocation();

  return <p>{`Detalle ${id} created=${location.state?.created === true}`}</p>;
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/incidents/new']}>
      <AuthContext.Provider value={{ logout: logoutMock }}>
        <Routes>
          <Route path="/incidents/new" element={<IncidentNewPage />} />
          <Route path="/incidents/:id" element={<DetailStub />} />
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

  return render(
    <MemoryRouter initialEntries={['/incidents/new']}>
      <Routes>
        <Route element={<AuthProvider />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/incidents/new" element={<IncidentNewPage />} />
          </Route>
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
};

const fillValidForm = () => {
  fireEvent.change(screen.getByLabelText('Espacio'), {
    target: { value: 'CLASSROOM' },
  });
  fireEvent.change(screen.getByLabelText('Planta'), {
    target: { value: 'FIRST' },
  });
  fireEvent.change(screen.getByLabelText('Detalle (opcional)'), {
    target: { value: 'Aula 104' },
  });
  fireEvent.change(screen.getByLabelText('Categoría'), {
    target: { value: 'IT_EQUIPMENT' },
  });
  fireEvent.change(screen.getByLabelText('Título'), {
    target: { value: 'Proyector no enciende' },
  });
  fireEvent.change(screen.getByLabelText('Descripción'), {
    target: { value: 'El proyector no da señal.' },
  });
};

const submit = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Crear incidencia' }));
};

beforeEach(() => {
  sessionStorage.clear();
  logoutMock.mockReset();
  apiMocks.createIncident.mockReset();
  apiMocks.getIncidentOptions.mockReset();
  apiMocks.getIncidentOptions.mockResolvedValue(OPTIONS);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('IncidentNewPage', () => {
  it('carga las opciones del contrato en los select', async () => {
    renderPage();

    expect(await screen.findByLabelText('Espacio')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Aula' })).toHaveValue('CLASSROOM');
    expect(screen.getByRole('option', { name: 'Equipos TIC' })).toHaveValue(
      'IT_EQUIPMENT',
    );
    expect(screen.getByRole('option', { name: 'Primera planta' })).toHaveValue(
      'FIRST',
    );
  });

  it('muestra el error de opciones y permite reintentar', async () => {
    apiMocks.getIncidentOptions.mockRejectedValueOnce(new Error('fallo'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se han podido cargar las opciones. Inténtalo de nuevo.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByLabelText('Espacio')).toBeInTheDocument();
  });

  it('muestra un mensaje por campo obligatorio y no envía', async () => {
    renderPage();
    await screen.findByLabelText('Espacio');

    submit();

    expect(screen.getByText('El título es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument();
    expect(screen.getByText('La categoría es obligatoria')).toBeInTheDocument();
    expect(screen.getByText('El espacio es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La planta es obligatoria')).toBeInTheDocument();
    expect(apiMocks.createIncident).not.toHaveBeenCalled();
  });

  it('envía el payload del contrato sin reportedBy', async () => {
    apiMocks.createIncident.mockResolvedValue({ incident: INCIDENT });

    renderPage();
    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    await waitFor(() =>
      expect(apiMocks.createIncident).toHaveBeenCalledWith({
        title: 'Proyector no enciende',
        description: 'El proyector no da señal.',
        category: 'IT_EQUIPMENT',
        location: {
          space: 'CLASSROOM',
          floor: 'FIRST',
          detail: 'Aula 104',
        },
      }),
    );

    const payload = apiMocks.createIncident.mock.calls[0][0];

    expect(payload).not.toHaveProperty('reportedBy');
    expect(payload.location).not.toHaveProperty('reportedBy');
  });

  it('muestra los errores 400 por campo y conserva lo escrito', async () => {
    apiMocks.createIncident.mockRejectedValue(
      new IncidentApiError('Datos de la incidencia no válidos', 400, {
        title: 'El título no es válido',
        category: 'La categoría no es válida',
      }),
    );

    renderPage();
    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    expect(await screen.findByText('El título no es válido')).toBeInTheDocument();
    expect(screen.getByText('La categoría no es válida')).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Proyector no enciende');
    expect(screen.getByLabelText('Descripción')).toHaveValue(
      'El proyector no da señal.',
    );
  });

  it('muestra el error de red y conserva lo escrito', async () => {
    apiMocks.createIncident.mockRejectedValue(
      new IncidentApiError('No se ha podido conectar', 0),
    );

    renderPage();
    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con la API. Inténtalo de nuevo.',
    );
    expect(screen.getByLabelText('Título')).toHaveValue('Proyector no enciende');
  });

  it('muestra el error del servidor y conserva lo escrito', async () => {
    apiMocks.createIncident.mockRejectedValue(
      new IncidentApiError('Error interno', 500),
    );

    renderPage();
    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido guardar la incidencia. Inténtalo de nuevo.',
    );
    expect(screen.getByLabelText('Descripción')).toHaveValue(
      'El proyector no da señal.',
    );
  });

  it('navega al detalle con la confirmación al guardar', async () => {
    apiMocks.createIncident.mockResolvedValue({ incident: INCIDENT });

    renderPage();
    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    expect(
      await screen.findByText(`Detalle ${INCIDENT._id} created=true`),
    ).toBeInTheDocument();
  });

  it('si las opciones responden 401, borra la sesión y vuelve a /login', async () => {
    apiMocks.getIncidentOptions.mockRejectedValueOnce(
      new IncidentApiError('Token inválido', 401),
    );

    renderProtectedPage();

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('si crear responde 401, borra la sesión y vuelve a /login', async () => {
    apiMocks.createIncident.mockRejectedValueOnce(
      new IncidentApiError('Token inválido', 401),
    );

    renderProtectedPage();

    await screen.findByLabelText('Espacio');
    fillValidForm();
    submit();

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
