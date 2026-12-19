import { beforeEach, describe, expect, it } from 'vitest';
import { saveSession } from '../auth/session.js';
import {
  createIncident,
  getIncident,
  getIncidentOptions,
  getMaintenanceInbox,
  resetIncidentMock,
} from './incidents.mock.js';

const STUDENT = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Ana García',
  role: 'STUDENT',
};

const OTHER_STUDENT = {
  _id: '507f1f77bcf86cd799439012',
  name: 'Luis Pérez',
  role: 'STUDENT',
};

const MAINTENANCE = {
  _id: '507f1f77bcf86cd799439013',
  name: 'Marta Ruiz',
  role: 'MAINTENANCE',
};

const ADMIN = {
  _id: '507f1f77bcf86cd799439014',
  name: 'Elena Torres',
  role: 'ADMIN',
};

const setSession = (user) => saveSession({ token: 'test-token', user });

const validInput = () => ({
  title: 'Proyector no enciende',
  description: 'El proyector del techo parpadea en rojo y no da señal HDMI.',
  category: 'IT_EQUIPMENT',
  location: {
    space: 'CLASSROOM',
    floor: 'FIRST',
    detail: 'Aula 104, mesa del profesor',
  },
});

beforeEach(() => {
  sessionStorage.clear();
  resetIncidentMock();
  setSession(STUDENT);
});

describe('getIncidentOptions', () => {
  it('devuelve las listas del contrato', async () => {
    const options = await getIncidentOptions();

    expect(options.categories.map((option) => option.value)).toEqual([
      'ELECTRICITY',
      'PLUMBING',
      'FURNITURE',
      'IT_EQUIPMENT',
      'CLEANING',
      'OTHER',
    ]);
    expect(options.spaces).toHaveLength(9);
    expect(options.floors).toHaveLength(5);
    expect(options.categories[0]).toEqual({
      value: 'ELECTRICITY',
      label: 'Electricidad',
    });
  });

  it('devuelve 401 si no hay sesión', async () => {
    sessionStorage.clear();

    await expect(getIncidentOptions()).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
  });
});

describe('createIncident', () => {
  it('crea la incidencia con estado PENDING y el usuario de la sesión', async () => {
    const { incident } = await createIncident({
      ...validInput(),
      reportedBy: OTHER_STUDENT._id,
    });

    expect(incident._id).toMatch(/^[0-9a-f]{24}$/);
    expect(incident).toMatchObject({
      title: 'Proyector no enciende',
      category: 'IT_EQUIPMENT',
      location: {
        space: 'CLASSROOM',
        floor: 'FIRST',
        detail: 'Aula 104, mesa del profesor',
      },
      status: 'PENDING',
      reportedBy: STUDENT._id,
    });
    expect(incident.createdAt).toBe(incident.updatedAt);

    const detail = await getIncident(incident._id);

    expect(detail.incident).toEqual(incident);
  });

  it('devuelve 400 con un error por cada campo obligatorio', async () => {
    await expect(createIncident({})).rejects.toMatchObject({
      status: 400,
      message: 'Datos de la incidencia no válidos',
      errors: {
        title: 'El título es obligatorio',
        description: 'La descripción es obligatoria',
        category: 'La categoría es obligatoria',
        space: 'El espacio es obligatorio',
        floor: 'La planta es obligatoria',
      },
    });
  });

  it('devuelve 400 si los valores no pertenecen a las listas o el detalle es largo', async () => {
    await expect(
      createIncident({
        ...validInput(),
        category: 'UNKNOWN',
        location: {
          space: 'UNKNOWN',
          floor: 'UNKNOWN',
          detail: 'x'.repeat(201),
        },
      }),
    ).rejects.toMatchObject({
      status: 400,
      errors: {
        category: 'La categoría no es válida',
        space: 'El espacio no es válido',
        floor: 'La planta no es válida',
        detail: 'El detalle no puede superar los 200 caracteres',
      },
    });
  });

  it('devuelve 401 si no hay sesión', async () => {
    sessionStorage.clear();

    await expect(createIncident(validInput())).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
  });

  it('devuelve 403 si el rol no está permitido', async () => {
    setSession({ ...STUDENT, role: 'GUEST' });

    await expect(createIncident(validInput())).rejects.toMatchObject({
      status: 403,
      message: 'Permisos insuficientes',
    });
  });
});

describe('getMaintenanceInbox', () => {
  it('devuelve la bandeja ordenada con autor reducido y photo nula', async () => {
    await createIncident(validInput());

    setSession(MAINTENANCE);

    const { incidents } = await getMaintenanceInbox();

    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toMatchObject({
      title: validInput().title,
      status: 'PENDING',
      reportedBy: { _id: STUDENT._id, name: STUDENT.name, role: STUDENT.role },
      photo: null,
    });
    expect(incidents[0].reportedBy).not.toHaveProperty('email');
    expect(incidents[0].reportedBy).not.toHaveProperty('passwordHash');
  });

  it('devuelve 403 a roles sin gestión y permite MAINTENANCE y ADMIN', async () => {
    await createIncident(validInput());

    for (const role of ['STUDENT', 'TEACHER']) {
      setSession({ ...STUDENT, role });

      await expect(getMaintenanceInbox()).rejects.toMatchObject({
        status: 403,
        message: 'Permisos insuficientes',
      });
    }

    for (const user of [MAINTENANCE, ADMIN]) {
      setSession(user);

      await expect(getMaintenanceInbox()).resolves.toMatchObject({
        incidents: [{ _id: expect.any(String) }],
      });
    }
  });

  it('respeta order=desc y rechaza valores no válidos', async () => {
    await createIncident(validInput());
    setSession(MAINTENANCE);

    await expect(getMaintenanceInbox('desc')).resolves.toHaveProperty(
      'incidents',
    );
    await expect(getMaintenanceInbox('DROP')).rejects.toMatchObject({
      status: 400,
      message: 'El parámetro order no es válido',
    });
  });

  it('devuelve 401 si no hay sesión', async () => {
    sessionStorage.clear();

    await expect(getMaintenanceInbox()).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
  });
});

describe('getIncident', () => {
  it('devuelve 400 si el identificador no es un ObjectId', async () => {
    for (const id of ['123456789012', 'no-es-un-object-id']) {
      await expect(getIncident(id)).rejects.toMatchObject({
        status: 400,
        message: 'Identificador de incidencia no válido',
      });
    }
  });

  it('devuelve 404 si la incidencia no existe', async () => {
    await expect(getIncident('000000000000000000000000')).rejects.toMatchObject({
      status: 404,
      message: 'Incidencia no encontrada',
    });
  });

  it('devuelve 403 a otro alumno y permite el acceso a mantenimiento', async () => {
    const { incident } = await createIncident(validInput());

    setSession(OTHER_STUDENT);

    await expect(getIncident(incident._id)).rejects.toMatchObject({
      status: 403,
      message: 'Permisos insuficientes',
    });

    setSession(MAINTENANCE);

    await expect(getIncident(incident._id)).resolves.toEqual({ incident });
  });

  it('permite a ADMIN consultar una incidencia ajena', async () => {
    const { incident } = await createIncident(validInput());

    setSession(ADMIN);

    await expect(getIncident(incident._id)).resolves.toEqual({ incident });
  });

  it('devuelve 401 si no hay sesión', async () => {
    const { incident } = await createIncident(validInput());

    sessionStorage.clear();

    await expect(getIncident(incident._id)).rejects.toMatchObject({
      status: 401,
      message: 'Token de autenticación requerido',
    });
  });
});
