'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import Receipt from '../receipt/[id]/page';
import { ThemeSwitcher } from '../../components/design-system';
import {
  MobileTopAppBar,
  MobileTopAppBarAction,
} from '../mobile-primitives';

export default function OfflineReceipt() {
  const [params, setParams] = useState<Promise<{ id: string }> | null>(null);
  const [missingReceipt, setMissingReceipt] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('receipt');
    if (id && /^[0-9a-f-]{36}$/i.test(id)) {
      setParams(Promise.resolve({ id }));
    } else {
      setMissingReceipt(true);
    }
  }, []);

  if (params) return <Receipt params={params} />;

  return (
    <main className="receiptPage offlineFallbackPage">
      <MobileTopAppBar
        variant="detail"
        className="offlineFallbackHeader"
        title="Struk offline"
        subtitle="Penyimpanan lokal perangkat"
        leading={
          <MobileTopAppBarAction
            href="/"
            label="Kembali ke HalmitPOS"
            icon={<ArrowLeft size={20} strokeWidth={2.1} />}
          />
        }
        trailing={<ThemeSwitcher compact />}
      />
      <section className="offlineFallbackCard" role="status">
        {missingReceipt ? (
          <>
            <span className="mobileOrderDetailIconBadge" aria-hidden="true">
              <WifiOff size={22} strokeWidth={2} />
            </span>
            <h2>Struk offline tidak dipilih</h2>
            <p className="muted">
              Buka struk dari daftar pesanan atau kembali ke aplikasi kasir untuk
              melanjutkan transaksi.
            </p>
            <a className="offlineHomeCta" href="/">
              Kembali ke HalmitPOS
            </a>
          </>
        ) : (
          <p>Menyiapkan struk…</p>
        )}
      </section>
    </main>
  );
}
