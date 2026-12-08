import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { getCurrentUser, login as loginRequest } from '../api/auth.js';
import { AuthContext } from './authContext.js';
import { clearSession, readSession, saveSession } from './session.js';

export default function AuthProvider() {
  const [status, setStatus] = useState('checking');
  const [user, setUser] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [validationKey, setValidationKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      const session = readSession();

      if (!session) {
        if (!cancelled) {
          setUser(null);
          setStatus('anonymous');
          setErrorMessage('');
        }
        return;
      }

      setStatus('checking');
      setErrorMessage('');

      try {
        const currentUser = await getCurrentUser(session.token);

        if (cancelled) {
          return;
        }

        saveSession({ token: session.token, user: currentUser });
        setUser(currentUser);
        setStatus('authenticated');
      } catch (error) {
        if (cancelled) {
          return;
        }

        if (error?.status === 401) {
          clearSession();
          setUser(null);
          setStatus('anonymous');
          setErrorMessage('');
          return;
        }

        setUser(null);
        setStatus('error');
        setErrorMessage('No se ha podido validar la sesión');
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, [validationKey]);

  const login = async (email, password) => {
    const session = await loginRequest(email, password);

    saveSession(session);
    setUser(session.user);
    setStatus('authenticated');
    setErrorMessage('');

    return session.user;
  };

  const logout = () => {
    clearSession();
    setUser(null);
    setStatus('anonymous');
    setErrorMessage('');
  };

  const retryValidation = () => {
    setValidationKey((currentKey) => currentKey + 1);
  };

  return (
    <AuthContext.Provider
      value={{ status, user, errorMessage, login, logout, retryValidation }}
    >
      <Outlet />
    </AuthContext.Provider>
  );
}
