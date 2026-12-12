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
                      ? '/images/brand/posmivo-symbol-inverse.svg?v=kafe1'
                      : '/images/brand/posmivo-symbol.svg?v=kafe1'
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
                  Masuk dengan akun
                </button>
              </div>
            )}

            <header className={styles.cardHeader}>
              <h1>
                {initialized === false
                  ? 'Siapkan kedai'
                  : pinMode
                    ? 'Masuk dengan PIN'
                    : 'Masuk ke akun'}
              </h1>
              <p className={styles.intro}>
                {initialized === false
                  ? 'Buat akun pemilik dan outlet pertamamu.'
                  : loading
                    ? 'Menyiapkan akses masuk…'
                    : pinMode
                      ? 'Masukkan PIN 6 digit untuk membuka kasir.'
                      : !terminal && pinError
                        ? 'Akses PIN belum bisa dimuat. Coba lagi atau masuk dengan nomor WhatsApp atau email.'
                        : terminal && !terminal.has_pins
                          ? 'PIN tim belum diatur. Masuk dengan nomor WhatsApp atau email dan kata sandi.'
                          : 'Masukkan nomor WhatsApp dan kata sandi akunmu. Akun lama juga bisa masuk dengan email.'}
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
                    const payload = initialized
                      ? (() => {
                          const identifier = String(data.identifier ?? '').trim();
                          return {
                            ...(identifier.includes('@')
                              ? { email: identifier }
                              : { phone: identifier }),
                            password: data.password,
                            ...(data.organizationId
                              ? { organizationId: data.organizationId }
                              : {}),
                          };
                        })()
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
                      <Field label="Nama kamu" name="displayName" />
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
                      type="text"
                      autoComplete="username"
                      placeholder="0812 3456 7890 atau email lama"
                    />
                  )}
                  <PasswordField setup={!initialized} />
                  {organizations.length > 0 && (
                    <Field
                      label="Organisasi"
                      name="organizationId"
                      options={organizations.map(({ id, name }) => ({ value: id, label: name }))}
                    />
                  )}
                </Form>
                {initialized && (
                  <div className={styles.authActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setRegisterPro(false);
                        onPlanIntentChange?.(false);
                        setPurpose('register');
                        setMessage('');
                      }}
                    >
                      Daftar Free
                    </Button>
                    <Button
                      type="button"
                      variant="tertiary"
                      onClick={() => {
                        setPurpose('recover');
                        setDestination('');
                        setMessage('');
                      }}
                    >
                      Lupa kata sandi?
                    </Button>
                    {message && <p className={styles.statusMessage} role="status">{message}</p>}
                  </div>
                )}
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
            {purpose === 'register' && (
              <Dialog
                open
                title={registerPro ? 'Langganan Pro' : 'Daftar Free'}
                onClose={() => setPurpose(undefined)}
              >
                <div className={styles.dialogBody}>
                  <p className={styles.dialogIntro}>
                    {registerPro
                      ? 'Buat akun pemilik dengan nomor WhatsApp untuk lanjut bayar Pro lewat QRIS. Pemberitahuan aktivasi akan dikirim ke WhatsApp ini.'
                      : 'Buat akun pemilik dan outlet pertamamu dengan nomor WhatsApp. Tanpa kode verifikasi.'}
                  </p>
                  <Form
                    key="register-phone"
                    label={registerPro ? 'Daftar & lanjut ke tagihan Pro' : 'Buat akun Free'}
                    busyLabel="Membuat akun…"
                    successMessage={null}
                    submit={async (data) => {
                      const email = String(data.email ?? '').trim();
                      await api('/auth/register', 'POST', {
                        displayName: String(data.displayName ?? '').trim(),
                        phone: String(data.phone ?? '').trim(),
                        password: data.password,
                        ...(email ? { email } : {}),
                      });
                    }}
                    onDone={async () => {
                      setPurpose(undefined);
                      await onSignedIn();
                    }}
                  >
                    <Field
                      label="Nama pemilik"
                      name="displayName"
                      maxLength={120}
                      autoComplete="name"
                      placeholder="Nama lengkap atau panggilan"
                    />
                    <Field
                      label="Nomor WhatsApp"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0812 3456 7890"
                    />
                    <PasswordField setup />
                    <Field
                      label="Email (opsional)"
                      name="email"
                      type="email"
                      required={false}
                      autoComplete="email"
                      placeholder="Opsional, hanya untuk profil"
                    />
                  </Form>
                  <div className={styles.dialogSecondaryActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setPurpose(undefined)}
                    >
                      Sudah punya akun? Masuk
                    </Button>
                  </div>
                </div>
              </Dialog>
            )}
            {purpose === 'recover' && (
              <Dialog
                open
                title="Pulihkan kata sandi"
                onClose={() => setPurpose(undefined)}
              >
                <div className={styles.dialogBody}>
                  <p className={styles.dialogIntro}>
                    Pemulihan otomatis tersedia untuk akun yang memiliki email terdaftar. Jika akunmu hanya memakai nomor WhatsApp, hubungi bantuan Posmivo.
                  </p>
                  {destination ? (
                    <>
                      <p className={styles.dialogIntro}>
                        Kode untuk {destination} berlaku 10 menit. Gunakan kode terbaru.
                      </p>
                      <Form
                        key="confirm-recover"
                        label="Ganti kata sandi"
                        successMessage={null}
                        submit={async (data) => {
                          const result = await api('/auth/email-code/confirm', 'POST', {
                            ...data,
                            email: destination,
                            purpose: 'recover',
                          });
                          setPurpose(undefined);
                          if (result.signIn) {
                            setMessage('Masuk dengan kata sandi barumu untuk melanjutkan.');
                          }
                        }}
                      >
                        <Field
                          label="Kode email enam digit"
                          name="code"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          autoComplete="one-time-code"
                        />
                        <PasswordField setup />
                      </Form>
                      <div className={styles.dialogSecondaryActions}>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setDestination('')}
                        >
                          Ubah email atau minta kode lagi
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Form
                      key="request-recover"
                      label="Kirim kode email"
                      successMessage={null}
                      submit={async ({ email }) => {
                        await api('/auth/email-code', 'POST', { email, purpose: 'recover' });
                        setDestination(String(email));
                      }}
                    >
                      <Field
                        label="Alamat email pemilik"
                        name="email"
                        type="email"
                        autoComplete="email"
                      />
                      <p className={styles.dialogHint}>
                        Kamu bisa meminta kode baru setelah 60 detik.
                      </p>
                    </Form>
                  )}
                </div>
              </Dialog>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
