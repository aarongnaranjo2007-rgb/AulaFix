export const SESSION_KEY = 'aulafix.auth.session';

const getStorage = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const readSession = () => {
  const storage = getStorage();

  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(SESSION_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed.token !== 'string' ||
      parsed.token.length === 0 ||
      !parsed.user ||
      typeof parsed.user !== 'object' ||
      Array.isArray(parsed.user)
    ) {
      return null;
    }

    return { token: parsed.token, user: parsed.user };
  } catch {
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  const storage = getStorage();

  if (!storage) {
    return;
  }

  try {
    storage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
  } catch {
    // La sesión sigue en memoria aunque el navegador no permita escribir.
  }
};

export const clearSession = () => {
  const storage = getStorage();

  if (!storage) {
    return;
  }

  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    // No hay nada que hacer si el navegador no permite borrar.
  }
};
