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
vi.mock('./store-workspace', () => ({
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
    expect(container.textContent).toContain('PIN belum bisa dimuat.');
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
    expect(container.textContent).not.toContain('PIN belum bisa dimuat.');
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
      'Gunakan nomor WhatsApp atau email akunmu.',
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
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    });
    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/login', 'POST', {
      phone: '0812 3456 7890',
      password: 'secret-pass-1',
    });

    idInput.value = 'owner@legacy.test';
    passInput.value = 'secret-pass-2';
    await act(async () => {
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    });
    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/login', 'POST', {
      email: 'owner@legacy.test',
      password: 'secret-pass-2',
    });
    expect(onSignedIn).toHaveBeenCalledTimes(2);
  });

  it.each(['free', 'pro'])('verifies email before queueing %s without signing in', async (plan) => {
    window.history.replaceState({}, '', `/?daftar=${plan}`);
    vi.mocked(api)
      .mockResolvedValueOnce({ terminal: null })
      .mockRejectedValueOnce(Object.assign(new Error('Penuh'), { code: 'FREE_PILOT_FULL' }))
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ waitlisted: true, position: 2 });
    await renderLogin();
    const input = (name: string) => container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    const submit = () => act(async () => {
      container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    const owner = { displayName: 'Dewi', phone: '081234567891', password: 'abcdefgh' };
    for (const [key, value] of Object.entries(owner)) input(key).value = value;
    await submit();
    expect(input('email').required).toBe(true);
    expect(api).toHaveBeenLastCalledWith('/auth/register', 'POST', owner);
    const target = { email: 'wait1@pilot.test', purpose: 'register' };
    input('email').value = target.email;
    await submit();
    expect(api).toHaveBeenLastCalledWith('/auth/email-code', 'POST', target);
    input('code').value = '012345';
    await submit();
    expect(api).toHaveBeenLastCalledWith('/auth/email-code/confirm', 'POST', { ...owner, ...target, code: '012345' });
    expect(container.textContent).toContain('daftar tunggu: 2');
    expect(container.querySelector('form')).toBeNull();
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('opens inline registration without OTP and submits to /auth/register', async () => {
    vi.mocked(api)
      .mockResolvedValueOnce({ terminal: null })
      .mockResolvedValueOnce({ ok: true });
    await renderLogin();

    const brand = container.querySelector('main > img[alt="Posmivo"]');
    expect(brand?.getAttribute('src')).toBe('/images/brand/kafe/logo-white.svg');

    const signupButton = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Daftar Free',
    )!;
    expect(signupButton.previousElementSibling?.textContent).toBe('Belum punya akun?');
    await act(async () => signupButton.click());

    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector('h1')?.textContent).toBe('Daftar Free');
    expect(container.querySelector('main > img[alt="Posmivo"]')).toBeNull();
    expect(container.querySelector('section img[alt="Posmivo"]')?.getAttribute('src')).toBe('/images/brand/kafe/logo.svg');
    expect(container.querySelectorAll('form')).toHaveLength(1);
    const form = container.querySelector('form')!;
    expect(form).not.toBeNull();
    expect(form.querySelector('input[name="code"]')).toBeNull();
    expect(container.textContent).toContain('Tanpa kode verifikasi');

    const nameInput = form.querySelector<HTMLInputElement>(
      'input[name="displayName"]',
    )!;
    const phoneInput = form.querySelector<HTMLInputElement>(
      'input[name="phone"]',
    )!;
    const emailInput = form.querySelector<HTMLInputElement>(
      'input[name="email"]',
    )!;
    const passInput = form.querySelector<HTMLInputElement>(
      'input[name="password"]',
    )!;
    expect(emailInput.required).toBe(false);

    let finishSignIn!: () => void;
    onSignedIn.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishSignIn = resolve;
        }),
    );
    nameInput.value = 'Pemilik Baru';
    phoneInput.value = '081234567890';
    passInput.value = 'password-baru-1';
    await act(async () => {
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    });

    expect(form.isConnected).toBe(true);
    expect(phoneInput.value).toBe('081234567890');
    await act(async () => finishSignIn());
    expect(form.isConnected).toBe(false);
    expect(vi.mocked(api)).toHaveBeenCalledWith('/auth/register', 'POST', {
      displayName: 'Pemilik Baru',
      phone: '081234567890',
      password: 'password-baru-1',
    });
    expect(onPlanIntentChange).toHaveBeenCalledWith(false);
    expect(onSignedIn).toHaveBeenCalledTimes(1);
  });

  it('keeps recovery in the panel and discards passwords when the flow changes', async () => {
    vi.mocked(api)
      .mockResolvedValueOnce({ terminal: { has_pins: true } })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ signIn: true });
    const click = async (label: string) => {
      const button = [...container.querySelectorAll('button')].find(
        (b) => b.textContent === label,
      )!;
      await act(async () => button.click());
    };
    const submit = () =>
      act(async () => {
        container
          .querySelector('form')!
          .dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true }),
          );
      });
    await renderLogin();
    await click('Masuk dengan akun');
    container.querySelector<HTMLInputElement>('[name=password]')!.value =
      'secret-for-test';
    await click('Daftar Free');
    expect(
      container.querySelector<HTMLInputElement>('[name=password]')!.value,
    ).toBe('');
    await click('Kembali ke masuk');
    expect(
      container.querySelector<HTMLInputElement>('[name=password]')!.value,
    ).toBe('');
    await click('Lupa kata sandi?');
    container.querySelector<HTMLInputElement>('[name=email]')!.value =
      'pemilik@example.test';
    await submit();
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(container.querySelector('h1')?.textContent).toBe(
      'Buat kata sandi baru',
    );
    container.querySelector<HTMLInputElement>('[name=code]')!.value = '123456';
    container.querySelector<HTMLInputElement>('[name=password]')!.value =
      'test-password';
    await submit();
    expect(vi.mocked(api)).toHaveBeenCalledWith(
      '/auth/email-code/confirm',
      'POST',
      {
        purpose: 'recover',
        email: 'pemilik@example.test',
        code: '123456',
        password: 'test-password',
      },
    );
    expect(container.querySelector('[role=status]')?.textContent).toContain(
      'Kata sandi sudah diganti',
    );
    expect(container.querySelector('dialog')).toBeNull();
    await click('Masuk dengan PIN');
    expect(container.querySelector('[data-login-mode=pin]')).not.toBeNull();
    expect(container.querySelector('[name=password]')).toBeNull();
  });

  it('opens inline Langganan Pro signup from /?daftar=pro without OTP', async () => {
    window.history.replaceState({}, '', '/?daftar=pro');
    vi.mocked(api).mockResolvedValueOnce({ terminal: null });
    await renderLogin();

    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector('h1')?.textContent).toBe('Langganan Pro');
    expect(container.querySelector('section img[alt="Posmivo"]')?.getAttribute('src')).toBe('/images/brand/kafe/logo.svg');
    const form = container.querySelector('form')!;
    expect(form).not.toBeNull();
    expect(form.querySelector('input[name="code"]')).toBeNull();
    expect(form.textContent).toContain('Daftar & lanjut ke tagihan Pro');
  });
});
