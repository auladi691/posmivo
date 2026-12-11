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
  Field: ({
    label,
    name,
    type = 'text',
    required = true,
    placeholder,
  }: {
    label: string;
    name: string;
    type?: string;
    required?: boolean;
    placeholder?: string;
  }) => (
    <label>
      <span>{label}</span>
      <input
        aria-label={label}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
      />
    </label>
  ),
  PasswordField: () => (
    <label>
      <span>Kata sandi</span>
      <input type="password" name="password" aria-label="Kata sandi" required />
    </label>
  ),
}));
vi.mock('./page', () => ({
  Form: ({
    children,
    label,
    submit,
    onDone,
  }: {
    children: ReactNode;
    label: string;
    submit: (data: Record<string, unknown>) => Promise<unknown>;
    onDone?: () => Promise<void>;
  }) => (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        await submit(data);
        await onDone?.();
      }}
    >
      {children}
      <button type="submit">{label}</button>
    </form>
  ),
  ErrorLine: ({ error }: { error?: string }) =>
    error ? <p role="alert">{error}</p> : null,
}));
vi.mock('./pin-pad', () => ({
  PinPad: () => <div role="group" aria-label="PIN 6 digit" />,
}));
vi.mock('@/components/design-system', () => ({
  Button: ({
    children,
    onClick,
    type = 'button',
  }: {
    children: ReactNode;
    onClick?: () => void;
    type?: 'button' | 'submit' | 'reset';
  }) => (
    <button type={type} onClick={onClick}>
      {children}
    </button>
  ),
  Dialog: ({
    open,
    title,
    children,
  }: {
    open: boolean;
    title: string;
    children: ReactNode;
  }) =>
    open ? (
      <dialog open aria-label={title}>
        <h2>{title}</h2>
        {children}
      </dialog>
    ) : null,
}));

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onSignedIn = vi.fn(async () => {});
const onPlanIntentChange = vi.fn();
const renderLogin = () =>
  act(async () => {
    root.render(
      <PinLogin
        brand={null}
        initialized
        error=""
        onPlanIntentChange={onPlanIntentChange}
        onSignedIn={onSignedIn}
      />,
    );
  });

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, '', '/');
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('Login access and phone signup', () => {
  it('distinguishes a failed request from an unconfigured PIN and allows retry', async () => {
    vi.mocked(api).mockRejectedValueOnce(new Error('Koneksi terputus.'));
    await renderLogin();
    expect(container.textContent).toContain('Akses PIN belum bisa dimuat.');
    expect(container.textContent).not.toContain('PIN tim belum diatur.');
    expect(container.querySelector('[data-login-mode="pin"]')).toBeNull();
    expect(
      container.querySelector('[aria-label="Nomor WhatsApp atau email"]'),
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
      container.querySelector('[aria-label="Nomor WhatsApp atau email"]'),
    ).not.toBeNull();
  });

  it('submits phone or legacy email to /auth/login depending on identifier format', async () => {
    vi.mocked(api)
      .mockResolvedValueOnce({ terminal: null })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: true });
    await renderLogin();
    expect(container.textContent).toContain(
      'Masukkan nomor WhatsApp dan kata sandi akunmu.',
    );

    const idInput = container.querySelector<HTMLInputElement>(
      'input[name="identifier"]',
    )!;
    const passInput = container.querySelector<HTMLInputElement>(
      'input[name="password"]',
    )!;
    const form = container.querySelector('form')!;

    idInput.value = '0812 3456 7890';
    passInput.value = 'secret-pass-1';
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/login', 'POST', {
      phone: '0812 3456 7890',
      password: 'secret-pass-1',
    });

    idInput.value = 'owner@legacy.test';
    passInput.value = 'secret-pass-2';
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/login', 'POST', {
      email: 'owner@legacy.test',
      password: 'secret-pass-2',
    });
    expect(onSignedIn).toHaveBeenCalledTimes(2);
  });

  it('opens phone registration dialog without OTP and submits to /auth/register', async () => {
    vi.mocked(api)
      .mockResolvedValueOnce({ terminal: null })
      .mockResolvedValueOnce({ ok: true });
    await renderLogin();

    const signupButton = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Daftar Free',
    )!;
    await act(async () => signupButton.click());

    const dialog = container.querySelector('dialog[aria-label="Daftar Free"]')!;
    expect(dialog).not.toBeNull();
    expect(dialog.querySelector('input[name="code"]')).toBeNull();
    expect(dialog.textContent).toContain('Tanpa kode verifikasi');

    const nameInput = dialog.querySelector<HTMLInputElement>(
      'input[name="displayName"]',
    )!;
    const phoneInput = dialog.querySelector<HTMLInputElement>(
      'input[name="phone"]',
    )!;
    const emailInput = dialog.querySelector<HTMLInputElement>(
      'input[name="email"]',
    )!;
    const passInput = dialog.querySelector<HTMLInputElement>(
      'input[name="password"]',
    )!;
    expect(emailInput.required).toBe(false);

    nameInput.value = 'Pemilik Baru';
    phoneInput.value = '081234567890';
    passInput.value = 'password-baru-1';
    await act(async () => {
      dialog
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/register', 'POST', {
      displayName: 'Pemilik Baru',
      phone: '081234567890',
      password: 'password-baru-1',
    });
    expect(onPlanIntentChange).toHaveBeenCalledWith(false);
    expect(onSignedIn).toHaveBeenCalledTimes(1);
  });

  it('opens Langganan Pro signup dialog from /?daftar=pro without OTP', async () => {
    window.history.replaceState({}, '', '/?daftar=pro');
    vi.mocked(api).mockResolvedValueOnce({ terminal: null });
    await renderLogin();

    const dialog = container.querySelector('dialog[aria-label="Langganan Pro"]')!;
    expect(dialog).not.toBeNull();
    expect(dialog.querySelector('input[name="code"]')).toBeNull();
    expect(dialog.textContent).toContain('Daftar & lanjut ke tagihan Pro');
  });
});
