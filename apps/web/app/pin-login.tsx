'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Row } from './lib';
import { applyBrandTheme, resolveShellBrandAccent } from './brand-theme';
import { Field, PasswordField } from './components';
import { Form } from './store-workspace';
import { PinPad } from './pin-pad';
import { Button } from '@/components/design-system';
import { AuthFrame } from './auth-frame';
import styles from './pin-login.module.css';
import signup from './signup.module.css';

type Route = 'default' | 'account' | 'recover' | 'free' | 'pro';
function readRoute(): Route {
  const query = new URLSearchParams(window.location.search);
  const plan = query.get('daftar');
  if (plan === 'free' || plan === 'pro') return plan;
  const auth = query.get('auth');
  return auth === 'account' || auth === 'recover' ? auth : 'default';
}

export function PinLogin({
  brand,
  initialized,
  error,
  signingOut = false,
  onPlanIntentChange,
  onSignedIn,
}: {
  brand: Row | null;
  initialized: boolean | null;
  error: string;
  signingOut?: boolean;
  onPlanIntentChange?: (pro: boolean) => void;
  onSignedIn: () => Promise<void>;
}) {
  const [route, setRoute] = useState<Route>('default');
  const [terminal, setTerminal] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [destination, setDestination] = useState('');
  const [pilotFull, setPilotFull] = useState(false);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const registered = useRef(false);
  const [message, setMessage] = useState('');
  const [organizations, setOrganizations] = useState<
    { id: string; name: string }[]
  >([]);
  const [terminalError, setTerminalError] = useState('');
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const sending = useRef(false);
  const choosingOrganization = useRef(false);
  const planIntent = useRef(onPlanIntentChange);
  useEffect(() => {
    planIntent.current = onPlanIntentChange;
  }, [onPlanIntentChange]);
  const change = useCallback((next: Route) => {
    setRoute(next);
    setPilotFull(false);
    setQueuePosition(null);
    setDestination('');
    setMessage('');
    setPinError('');
    setOrganizations([]);
    choosingOrganization.current = false;
    setResetKey((n) => n + 1);
    planIntent.current?.(next === 'pro');
  }, []);
  function navigate(next: Route, replace = false) {
    const url = new URL(window.location.href);
    url.searchParams.delete('daftar');
    url.searchParams.delete('auth');
    if (next === 'pro' || next === 'free') url.searchParams.set('daftar', next);
    else if (next !== 'default') url.searchParams.set('auth', next);
    window.history[replace ? 'replaceState' : 'pushState'](
      window.history.state,
      '',
      url,
    );
    change(next);
  }
  useEffect(() => {
    const sync = () => change(readRoute());
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [change]);
  useEffect(() => {
    applyBrandTheme(resolveShellBrandAccent(brand?.accentColor));
  }, [brand?.accentColor]);
  async function loadTerminal() {
    setLoading(true);
    try {
      const result = await api('/auth/terminal');
      setTerminal(result.terminal);
      setTerminalError('');
    } catch (e) {
      setTerminalError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void loadTerminal();
  }, []);
  useEffect(() => {
    if (!until) return;
    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [until]);
  async function loginPin(pin: string) {
    if (sending.current || seconds > 0) return;
    sending.current = true;
    setBusy(true);
    setPinError('');
    try {
      await api('/auth/pin', 'POST', { pin });
      await onSignedIn();
    } catch (e) {
      const failure = e as Error & { retryAfter?: number; code?: string };
      setPinError(failure.message);
      if (failure.retryAfter) {
        setSeconds(failure.retryAfter);
        setUntil(Date.now() + failure.retryAfter * 1000);
      }
      if (failure.code === 'TERMINAL_REQUIRED') setTerminal(null);
      setResetKey((n) => n + 1);
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }

  const canPin = Boolean(initialized && terminal?.has_pins);
  const pinMode = canPin && route === 'default';
  const register = initialized && (route === 'free' || route === 'pro');
  const recover = initialized && route === 'recover';
  const title =
    initialized === false
      ? 'Siapkan kedai'
      : register
        ? route === 'pro'
          ? 'Langganan Pro'
          : 'Daftar Free'
        : recover
          ? destination
            ? 'Buat kata sandi baru'
            : 'Lupa kata sandi?'
          : pinMode
            ? 'Masuk dengan PIN'
            : 'Masuk ke akun';
  const description =
    initialized === false
      ? 'Buat akun pemilik dan outlet pertamamu.'
      : register
        ? queuePosition !== null ? `Posisi kamu di daftar tunggu: ${queuePosition}.`
          : pilotFull ? destination ? `Masukkan kode yang dikirim ke ${destination}.` : 'Tempat pilot penuh. Verifikasi email untuk masuk daftar tunggu.'
          : route === 'pro'
          ? 'Daftar dengan nomor WhatsApp untuk lanjut ke pembayaran Pro lewat QRIS.'
          : 'Daftar dengan nomor WhatsApp. Tanpa kode verifikasi.'
        : recover
          ? destination
            ? `Jika email terdaftar, kode dikirim ke ${destination}. Gunakan kode terbaru dalam 10 menit.`
            : 'Masukkan email akunmu. Untuk akun tanpa email, hubungi bantuan Posmivo.'
          : loading
            ? 'Menyiapkan akses masuk…'
            : pinMode
              ? [terminal?.outlet_name, 'Masukkan PIN 6 digit.']
                  .filter(Boolean)
                  .join(' · ')
              : terminalError
                ? 'PIN belum bisa dimuat. Masuk dengan akun atau coba lagi.'
                : terminal && !terminal.has_pins
                  ? 'PIN tim belum diatur. Masuk dengan akun dulu.'
                  : 'Gunakan nomor WhatsApp atau email akunmu.';
  const shared = {
    inlineFeedback: true,
    successMessage: null,
    onBusyChange: setBusy,
  };
  const back = (
    <Button variant="link" disabled={busy} onClick={() => navigate('account')}>
      Kembali ke masuk
    </Button>
  );
  // Signup forms are taller; keep the brand in the panel so the form gets the first screen.
  return (
    <AuthFrame title={title} description={description} brandOnBackdrop={!register}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {initialized === null && error && (
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Muat ulang halaman
        </Button>
      )}
      {message && (
        <p className={styles.notice} role="status">
          {message}
        </p>
      )}
      {loading || initialized === null || signingOut ? (
        <p role="status">
          {signingOut ? 'Mengakhiri sesi…' : 'Menyiapkan akses…'}
        </p>
      ) : register ? (
        <>
          {queuePosition === null && <Form
            key="register"
            {...shared}
            label={
              pilotFull ? destination ? 'Konfirmasi kode' : 'Kirim kode email' : route === 'pro'
                ? 'Daftar & lanjut ke tagihan Pro'
                : 'Buat akun Free'
            }
            busyLabel="Membuat akun…"
            submit={async (data) => {
              const email = String(data.email ?? '').trim();
              registered.current = false;
              const owner = {
                displayName: String(data.displayName ?? '').trim(),
                phone: String(data.phone ?? '').trim(),
                password: data.password,
                ...(email ? { email } : {}),
              };
              if (!pilotFull) {
                try {
                  await api('/auth/register', 'POST', owner);
                } catch (error) {
                  if ((error as { code?: string }).code !== 'FREE_PILOT_FULL') throw error;
                  setPilotFull(true);
                  return;
                }
              } else if (!destination) {
                await api('/auth/email-code', 'POST', { email, purpose: 'register' });
                setDestination(email);
                return;
              } else {
                const result = await api('/auth/email-code/confirm', 'POST', {
                  ...owner, email: destination, code: data.code, purpose: 'register',
                });
                if (result.waitlisted) {
                  setQueuePosition(result.position);
                  return;
                }
                if (result.signIn) {
                  navigate('account', true);
                  setMessage('Silakan masuk dengan akunmu.');
                  return;
                }
              }
              registered.current = true;
            }}
            onDone={async () => {
              if (!registered.current) return;
              await onSignedIn();
              setRoute('account');
            }}
          >
            <Field
              label="Nama pemilik"
              name="displayName"
              maxLength={120}
              autoComplete="name"
              placeholder="Contoh: Dewi Putri"
            />
            <Field
              label="Nomor WhatsApp"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Contoh: 0812 3456 7890"
            />
            <PasswordField setup />
            {!destination && <Field
              label={pilotFull ? 'Email untuk daftar tunggu' : 'Email (opsional)'}
              name="email"
              type="email"
              required={pilotFull}
              autoComplete="email"
              placeholder="Contoh: dewi@kedai.id"
            />}
            {destination && <Field label="Kode email enam digit" name="code" pattern="[0-9]{6}" maxLength={6} inputMode="numeric" autoComplete="one-time-code" />}
          </Form>}
          <div className={`${styles.links} ${signup.signupLinks}`}>
            {destination && queuePosition === null && <Button variant="link" disabled={busy} onClick={() => setDestination('')}>Ubah email atau minta kode lagi</Button>}
            {back}
          </div>
        </>
      ) : recover ? (
        <>
          {destination ? (
            <Form
              key="confirm-recover"
              {...shared}
              label="Ganti kata sandi"
              busyLabel="Mengganti kata sandi…"
              submit={async (data) => {
                await api('/auth/email-code/confirm', 'POST', {
                  ...data,
                  email: destination,
                  purpose: 'recover',
                });
              }}
              onDone={() => {
                navigate('account', true);
                setMessage(
                  'Kata sandi sudah diganti. Masuk dengan kata sandi barumu.',
                );
              }}
            >
              <Field
                label="Kode email enam digit"
                name="code"
                pattern="[0-9]{6}"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
              />
              <PasswordField setup />
            </Form>
          ) : (
            <Form
              key="request-recover"
              {...shared}
              label="Kirim kode email"
              busyLabel="Mengirim permintaan…"
              submit={async ({ email }) => {
                await api('/auth/email-code', 'POST', {
                  email,
                  purpose: 'recover',
                });
                setDestination(String(email));
              }}
            >
              <Field
                label="Alamat email pemilik"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Contoh: dewi@kedai.id"
                hint="Kamu bisa meminta kode baru setelah 60 detik."
              />
            </Form>
          )}
          <div className={styles.links}>
            {destination && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setDestination('')}
              >
                Ubah email atau minta kode lagi
              </Button>
            )}
            {back}
          </div>
        </>
      ) : pinMode ? (
        <div data-login-mode="pin">
          <PinPad
            onComplete={loginPin}
            disabled={busy || seconds > 0}
            resetKey={resetKey}
          />
          <p
            className={pinError ? styles.error : styles.feedback}
            role={pinError ? 'alert' : 'status'}
          >
            {busy
              ? 'Sedang masuk…'
              : seconds
                ? `Coba lagi dalam ${seconds} detik.`
                : pinError}
          </p>
          <div className={styles.links}>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => navigate('account')}
            >
              Masuk dengan akun
            </Button>
          </div>
        </div>
      ) : (
        <>
          {(terminalError || pinError) && (
            <p role="alert" className={styles.error}>
              {terminalError || pinError}
            </p>
          )}
          <Form
            key={initialized ? 'account' : 'setup'}
            {...shared}
            label={
              organizations.length
                ? 'Masuk ke organisasi'
                : initialized
                  ? 'Masuk'
                  : 'Buat kedai'
            }
            busyLabel={initialized ? 'Sedang masuk…' : 'Membuat kedai…'}
            submit={async (data) => {
              const identifier = String(data.identifier ?? '').trim();
              const payload = initialized
                ? {
                    ...(identifier.includes('@')
                      ? { email: identifier }
                      : { phone: identifier }),
                    password: data.password,
                    ...(data.organizationId
                      ? { organizationId: data.organizationId }
                      : {}),
                  }
                : data;
              const result = await api(
                initialized ? '/auth/login' : '/auth/setup',
                'POST',
                payload,
              );
              choosingOrganization.current = Boolean(result.organizations);
              if (result.organizations) setOrganizations(result.organizations);
            }}
            onDone={async () => {
              if (!choosingOrganization.current) await onSignedIn();
            }}
          >
            {!initialized ? (
              <>
                <Field label="Nama kedai" name="businessName" />
                <Field label="Nama outlet" name="outletName" />
                <Field
                  label="Nama kamu"
                  name="displayName"
                  autoComplete="name"
                />
                <Field
                  label="Alamat email"
                  name="email"
                  type="email"
                  autoComplete="username"
                />
              </>
            ) : (
              <Field
                label="Nomor WhatsApp atau email"
                name="identifier"
                autoComplete="username"
                placeholder="0812 3456 7890 atau email"
              />
            )}
            <PasswordField setup={!initialized} />
            {organizations.length > 0 && (
              <Field
                label="Organisasi"
                name="organizationId"
                options={organizations.map(({ id, name }) => ({
                  value: id,
                  label: name,
                }))}
              />
            )}
            {initialized && (
              <div className={styles.recover}>
                <Button
                  variant="link"
                  disabled={busy}
                  onClick={() => navigate('recover')}
                >
                  Lupa kata sandi?
                </Button>
              </div>
            )}
          </Form>
          {initialized && (
            <div className={styles.links}>
              {canPin && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => navigate('default')}
                >
                  Masuk dengan PIN
                </Button>
              )}
              <div className={styles.signupPrompt}>
                <p>Belum punya akun?</p>
                <Button
                  className={styles.signupAction}
                  variant="link"
                  disabled={busy}
                  onClick={() => navigate('free')}
                >
                  Daftar Free
                </Button>
              </div>
              {terminalError && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={loadTerminal}
                >
                  Coba muat akses PIN
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </AuthFrame>
  );
}
