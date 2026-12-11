'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Button, StatusBadge, SurfaceCard, TextInput, ThemeSwitcher } from '@/components/design-system';
import { api, rupiah, type Row } from '../../lib';

type MenuProduct = { id: string; name: string; sku: string | null; price: number; categoryName: string | null };

export default function OutletSelfOrderPage({ params }: { params: Promise<{ outletId: string }> }) {
  const { outletId } = use(params);
  const [menu, setMenu] = useState<{ outlet: Row; products: MenuProduct[] } | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [channel, setChannel] = useState<'qr' | 'whatsapp'>('qr');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<Row | null>(null);

  useEffect(() => {
    void api(`/public/outlets/${outletId}/menu`).then(setMenu, (e: Error) => setError(e.message));
  }, [outletId]);

  const items = useMemo(() => {
    if (!menu) return [];
    return menu.products
      .filter((p) => (cart[p.id] ?? 0) > 0)
      .map((p) => ({ ...p, quantity: cart[p.id]! }));
  }, [menu, cart]);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function submitOrder() {
    setBusy(true);
    setError('');
    try {
      const storageKey = `posmivo-self-order-attempt:${outletId}`;
      const attempt = sessionStorage.getItem(storageKey) || crypto.randomUUID();
      sessionStorage.setItem(storageKey, attempt);
      const res = await api(`/public/outlets/${outletId}/self-orders`, 'POST', {
        channel,
        customerName: customerName.trim(),
        orderType,
        ...(orderType === 'dine_in' && tableNumber.trim() ? { tableNumber: Number(tableNumber) } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
      }, attempt);
      sessionStorage.removeItem(storageKey);
      setSubmitted(res);
      setCart({});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image src="/images/brand/posmivo-symbol.svg" alt="" width={36} height={36} className="dark:hidden" />
          <Image src="/images/brand/posmivo-symbol-inverse.svg" alt="" width={36} height={36} className="hidden dark:block" />
          <div>
            <strong className="block text-base">{menu?.outlet.name ?? 'Pesan mandiri Posmivo'}</strong>
            <span className="text-xs text-[var(--color-text-secondary)]">Pemesanan per outlet · Bayar &amp; konfirmasi di kasir</span>
          </div>
        </div>
        <ThemeSwitcher compact />
      </header>

      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}

      {submitted ? (
        <SurfaceCard title={`Pesanan ${submitted.orderCode}`} subtitle="Tunjukkan kode ini ke kasir untuk konfirmasi dan pembayaran di depan.">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="warning">{submitted.statusLabel ?? 'Menunggu konfirmasi'}</StatusBadge>
            <span className="v8-tabular text-sm font-semibold">Total {rupiah(submitted.grandTotal)}</span>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pesanan belum diproses ke dapur/bar sampai kasir mengonfirmasi dan menerima pembayaran.
          </p>
          <Button variant="secondary" onClick={() => setSubmitted(null)}>Buat pesanan lagi</Button>
        </SurfaceCard>
      ) : menu ? (
        <>
          <SurfaceCard title="Menu outlet" subtitle="Pilih jumlah item lalu kirim untuk konfirmasi kasir.">
            <ul className="grid gap-2">
              {menu.products.map((p) => {
                const qty = cart[p.id] ?? 0;
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] p-3">
                    <div>
                      <strong className="block text-sm">{p.name}</strong>
                      <span className="v8-tabular text-xs text-[var(--color-text-secondary)]">{rupiah(p.price)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" disabled={qty === 0} aria-label={`Kurangi ${p.name}`} onClick={() => setCart((c) => ({ ...c, [p.id]: Math.max(0, (c[p.id] ?? 0) - 1) }))}>−</Button>
                      <span className="v8-tabular min-w-6 text-center text-sm font-semibold">{qty}</span>
                      <Button variant="secondary" aria-label={`Tambah ${p.name}`} onClick={() => setCart((c) => ({ ...c, [p.id]: (c[p.id] ?? 0) + 1 }))}>+</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </SurfaceCard>

          <SurfaceCard material="form" title="Detail pesanan">
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant={channel === 'qr' ? 'primary' : 'secondary'} onClick={() => setChannel('qr')}>QR Meja</Button>
                <Button type="button" variant={channel === 'whatsapp' ? 'primary' : 'secondary'} onClick={() => setChannel('whatsapp')}>WhatsApp</Button>
                <Button type="button" variant={orderType === 'dine_in' ? 'primary' : 'secondary'} onClick={() => setOrderType('dine_in')}>Makan di tempat</Button>
                <Button type="button" variant={orderType === 'takeaway' ? 'primary' : 'secondary'} onClick={() => setOrderType('takeaway')}>Bawa pulang</Button>
              </div>
              <label className="grid gap-1 text-sm">
                <span>Nama pemesan</span>
                <TextInput value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nama panggilan kamu" />
              </label>
              {orderType === 'dine_in' && menu.outlet.usesTables && (
                <label className="grid gap-1 text-sm">
                  <span>Nomor meja</span>
                  <TextInput type="number" min={1} max={200} value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="Contoh: 4" />
                </label>
              )}
              <label className="grid gap-1 text-sm">
                <span>Catatan (opsional)</span>
                <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Es sedikit, tanpa gula, dll." />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <strong className="v8-tabular text-base">Subtotal: {rupiah(subtotal)}</strong>
                <Button disabled={busy || items.length === 0 || customerName.trim().length < 2 || (orderType === 'dine_in' && menu.outlet.usesTables && !tableNumber.trim())} onClick={() => void submitOrder()}>
                  Kirim untuk konfirmasi kasir
                </Button>
              </div>
            </div>
          </SurfaceCard>
        </>
      ) : (
        <p role="status">Memuat menu outlet…</p>
      )}
    </main>
  );
}
