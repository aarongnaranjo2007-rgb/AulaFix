const readJson = async (response) => {
  if (typeof response.json !== 'function') {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
};

export class AuthApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
  }
}

const request = async (url, options = {}) => {
  let response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new AuthApiError('No se ha podido conectar con la API', 0);
  }

  const body = await readJson(response);

  if (!response.ok) {
    const message =
      typeof body?.message === 'string'
        ? body.message
        : 'No se ha podido completar la operación';

    throw new AuthApiError(message, response.status);
  }

  return body;
};

export const login = async (email, password) => {
  const body = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!body || typeof body.token !== 'string' || !body.user) {
    throw new AuthApiError('Respuesta de autenticación no válida', 500);
  }

  return { token: body.token, user: body.user };
};

export const getCurrentUser = async (token) => {
  const body = await request('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!body || !body.user) {
    throw new AuthApiError('Respuesta de autenticación no válida', 500);
  }

  return body.user;
};
