'use client';
import { useEffect, useRef, useState } from 'react';
import { posmivoBrand } from '@pos/contracts';
import { api, type Row } from './lib';
import {
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';
import { BrandLogo, Field, PasswordField } from './components';
import { useOptionalTheme } from '../lib/v8/theme';
import { Form, ErrorLine } from './page';
import { PinPad } from './pin-pad';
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
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const sending = useRef(false);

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
  const hasCustomLogo =
    Boolean(brand?.logoUrl) && brand?.logoUrl !== posmivoBrand.logoUrl;
  return (
    <main
      className={styles.scene}
      style={brandTheme(authAccent, resolvedTheme) as React.CSSProperties}
    >
      <div className={styles.body}>
        <div className={styles.caption}>
          <div className={styles.photoFrame}>
            <img
              src="/images/velodrome/hero-pos.webp"
              className={styles.photo}
              alt=""
              width={1600}
              height={540}
              fetchPriority="high"
              decoding="async"
            />
            <div className={styles.heroChrome}>
              <div className={styles.heroBrandPill} aria-hidden="true">
                <img
                  src="/images/brand/posmivo-symbol-inverse.svg"
                  alt=""
                  width={22}
                  height={22}
                />
                <span>{posmivoBrand.name}</span>
              </div>
              <div className={styles.heroCopy}>
                <p className={styles.photoTitle}>
                  <span className={styles.photoTitleLight}>Kasir cerdas,</span>
                  <span className={styles.photoTitleItalic}>
                    untuk setiap bisnis.
                  </span>
                </p>
                <p className={styles.photoSub}>
                  Kelola transaksi, meja, dan operasional kedai dalam satu tempat.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div
          className={styles.access}
          data-login-mode={pinMode ? 'pin' : undefined}
        >
          <section
            className={styles.card}
            aria-label="Masuk ke kedai"
          >
            <header className={styles.brand}>
              {hasCustomLogo ? (
                <BrandLogo
                  src={brand?.logoUrl}
                  name={brand?.name ?? posmivoBrand.name}
                  color={authAccent}
                />
              ) : (
                <span className={styles.brandMark} aria-hidden="true">
                  <img
                    src="/images/posmivo-symbol-ink.svg"
                    alt=""
                    width={26}
                    height={26}
                  />
                </span>
              )}
              <span className={styles.brandWordmark}>{posmivoBrand.name}</span>
              {terminal &&
                terminal.outlet_name !== (brand?.name ?? posmivoBrand.name) && (
                  <p className={styles.outlet}>{terminal.outlet_name}</p>
                )}
            </header>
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
                    ? 'Masukkan PIN 6 digit.'
                    : !terminal && pinError
                      ? 'Akses PIN belum bisa dimuat. Coba lagi atau masuk dengan email.'
                      : terminal && !terminal.has_pins
                        ? 'PIN tim belum diatur. Masuk dengan email dan kata sandi.'
                        : 'Masukkan email dan kata sandi akunmu.'}
            </p>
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
              <>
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
              </>
            ) : (
              <>
                <ErrorLine error={pinError} />
                <Form
                  key={String(initialized)}
                  successMessage={null}
                  label={initialized ? 'Masuk' : 'Buat kedai'}
                  busyLabel="Sedang masuk…"
                  onDone={onSignedIn}
                  submit={(data) =>
                    api(
                      initialized ? '/auth/login' : '/auth/setup',
                      'POST',
                      data,
                    )
                  }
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
                </Form>
              </>
            )}
            {terminal?.has_pins && (
              <button
                type="button"
                className={styles.alternate}
                disabled={busy}
                onClick={() => {
                  setPassword(!password);
                  setPinError('');
                  setResetKey((v) => v + 1);
                }}
              >
                {pinMode ? 'Masuk dengan email' : 'Masuk dengan PIN'}
              </button>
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
          </section>
        </div>
      </div>
    </main>
  );
}
