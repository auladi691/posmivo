'use client';
import { useEffect, useRef, useState } from 'react';
import { halmitBrand } from '@pos/contracts';
import { api, type Row } from './lib';
import { brandTheme, applyBrandTheme } from './brand-theme';
import { BrandLogo, Field, PasswordField } from './components';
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

  useEffect(() => {
    applyBrandTheme(brand?.accentColor);
  }, [brand?.accentColor]);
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
  return (
    <main
      className={styles.scene}
      style={brandTheme(brand?.accentColor) as React.CSSProperties}
    >
      <div className={styles.body}>
        <aside className={styles.caption}>
          <h2>
            Selamat datang di
            <br />
            {brand?.name ?? halmitBrand.name}
          </h2>
          <p>Kasir, pesanan, stok, dan laporan kedai dalam satu ruang kerja.</p>
          <div className={styles.photoFrame}>
            <img
              src={halmitBrand.loginImage}
              className={styles.photo}
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </aside>
        <div className={styles.access}>
          <div className={styles.brand}>
            <BrandLogo
              src={brand?.logoUrl ?? halmitBrand.logoUrl}
              name={brand?.name ?? halmitBrand.name}
              color={brand?.accentColor}
            />
            <span>{brand?.name ?? halmitBrand.name}</span>
          </div>
          <section
            className={`${styles.card} ${pinMode ? styles.pinCard : ''}`}
            aria-label="Masuk ke kedai"
          >
            {terminal &&
              terminal.outlet_name !== (brand?.name ?? halmitBrand.name) && (
                <p className={styles.outlet}>{terminal.outlet_name}</p>
              )}
            <h1>
              {initialized === false
                ? 'Siapkan kedai'
                : pinMode
                  ? 'Masukkan PIN Anda'
                  : 'Selamat datang'}
            </h1>
            <p className={styles.intro}>
              {initialized === false
                ? 'Buat akun pemilik dan outlet pertama.'
                : pinMode
                  ? 'Enam angka untuk masuk ke akun Anda.'
                  : terminal && !terminal.has_pins
                    ? 'Belum ada PIN tim. Masuk dengan email untuk mengaturnya.'
                    : !terminal && initialized
                      ? 'Belum ada PIN tim. Masuk dengan email untuk mengaturnya.'
                      : 'Masuk dengan email dan kata sandi Anda.'}
            </p>
            <ErrorLine error={error} />
            {initialized === null && error && (
              <button type="button" onClick={() => window.location.reload()}>
                Muat ulang halaman
              </button>
            )}
            {loading || initialized === null || signingOut ? (
              <p role="status">
                {signingOut ? 'Mengakhiri sesi…' : 'Menyiapkan akses…'}
              </p>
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
                      <Field label="Nama Anda" name="displayName" />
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
                {pinMode ? 'Masuk dengan email' : 'Kembali ke PIN'}
              </button>
            )}
            {!terminal && !loading && pinError && (
              <button
                className={styles.alternate}
                onClick={() => void loadTerminal()}
              >
                Coba muat akses PIN
              </button>
            )}
          </section>
          <p className={styles.accessFooter}>Ruang kerja tim kedai</p>
        </div>
      </div>
    </main>
  );
}
