import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AuthProvider from '../auth/AuthProvider.jsx';
import { SESSION_KEY } from '../auth/session.js';
import LoginPage from './LoginPage.jsx';

const MOCK_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Carmen López',
  role: 'TEACHER',
};

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route element={<AuthProvider />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Portada privada</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const fillForm = (email = 'carmen.teacher@aulafix.local', password = 'MockPassword123!') => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: password } });
};

const submit = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
};

const mockLoginFetch = (response) => {
  const fetchMock = vi.fn((url) => {
    if (url === '/api/auth/login') {
      if (response instanceof Error) {
        return Promise.reject(response);
      }

      return Promise.resolve(response);
    }

    return Promise.reject(new Error(`URL no esperada: ${url}`));
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('LoginPage', () => {
  it('guarda la sesión en sessionStorage y navega a la portada', async () => {
    const fetchMock = mockLoginFetch(
      jsonResponse({
        token: 'token-123',
        expiresIn: '8h',
        user: MOCK_USER,
      }),
    );

    renderLogin();
    await screen.findByLabelText('Email');

    fillForm();
    submit();

    expect(await screen.findByText('Portada privada')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(SESSION_KEY))).toEqual({
      token: 'token-123',
      user: MOCK_USER,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('muestra Credenciales inválidas, conserva el email y no guarda sesión', async () => {
    mockLoginFetch(
      jsonResponse({ status: 'error', message: 'Credenciales inválidas' }, 401),
    );

    renderLogin();
    await screen.findByLabelText('Email');

    fillForm('carmen.teacher@aulafix.local', 'incorrecta');
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas');
    expect(screen.getByLabelText('Email')).toHaveValue('carmen.teacher@aulafix.local');
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('muestra el aviso cuando la autenticación mock está desactivada', async () => {
    mockLoginFetch(
      jsonResponse({ status: 'error', message: 'Autenticación mock desactivada' }, 503),
    );

    renderLogin();
    await screen.findByLabelText('Email');

    fillForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El acceso mock no está disponible',
    );
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('muestra el error de red y no guarda sesión', async () => {
    mockLoginFetch(new Error('Network error'));

    renderLogin();
    await screen.findByLabelText('Email');

    fillForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con la API',
    );
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('muestra un mensaje por campo y no envía la petición si faltan datos', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderLogin();
    await screen.findByLabelText('Email');

    submit();

    expect(screen.getByText('El email es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
