import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IncidentApiError } from '../api/incidents.js';
import { AuthContext } from '../auth/authContext.js';
import MyIncidentsPage from './MyIncidentsPage.jsx';

const apiMocks = vi.hoisted(() => ({
  getMyIncidents: vi.fn(),
}));

vi.mock('../api/incidents.js', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    getMyIncidents: apiMocks.getMyIncidents,
  };
});

const INCIDENTS = [
  {
    _id: '6756b2c3d4e5f67890123456',
    title: 'Proyector no enciende',
    description: 'El proyector del techo no da señal HDMI.',
    category: 'IT_EQUIPMENT',
    location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 104' },
    status: 'PENDING',
    reportedBy: '507f1f77bcf86cd799439011',
    createdAt: '2026-12-09T12:00:00.000Z',
    updatedAt: '2026-12-09T12:00:00.000Z',
  },
  {
    _id: '6756b2c3d4e5f67890123457',
    title: 'Grifo de los aseos gotea',
    description: 'El grfo del aseo de la primera planta gotea sin parar.',
    category: 'PLUMBING',
    location: { space: 'RESTROOMS', floor: 'FIRST', detail: '' },
    status: 'IN_REVIEW',
    reportedBy: '507f1f77bcf86cd799439011',
    createdAt: '2026-12-10T09:30:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
];

const logoutMock = vi.fn();

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/incidents/mine']}>
      <AuthContext.Provider value={{ logout: logoutMock }}>
        <Routes>
          <Route path="/incidents/mine" element={<MyIncidentsPage />} />
          <Route
            path="/incidents/:id"
            element={<p>Detalle de la incidencia</p>}
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

beforeEach(() => {
  logoutMock.mockReset();
  apiMocks.getMyIncidents.mockReset();
  apiMocks.getMyIncidents.mockResolvedValue({ incidents: INCIDENTS });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MyIncidentsPage', () => {
  it('muestra el estado de carga', () => {
    apiMocks.getMyIncidents.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Cargando incidencias…',
    );
  });

  it('muestra las incidencias propias con estado en español y enlace al detalle', async () => {
    renderPage();

    expect(
      await screen.findByRole('link', { name: INCIDENTS[0].title }),
    ).toHaveAttribute('href', `/incidents/${INCIDENTS[0]._id}`);
    expect(screen.getByText('Estado: Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Estado: En revisión')).toBeInTheDocument();
    expect(
      screen.getByText(
        `Fecha: ${new Date(INCIDENTS[0].createdAt).toLocaleString('es-ES')}`,
      ),
    ).toBeInTheDocument();
  });

  it('muestra los cinco estados en español', async () => {
    const statusLabels = [
      ['PENDING', 'Pendiente'],
      ['IN_REVIEW', 'En revisión'],
      ['IN_REPAIR', 'En reparación'],
      ['RESOLVED', 'Resuelta'],
      ['DISMISSED', 'Desestimada'],
    ];

    apiMocks.getMyIncidents.mockResolvedValue({
      incidents: statusLabels.map(([status], index) => ({
        ...INCIDENTS[0],
        _id: `6756b2c3d4e5f6789012345${index}`,
        title: `Incidencia ${status}`,
        status,
      })),
    });

    renderPage();

    for (const [, label] of statusLabels) {
      expect(await screen.findByText(`Estado: ${label}`)).toBeInTheDocument();
    }
  });

  it('muestra un estado vacío claro', async () => {
    apiMocks.getMyIncidents.mockResolvedValue({ incidents: [] });

    renderPage();

    expect(
      await screen.findByText('No tienes incidencias propias todavía.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('muestra error de red con reintento', async () => {
    apiMocks.getMyIncidents
      .mockRejectedValueOnce(new IncidentApiError('offline', 0))
      .mockResolvedValueOnce({ incidents: INCIDENTS });

    renderPage();

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('No se ha podido conectar con la API');
    expect(
      screen.queryByRole('link', { name: INCIDENTS[0].title }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('link', { name: INCIDENTS[0].title }),
    ).toBeInTheDocument();
    expect(apiMocks.getMyIncidents).toHaveBeenCalledTimes(2);
  });

  it('cierra la sesión con 401 y no muestra incidencias anteriores', async () => {
    apiMocks.getMyIncidents
      .mockResolvedValueOnce({ incidents: INCIDENTS })
      .mockRejectedValueOnce(new IncidentApiError('Token inválido', 401));

    renderPage();

    await screen.findByRole('link', { name: INCIDENTS[0].title });

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

    expect(await screen.findByText(/sesión ha caducado/i)).toBeInTheDocument();
    expect(logoutMock).toHaveBeenCalled();
    expect(
      screen.queryByRole('link', { name: INCIDENTS[0].title }),
    ).not.toBeInTheDocument();
  });

  it('oculta las incidencias anteriores ante un 403 al actualizar', async () => {
    apiMocks.getMyIncidents
      .mockResolvedValueOnce({ incidents: INCIDENTS })
      .mockRejectedValueOnce(new IncidentApiError('Permisos insuficientes', 403));

    renderPage();

    await screen.findByRole('link', { name: INCIDENTS[0].title });

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

    expect(
      await screen.findByText('No tienes permisos para consultar estas incidencias.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: INCIDENTS[0].title }),
    ).not.toBeInTheDocument();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('actualiza la lista y muestra confirmación', async () => {
    renderPage();

    await screen.findByRole('link', { name: INCIDENTS[0].title });

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

    expect(await screen.findByText('Lista actualizada.')).toBeInTheDocument();
    expect(apiMocks.getMyIncidents).toHaveBeenCalledTimes(2);
  });

  it('permite entrar al detalle desde la lista', async () => {
    renderPage();

    fireEvent.click(
      await screen.findByRole('link', { name: INCIDENTS[0].title }),
    );

    expect(
      await screen.findByText('Detalle de la incidencia'),
    ).toBeInTheDocument();
  });
});
