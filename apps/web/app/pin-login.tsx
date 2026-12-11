'use client';
import { useEffect, useRef, useState } from 'react';
import { posmivoBrand } from '@pos/contracts';
import { api, type Row } from './lib';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';
import { Field, PasswordField } from './components';
import { useOptionalTheme } from '../lib/design-system/theme';
import { Form, ErrorLine } from './page';
import { PinPad } from './pin-pad';
import { Button, Dialog } from '@/components/design-system';
import styles from './pin-login.module.css';

export function PinLogin({
  brand,
  initialized,
  error,
  signingOut = false,
  onSignedIn,
}: {
  brand: Row | null;
  initialized: boolean | null;
  error: string;
  signingOut?: boolean;
  onSignedIn: () => Promise<void>;
}) {
  const [terminal, setTerminal] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState(false);
  const [purpose, setPurpose] = useState<'register' | 'recover'>();
  const [destination, setDestination] = useState('');
  const [registerPro, setRegisterPro] = useState(false);
  const [message, setMessage] = useState('');
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([]);
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const sending = useRef(false);
  const choosingOrganization = useRef(false);

  const theme = useOptionalTheme();
  const resolvedTheme = theme?.resolvedTheme ?? 'light';

  useEffect(() => {
    applyBrandTheme(resolveShellBrandAccent(brand?.accentColor), resolvedTheme);
  }, [brand?.accentColor, resolvedTheme]);
  async function loadTerminal() {
    setLoading(true);
    try {
      const data = await api('/auth/terminal');
      setTerminal(data.terminal);
      setPinError('');
    } catch (e) {
      setPinError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void loadTerminal();
  }, []);
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get('daftar');
    if (initialized && (plan === 'free' || plan === 'pro')) {
      setRegisterPro(plan === 'pro');
      setPassword(true);
      setPurpose('register');
    }
  }, [initialized]);
  useEffect(() => {
    if (!until) return;
    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [until]);
  async function login(pin: string) {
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
      setResetKey((key) => key + 1);
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  const pinMode = !!terminal?.has_pins && !password && initialized !== false;
  const authAccent = resolveShellBrandAccent(brand?.accentColor);

  return (
    <main
      className={styles.scene}
      style={
        APPEARANCE_CUSTOMIZATION_ENABLED
          ? (brandTheme(authAccent, resolvedTheme) as React.CSSProperties)
          : undefined
      }
    >
      <div className={styles.backdrop} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/velodrome/hero-pos.webp"
          className={styles.backdropPhoto}
          alt=""
          width={1600}
          height={900}
          fetchPriority="high"
          decoding="async"
        />
        <div className={styles.backdropScrim} />
      </div>

      <div className={styles.body}>
        <div className={styles.caption}>
          <div className={styles.heroChrome}>
            <div className={styles.heroTopRow}>
              <div className={styles.heroBrandPill}>
                <img
                  src={
                    resolvedTheme === 'dark'
                      ? '/images/brand/posmivo-symbol-inverse.svg?v=h2'
                      : '/images/brand/posmivo-symbol.svg?v=h2'
                  }
                  alt=""
                  width={22}
                  height={22}
                />
                <span>{posmivoBrand.name}</span>
              </div>
            </div>

            <div className={styles.heroCopy}>
              <p className={styles.photoTitle}>
                <span className={styles.photoTitleLight}>Kasir kedai,</span>
                <span className={styles.photoTitleItalic}>
                  untuk setiap bisnis.
                </span>
              </p>
              <p className={styles.photoSub}>
                Kelola transaksi, antrean meja, shift kas, dan stok kedai dalam
                satu ruang kerja yang cepat.
              </p>
            </div>
          </div>
        </div>

        <div
          className={styles.access}
          data-login-mode={pinMode ? 'pin' : undefined}
        >
          <section className={styles.card} aria-label="Masuk ke kedai">
            {terminal?.has_pins && initialized !== false && (
              <div
                className={styles.modeSwitch}
                role="tablist"
                aria-label="Metode masuk"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pinMode}
                  disabled={busy}
                  className={pinMode ? styles.modeTabActive : styles.modeTab}
                  onClick={() => {
                    if (!pinMode) {
                      setPassword(false);
                      setPinError('');
                      setResetKey((v) => v + 1);
                    }
                  }}
                >
                  Masuk dengan PIN
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!pinMode}
                  disabled={busy}
                  className={!pinMode ? styles.modeTabActive : styles.modeTab}
                  onClick={() => {
                    if (pinMode) {
                      setPassword(true);
                      setPinError('');
                      setResetKey((v) => v + 1);
                    }
                  }}
                >
                  Masuk dengan email
                </button>
              </div>
            )}

            <header className={styles.cardHeader}>
              <h1>
                {initialized === false
                  ? 'Siapkan kedai'
                  : pinMode
                    ? 'Masuk dengan PIN'
                    : 'Masuk dengan email'}
              </h1>
              <p className={styles.intro}>
                {initialized === false
                  ? 'Buat akun pemilik dan outlet pertamamu.'
                  : loading
                    ? 'Menyiapkan akses masuk…'
                    : pinMode
                      ? 'Masukkan PIN 6 digit untuk membuka kasir.'
                      : !terminal && pinError
                        ? 'Akses PIN belum bisa dimuat. Coba lagi atau masuk dengan email.'
                        : terminal && !terminal.has_pins
                          ? 'PIN tim belum diatur. Masuk dengan email dan kata sandi.'
                          : 'Masukkan email dan kata sandi akunmu.'}
              </p>
            </header>

            <ErrorLine error={error} />
            {initialized === null && error && (
              <button
                type="button"
                className={styles.retryAction}
                onClick={() => window.location.reload()}
              >
                Muat ulang halaman
              </button>
            )}
            {loading || initialized === null || signingOut ? (
              <div className={styles.statusBox} role="status">
                <span className={styles.statusDot} aria-hidden="true" />
                <span>
                  {signingOut ? 'Mengakhiri sesi…' : 'Menyiapkan akses…'}
                </span>
              </div>
            ) : pinMode ? (
              <div className={styles.pinStage}>
                <PinPad
                  onComplete={(pin) => void login(pin)}
                  disabled={busy || seconds > 0}
                  resetKey={resetKey}
                />
                <p
                  role={pinError ? 'alert' : 'status'}
                  className={`${styles.feedback} ${pinError ? styles.error : ''}`}
                >
                  {busy
                    ? 'Sedang masuk…'
                    : seconds > 0
                      ? `Coba lagi dalam ${seconds} detik.`
                      : pinError}
                </p>
              </div>
            ) : (
              <div className={styles.emailStage}>
                <ErrorLine error={pinError} />
                <Form
                  key={String(initialized)}
                  successMessage={null}
                  label={organizations.length ? 'Masuk ke organisasi' : initialized ? 'Masuk' : 'Buat kedai'}
                  busyLabel="Sedang masuk…"
                  submit={async (data) => {
                    const result = await api(
                      initialized ? '/auth/login' : '/auth/setup',
                      'POST',
                      data,
                    );
                    choosingOrganization.current = Boolean(result.organizations);
                    if (result.organizations) setOrganizations(result.organizations);
                  }}
                  onDone={async () => {
                    if (!choosingOrganization.current) await onSignedIn();
                  }}
                >
                  {!initialized && (
                    <>
                      <Field label="Nama kedai" name="businessName" />
                      <Field label="Nama outlet" name="outletName" />
                      <Field label="Nama kamu" name="displayName" />
                    </>
                  )}
                  <Field
                    label="Alamat email"
                    name="email"
                    type="email"
                    autoComplete="username"
                  />
                  <PasswordField setup={!initialized} />
                  {organizations.length > 0 && (
                    <Field
                      label="Organisasi"
                      name="organizationId"
                      options={organizations.map(({ id, name }) => ({ value: id, label: name }))}
                    />
                  )}
                </Form>
                {initialized && <>
                  <Button variant="secondary" onClick={() => { setPurpose('register'); setDestination(''); setMessage(''); }}>Daftar Free</Button>
                  <Button variant="secondary" onClick={() => { setPurpose('recover'); setDestination(''); setMessage(''); }}>Lupa kata sandi?</Button>
                  {message && <p role="status">{message}</p>}
                </>}
              </div>
            )}
            {!terminal && !loading && pinError && (
              <button
                type="button"
                className={styles.alternate}
                onClick={() => void loadTerminal()}
              >
                Coba muat akses PIN
              </button>
            )}
            {purpose && <Dialog open title={purpose === 'register' ? (registerPro ? 'Langganan Pro' : 'Daftar Free') : 'Pulihkan kata sandi'} onClose={() => setPurpose(undefined)}>
              {purpose === 'register' && registerPro && <p>Verifikasi email untuk lanjut ke tagihan Pro. Paket aktif setelah pembayaran dikonfirmasi.</p>}
              {destination ? <>
                <p>Kode untuk {destination} berlaku 10 menit. Gunakan kode terbaru.</p>
                <Form key="confirm" label={purpose === 'register' ? (registerPro ? 'Lanjut ke tagihan Pro' : 'Buat akun Free') : 'Ganti kata sandi'} successMessage={null}
                  submit={async (data) => {
                    const result = await api('/auth/email-code/confirm', 'POST', { ...data, email: destination, purpose });
                    setPurpose(undefined);
                    if (result.waitlisted) setMessage(`Kuota 40 outlet pilot Free sedang penuh. Email kamu tercatat di daftar tunggu (urutan ke-${result.position}) dengan jendela klaim 24 jam saat slot tersedia.`);
                    else if (result.signIn) setMessage('Masuk dengan email dan kata sandi untuk melanjutkan.');
                    else await onSignedIn();
                  }}>
                  <Field label="Kode email enam digit" name="code" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" />
                  {purpose === 'register' && <Field label="Nama pemilik" name="displayName" />}
                  <PasswordField setup />
                </Form>
                <Button variant="secondary" onClick={() => setDestination('')}>Ubah email atau minta kode lagi</Button>
              </> : <Form key="request" label="Kirim kode email" successMessage={null} submit={async ({ email }) => {
                await api('/auth/email-code', 'POST', { email, purpose });
                setDestination(String(email));
              }}>
                <Field label="Alamat email pemilik" name="email" type="email" autoComplete="email" />
                <p>Kamu bisa meminta kode baru setelah 60 detik.</p>
              </Form>}
              {purpose === 'register' && registerPro && <Button variant="secondary" onClick={() => setPurpose(undefined)}>Sudah punya akun? Masuk</Button>}
            </Dialog>}
          </section>
        </div>
      </div>
    </main>
  );
}
