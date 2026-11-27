// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './lib';
import { PinLogin } from './pin-login';

vi.mock('./lib', () => ({ api: vi.fn() }));
vi.mock('./brand-theme', () => ({
  APPEARANCE_CUSTOMIZATION_ENABLED: false,
  applyBrandTheme: vi.fn(),
  brandTheme: () => ({}),
  resolveShellBrandAccent: () => '#0072ff',
}));
vi.mock('./components', () => ({
  BrandLogo: () => <span>Logo</span>,
  Field: () => <input aria-label="Alamat email" />,
  PasswordField: () => <input type="password" aria-label="Kata sandi" />,
}));
vi.mock('./page', () => ({
  Form: ({ children }: { children: ReactNode }) => <form>{children}</form>,
  ErrorLine: ({ error }: { error?: string }) =>
    error ? <p role="alert">{error}</p> : null,
}));
vi.mock('./pin-pad', () => ({
  PinPad: () => <div role="group" aria-label="PIN 6 digit" />,
}));

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onSignedIn = vi.fn(async () => {});
const renderLogin = () =>
  act(async () => {
    root.render(
      <PinLogin brand={null} initialized error="" onSignedIn={onSignedIn} />,
    );
  });

beforeEach(() => {
  vi.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('Login access copy', () => {
  it('distinguishes a failed request from an unconfigured PIN and allows retry', async () => {
    vi.mocked(api).mockRejectedValueOnce(new Error('Koneksi terputus.'));
    await renderLogin();
    expect(container.textContent).toContain('Akses PIN belum bisa dimuat.');
    expect(container.textContent).not.toContain('PIN tim belum diatur.');
    expect(container.querySelector('[data-login-mode="pin"]')).toBeNull();
    expect(
      container.querySelector('[aria-label="Alamat email"]'),
    ).not.toBeNull();

    vi.mocked(api).mockResolvedValueOnce({ terminal: { has_pins: true } });
    const retry = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Coba muat akses PIN',
    )!;
    await act(async () => retry.click());
    expect(container.textContent).toContain('Masuk dengan PIN');
    expect(container.querySelector('[data-login-mode="pin"]')).not.toBeNull();
    expect(container.textContent).not.toContain('Akses PIN belum bisa dimuat.');
    expect(
      container.querySelector('[aria-label="PIN 6 digit"]'),
    ).not.toBeNull();
    expect(vi.mocked(api).mock.calls).toEqual([
      ['/auth/terminal'],
      ['/auth/terminal'],
    ]);
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('does not claim the PIN is unconfigured while access is still loading', async () => {
    let resolve!: (value: unknown) => void;
    vi.mocked(api).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    await renderLogin();
    expect(container.textContent).toContain('Menyiapkan akses masuk…');
    expect(container.textContent).not.toContain('PIN tim belum diatur.');

    await act(async () => resolve({ terminal: { has_pins: false } }));
    expect(container.textContent).toContain('PIN tim belum diatur.');
    expect(
      container.querySelector('[aria-label="Alamat email"]'),
    ).not.toBeNull();
  });

  it('offers email normally when a successful response has no terminal', async () => {
    vi.mocked(api).mockResolvedValueOnce({ terminal: null });
    await renderLogin();
    expect(container.textContent).toContain(
      'Masukkan email dan kata sandi akunmu.',
    );
    expect(container.textContent).not.toContain('PIN tim belum diatur.');
    expect(container.textContent).not.toContain('Akses PIN belum bisa dimuat.');
  });
});
