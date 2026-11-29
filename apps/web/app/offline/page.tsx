'use client';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import Receipt from '../receipt/[id]/page';
import { ThemeSwitcher } from '../../components/design-system';
import { Button } from '../../components/design-system/button';
import {
  MobileTopAppBar,
  MobileTopAppBarAction,
} from '../mobile-primitives';
import { probeServerHealth } from '../pwa-lifecycle';

export default function OfflineReceipt() {
  const [params, setParams] = useState<Promise<{ id: string }> | null>(null);
  const [missingReceipt, setMissingReceipt] = useState(false);
  const [online, setOnline] = useState(true);
  const [checking, setChecking] = useState(false);
  const [recoveryState, setRecoveryState] = useState<
    'idle' | 'ready' | 'unreachable'
  >('idle');

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('receipt');
    if (id && /^[0-9a-f-]{36}$/i.test(id)) {
      setParams(Promise.resolve({ id }));
    } else {
      setMissingReceipt(true);
    }
  }, []);

  const verifyConnection = useCallback(async () => {
    const isBrowserOnline =
      typeof navigator === 'undefined' ? true : navigator.onLine;
    setOnline(isBrowserOnline);
    if (!isBrowserOnline) {
      setRecoveryState('unreachable');
      return false;
    }
    setChecking(true);
    try {
      const ok = await probeServerHealth(true);
      setRecoveryState(ok ? 'ready' : 'unreachable');
      return ok;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!missingReceipt) return;
    const syncNetwork = () => {
      const nextOnline = navigator.onLine;
      setOnline(nextOnline);
      if (nextOnline) {
        void verifyConnection();
      } else {
        setRecoveryState('unreachable');
      }
    };
    setOnline(navigator.onLine);
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, [missingReceipt, verifyConnection]);

  if (params) return <Receipt params={params} />;

  const titleText =
    recoveryState === 'ready'
      ? 'Koneksi kembali tersambung'
      : online && recoveryState === 'unreachable'
        ? 'Server belum dapat dihubungi'
        : 'Perangkat sedang offline';

  const descriptionText =
    recoveryState === 'ready'
      ? 'Server HalmitPOS sudah aktif kembali. Ketuk Lanjutkan ke HalmitPOS untuk membuka kasir dan melanjutkan pekerjaanmu.'
      : 'Draf keranjang dan pesanan meja lokal tetap aman tersimpan di perangkat ini. Pembayaran, sinkronisasi, dan tutup shift menunggu koneksi kembali.';

  return (
    <main className="receiptPage offlineFallbackPage">
      <MobileTopAppBar
        variant="detail"
        className="offlineFallbackHeader"
        title="HalmitPOS offline"
        subtitle="Cadangan halaman aplikasi"
        leading={
          <MobileTopAppBarAction
            href="/"
            label="Kembali ke HalmitPOS"
            icon={<ArrowLeft size={20} strokeWidth={2.1} />}
          />
        }
        trailing={<ThemeSwitcher compact />}
      />
      <section className="offlineFallbackCard" role="status" aria-live="polite">
        {missingReceipt ? (
          <>
            <span className="mobileOrderDetailIconBadge" aria-hidden="true">
              {recoveryState === 'ready' ? (
                <Wifi size={22} strokeWidth={2} />
              ) : (
                <WifiOff size={22} strokeWidth={2} />
              )}
            </span>
            <h2>{titleText}</h2>
            <p className="muted">{descriptionText}</p>
            <div className="offlineFallbackActions">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={checking}
                leadingIcon={
                  <RefreshCw
                    size={16}
                    strokeWidth={2}
                    className={checking ? 'animate-spin' : undefined}
                    aria-hidden="true"
                  />
                }
                onClick={() => void verifyConnection()}
              >
                {checking ? 'Memeriksa…' : 'Coba sambungkan ulang'}
              </Button>
              <a className="offlineHomeCta" href="/">
                {recoveryState === 'ready'
                  ? 'Lanjutkan ke HalmitPOS'
                  : 'Kembali ke HalmitPOS'}
              </a>
            </div>
          </>
        ) : (
          <p>Menyiapkan struk…</p>
        )}
      </section>
    </main>
  );
}
