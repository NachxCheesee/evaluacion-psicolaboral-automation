import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

function renderApp() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <App />
    </MemoryRouter>
  );
}

describe('Cambio de modo demo / funcional', () => {
  beforeEach(() => {
    sessionStorage.clear();
    // Forzamos el arranque en modo funcional (real) para una prueba determinista.
    sessionStorage.setItem('aquachile_modo_demo', '0');
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
  });

  it('permite entrar en modo demo, iniciar sesión demo y volver a modo real', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.queryByRole('button', { name: /Admin:/i })).toBeNull();
    expect(
      screen.getByRole('button', { name: /cambiar a modo demo/i })
    ).toBeTruthy();

    await user.click(
      screen.getByRole('button', { name: /cambiar a modo demo/i })
    );

    const accesoAdmin = await screen.findByRole('button', { name: /Admin:/i });
    await user.click(accesoAdmin);

    expect(
      await screen.findByText(/Panel de Gestión Psicolaboral/i)
    ).toBeTruthy();
    expect(screen.getByText(/Modo demostración/i)).toBeTruthy();

    await user.click(
      screen.getByRole('button', { name: /cambiar a modo real/i })
    );

    await waitFor(() => {
      expect(screen.queryByText(/Panel de Gestión Psicolaboral/i)).toBeNull();
    });
    expect(
      screen.getByRole('button', { name: /cambiar a modo demo/i })
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Admin:/i })).toBeNull();
  });
});
