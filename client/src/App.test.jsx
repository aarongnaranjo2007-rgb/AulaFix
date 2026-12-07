import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from './App.jsx';

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('muestra el nombre AulaFix en la portada', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));

    render(<App />);

    expect(screen.getByRole('heading', { name: 'AulaFix' })).toBeInTheDocument();
    await screen.findByText('La API responde y MongoDB también');
  });

  it('muestra el mensaje correcto cuando la API y MongoDB responden', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));

    render(<App />);

    expect(
      await screen.findByText('La API responde y MongoDB también'),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje correcto cuando la API responde pero MongoDB no está disponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    render(<App />);

    expect(
      await screen.findByText('La API responde, pero MongoDB no está disponible'),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje correcto cuando la API responde con un error distinto de 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    render(<App />);

    expect(
      await screen.findByText('No se ha podido consultar la API'),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje correcto cuando falla la petición de red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    render(<App />);

    expect(
      await screen.findByText('No se ha podido consultar la API'),
    ).toBeInTheDocument();
  });
});
