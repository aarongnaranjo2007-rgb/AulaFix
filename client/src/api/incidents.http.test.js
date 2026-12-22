import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveSession } from '../auth/session.js';
import {
  IncidentApiError,
  createIncident,
  getIncident,
  getIncidentOptions,
  getMaintenanceInbox,
  getMyIncidents,
} from './incidents.js';

const SESSION_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  role: 'TEACHER',
};

const INCIDENT = {
  _id: '6756b2c3d4e5f67890123456',
  title: 'Proyector no enciende',
  description: 'El proyector del techo no da señal HDMI.',
  category: 'IT_EQUIPMENT',
  location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 104' },
  status: 'PENDING',
  reportedBy: SESSION_USER._id,
  createdAt: '2026-12-09T12:00:00.000Z',
  updatedAt: '2026-12-09T12:00:00.000Z',
};

const INBOX_INCIDENT = {
  _id: INCIDENT._id,
  title: INCIDENT.title,
  category: INCIDENT.category,
  location: INCIDENT.location,
  status: INCIDENT.status,
  createdAt: INCIDENT.createdAt,
  reportedBy: {
    _id: SESSION_USER._id,
    name: SESSION_USER.name,
    role: SESSION_USER.role,
  },
  photo: null,
};

const OPTIONS = {
  categories: [{ value: 'IT_EQUIPMENT', label: 'Equipos TIC' }],
  spaces: [{ value: 'CLASSROOM', label: 'Aula' }],
  floors: [{ value: 'FIRST', label: 'Primera planta' }],
};

const INPUT = {
  title: 'Proyector no enciende',
  description: 'El proyector del techo no da señal HDMI.',
  category: 'IT_EQUIPMENT',
  location: { space: 'CLASSROOM', floor: 'FIRST', detail: 'Aula 104' },
};

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

let fetchMock;

beforeEach(() => {
  sessionStorage.clear();
  saveSession({ token: 'test-token', user: SESSION_USER });
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getIncidentOptions', () => {
  it('pide las opciones con el token de la sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse(OPTIONS));

    await expect(getIncidentOptions()).resolves.toEqual(OPTIONS);
    expect(fetchMock).toHaveBeenCalledWith('/api/incidents/options', {
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  it('devuelve 401 sin sesión y no llama a fetch', async () => {
    sessionStorage.clear();

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getMyIncidents', () => {
  it('pide las incidencias propias con el token de la sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incidents: [INCIDENT] }));

    await expect(getMyIncidents()).resolves.toEqual({ incidents: [INCIDENT] });
    expect(fetchMock).toHaveBeenCalledWith('/api/incidents/mine', {
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  it('devuelve 401 sin sesión y no llama a fetch', async () => {
    sessionStorage.clear();

    await expect(getMyIncidents()).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza una respuesta sin el campo incidents', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await expect(getMyIncidents()).rejects.toMatchObject({
      status: 500,
      message: 'Respuesta de la API no válida',
    });
  });

  it('rechaza incidencias sin los campos que necesita la pantalla', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        incidents: [
          {
            ...INCIDENT,
            status: 'UNKNOWN',
          },
        ],
      }),
    );

    await expect(getMyIncidents()).rejects.toMatchObject({
      status: 500,
      message: 'Respuesta de la API no válida',
    });
  });
});

describe('createIncident', () => {
  it('envía el alta como JSON y devuelve la incidencia', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incident: INCIDENT }, 201));

    await expect(createIncident(INPUT)).resolves.toEqual({ incident: INCIDENT });
    expect(fetchMock).toHaveBeenCalledWith('/api/incidents', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(INPUT),
    });
  });

  it('conserva los errores por campo de un 400', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          status: 'error',
          message: 'Datos de la incidencia no válidos',
          errors: { title: 'El título es obligatorio' },
        },
        400,
      ),
    );

    const error = await createIncident(INPUT).catch((caught) => caught);

    expect(error).toBeInstanceOf(IncidentApiError);
    expect(error).toMatchObject({
      status: 400,
      message: 'Datos de la incidencia no válidos',
      errors: { title: 'El título es obligatorio' },
    });
  });
});

describe('getIncident', () => {
  it('pide el detalle por id con el token de la sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incident: INCIDENT }));

    await expect(getIncident(INCIDENT._id)).resolves.toEqual({
      incident: INCIDENT,
    });
    expect(fetchMock).toHaveBeenCalledWith(`/api/incidents/${INCIDENT._id}`, {
      headers: { Authorization: 'Bearer test-token' },
    });
  });
});

describe('getMaintenanceInbox', () => {
  it('pide la bandeja con el token y el orden indicado', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incidents: [INBOX_INCIDENT] }));

    await expect(getMaintenanceInbox('desc')).resolves.toEqual({
      incidents: [INBOX_INCIDENT],
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/incidents/maintenance?order=desc', {
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  it('acepta una lista vacía', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incidents: [] }));

    await expect(getMaintenanceInbox()).resolves.toEqual({ incidents: [] });
  });

  it('propaga el 403 sin exponer contenido', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: 'error', message: 'Permisos insuficientes' }, 403),
    );

    await expect(getMaintenanceInbox()).rejects.toMatchObject({
      status: 403,
      message: 'Permisos insuficientes',
    });
  });

  it('rechaza una respuesta con forma inválida', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ incidents: [{ _id: 'x' }] }));

    await expect(getMaintenanceInbox()).rejects.toMatchObject({
      status: 500,
      message: 'Respuesta de la API no válida',
    });
  });
});

describe('errores HTTP', () => {
  it.each([
    [401, 'Token inválido o caducado'],
    [403, 'Permisos insuficientes'],
    [404, 'Incidencia no encontrada'],
  ])('propaga el error %i con su mensaje', async (status, message) => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: 'error', message }, status),
    );

    await expect(getIncident(INCIDENT._id)).rejects.toMatchObject({
      status,
      message,
    });

    fetchMock.mockResolvedValue(
      jsonResponse({ status: 'error', message }, status),
    );

    await expect(getMyIncidents()).rejects.toMatchObject({
      status,
      message,
    });
  });

  it('propaga el error 500 del servidor', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: 'error', message: 'Error interno' }, 500),
    );

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 500,
      message: 'Error interno',
    });
  });

  it('convierte un fallo de red en status 0', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 0,
      message: 'No se ha podido conectar con la API',
    });
  });

  it('rechaza una respuesta con forma inválida', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ categories: [] }));

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 500,
      message: 'Respuesta de la API no válida',
    });
  });

  it('rechaza una respuesta que no es JSON válido', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error('JSON inválido');
      },
    });

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 500,
      message: 'Respuesta de la API no válida',
    });
  });
});
