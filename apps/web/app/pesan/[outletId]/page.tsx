'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Minus, Plus } from 'lucide-react';
import { Button, FormErrorsProvider, FormField, StatusBadge, SurfaceCard, TextInput } from '@/components/design-system';
import { api, resolveProductImage, rupiah, type Row } from '../../lib';
import { Modal } from '../../components';
import { translateKey, useOptionalI18n } from '@/lib/design-system/i18n';
import { ProductImage } from '../../product-image';
import productCardStyles from '../../cashier-product-card.module.css';

type Temperature = 'hot' | 'ice';
type MenuProduct = {
  id: string; name: string; sku: string | null; price: number; categoryId: string | null; categoryName: string | null; imageUrl: string | null;
  temperatures: Partial<Record<Temperature, number>> | null; soldOut: boolean; soldOutTemperatures: Temperature[];
};
/** Satu pilihan di keranjang; menu Hot/Ice punya pilihan per suhu dengan harga masing-masing. */
type MenuEntry = { key: string; productId: string; name: string; price: number; temperature?: Temperature };
const temperatureLabel = (t: Temperature) => (t === 'hot' ? 'Hot' : 'Ice');
const entryFor = (p: MenuProduct, t?: Temperature): MenuEntry => t
  ? { key: `${p.id}:${t}`, productId: p.id, name: `${p.name} · ${temperatureLabel(t)}`, price: p.temperatures![t]!, temperature: t }
  : { key: p.id, productId: p.id, name: p.name, price: p.price };
const menuEntries = (products: MenuProduct[]): MenuEntry[] =>
  products.flatMap((p) => p.temperatures ? (['hot', 'ice'] as const).filter((t) => p.temperatures![t]).map((t) => entryFor(p, t)) : [entryFor(p)]);

export default function OutletSelfOrderPage({ params, searchParams }: { params: Promise<{ outletId: string }>; searchParams: Promise<{ meja?: string }> }) {
  const { outletId } = use(params);
  const locale = useOptionalI18n()?.locale ?? 'id';
  // QR meja berisi `?meja=N`; nomor meja otomatis, pelanggan tidak mengetiknya.
  const { meja } = use(searchParams);
  const [menu, setMenu] = useState<{ outlet: Row; products: MenuProduct[]; categories: { id: string; name: string }[] } | null>(null);
  const [category, setCategory] = useState('');
  const [temperatureFor, setTemperatureFor] = useState<MenuProduct | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Row | null>(null);
  const [status, setStatus] = useState<Row | null>(null);

  useEffect(() => {
    void api(`/public/outlets/${outletId}/menu`).then(setMenu, (e: Error) => setError(e.message));
  }, [outletId]);

  // Simpan pesanan terakhir di tab ini agar status tetap terlacak setelah halaman dimuat ulang.
  const trackKey = `posmivo-self-order-${outletId}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(trackKey) ?? 'null');
      if (saved?.id) setSubmitted(saved);
    } catch {}
  }, [trackKey]);
  useEffect(() => {
    if (submitted) sessionStorage.setItem(trackKey, JSON.stringify(submitted));
    else sessionStorage.removeItem(trackKey);
  }, [submitted, trackKey]);

  // Lacak status pesanan dengan kode pesanan; berhenti saat pesanan ditolak atau sudah disajikan.
  useEffect(() => {
    if (!submitted) return;
    let stop = false;
    const tick = async () => {
      try {
        const next = await api(`/public/self-orders/${submitted.id}?code=${encodeURIComponent(submitted.orderCode)}`);
        if (stop) return;
        setStatus(next);
        if (next.status === 'rejected' || next.fulfillment === 'served') stop = true;
      } catch {}
    };
    void tick();
    const timer = setInterval(() => { if (!stop) void tick(); }, 10_000);
    return () => { stop = true; clearInterval(timer); };
  }, [submitted]);

  const waiting = !status || status.status === 'pending_confirmation';
  const usesTables = Boolean(menu?.outlet.usesTables);
  const mejaNumber = Number(meja);
  const table = usesTables && Number.isInteger(mejaNumber) && mejaNumber >= 1 && mejaNumber <= Number(menu?.outlet.tableCount ?? 0) ? mejaNumber : 0;
  // Pro: makan di sini wajib lewat QR meja. Free: tanpa nomor meja.
  const dineInAllowed = !usesTables || table > 0;
  const type = dineInAllowed ? orderType : 'takeaway';

  const items = useMemo(() => {
    if (!menu) return [];
    return menuEntries(menu.products)
      .filter((e) => (cart[e.key] ?? 0) > 0)
      .map((e) => ({ ...e, quantity: cart[e.key]! }));
  }, [menu, cart]);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const addEntry = (key: string, delta: number) => setCart((c) => ({ ...c, [key]: Math.max(0, (c[key] ?? 0) + delta) }));
  const categoryIndex = new Map((menu?.categories ?? []).map((c, index) => [c.id, index]));
  // Warna kartu per kategori sama dengan Kasir (tag-1..5 menurut urutan kategori).
  const toneFor = (categoryId: string | null) => `tag-${((categoryIndex.get(categoryId ?? '') ?? 0) % 5) + 1}`;
  const visibleProducts = (menu?.products ?? []).filter((p) => !category || p.categoryId === category);

  async function submitOrder() {
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      const storageKey = `posmivo-self-order-attempt:${outletId}`;
      const attempt = sessionStorage.getItem(storageKey) || crypto.randomUUID();
      sessionStorage.setItem(storageKey, attempt);
      const res = await api(`/public/outlets/${outletId}/self-orders`, 'POST', {
        customerName: customerName.trim(),
        orderType: type,
        ...(type === 'dine_in' && table ? { tableNumber: table } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, ...(i.temperature ? { temperature: i.temperature } : {}) })),
      }, attempt);
      sessionStorage.removeItem(storageKey);
      setSubmitted({ ...res, customerName: customerName.trim(), tableNumber: type === 'dine_in' && table ? table : null });
      setStatus(null);
      setCart({});
    } catch (e) {
      // Isian tetap; error per kolom dari server tampil di kolomnya.
      setError((e as Error).message);
      setFieldErrors((e as { fieldErrors?: Record<string, string> }).fieldErrors ?? {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image src="/images/brand/kafe/logo.svg" alt="Posmivo" width={109} height={24} />
          <div>
            <strong className="block text-base">{menu?.outlet.name ?? translateKey(locale, 'ordering.selfOrder')}</strong>
            <span className="text-xs text-[var(--color-text-secondary)]">{locale === 'id' ? 'Pesan dari meja. Kasir akan cek pesananmu.' : 'Order from your table. The cashier will confirm it.'}</span>
          </div>
        </div>
      </header>

      {error && !menu && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}

      {submitted ? (
        <SurfaceCard title={`Pesanan ${submitted.orderCode}`} subtitle={waiting ? (submitted.tableNumber ? `Kasir akan datang ke Meja ${submitted.tableNumber} untuk konfirmasi pesanan.` : 'Tunjukkan kode ini ke kasir untuk konfirmasi pesanan.') : status?.status === 'rejected' ? 'Hubungi kasir bila ada pertanyaan tentang pesanan ini.' : 'Pesanan sedang diproses. Status di halaman ini diperbarui otomatis.'}>
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <StatusBadge tone={status?.status === 'rejected' ? 'critical' : status?.status === 'confirmed' ? 'success' : 'warning'}>
              {status?.statusLabel ?? submitted.statusLabel ?? 'Menunggu konfirmasi'}
            </StatusBadge>
            <span className="v8-tabular text-sm font-semibold">Total {rupiah(submitted.grandTotal)}</span>
          </div>
          {status?.status === 'rejected' && status.rejectedReason && (
            <p className="text-sm">Alasan: {status.rejectedReason}</p>
          )}
          {waiting && (
            <p className="text-xs text-[var(--color-text-secondary)]">
              Pesanan belum diproses ke dapur/bar sampai kasir mengonfirmasi. Status di halaman ini diperbarui otomatis.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => { setSubmitted(null); setStatus(null); }}>Buat pesanan lagi</Button>
          </div>
        </SurfaceCard>
      ) : menu && menu.outlet.selfOrderEnabled === false ? (
        <SurfaceCard
          title={locale === 'id' ? 'Self order sedang tidak tersedia' : 'Self-ordering is unavailable'}
          subtitle={locale === 'id' ? 'Pesan langsung ke kasir.' : 'Order at the counter.'}
        >
          <span />
        </SurfaceCard>
      ) : menu ? (
        <>
          <SurfaceCard title="Menu outlet" subtitle="Ketuk menu untuk menambah ke pesanan.">
            <div className="categoryNavigation">
              <div className="categoryTiles" role="group" aria-label="Kategori menu">
                <button type="button" className={`categoryCardBtn${!category ? ' selected' : ''}`} aria-pressed={!category} onClick={() => setCategory('')}>
                  <span className="categoryCardName">Semua menu</span>
                  <small className="categoryCardCount">{menu.products.length} menu</small>
                </button>
                {menu.categories.map((c) => (
                  <button type="button" key={c.id} className={`categoryCardBtn${category === c.id ? ' selected' : ''}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
                    <span className="categoryCardName">{c.name}</span>
                    <small className="categoryCardCount">{menu.products.filter((p) => p.categoryId === c.id).length} menu</small>
                  </button>
                ))}
              </div>
            </div>
            <div className={`productGrid ${productCardStyles.grid}`}>
              {visibleProducts.map((p, index) => {
                const inCart = items.filter((i) => i.productId === p.id).reduce((sum, i) => sum + i.quantity, 0);
                const prices = p.temperatures ? Object.values(p.temperatures) : [p.price];
                return (
                  <article key={p.id} className={`product ${productCardStyles.card}`} data-card-tone={toneFor(p.categoryId)} data-sold-out={p.soldOut ? 'true' : undefined} data-in-cart={inCart ? 'true' : undefined}>
                    <button type="button" className={productCardStyles.cardTrigger} disabled={p.soldOut} aria-label={p.soldOut ? `${p.name}, habis` : `Tambah ${p.name}${inCart ? `, ${inCart} di pesanan` : ''}`} onClick={() => (p.temperatures ? setTemperatureFor(p) : addEntry(p.id, 1))}>
                      <span className={productCardStyles.cardTopRow}>
                        <span className={productCardStyles.category}>{p.categoryName ?? 'Menu'}</span>
                        {p.soldOut && <span className={productCardStyles.soldOutPill}>Habis</span>}
                        {!p.soldOut && inCart > 0 && <span className={productCardStyles.inCartPill} aria-label={`${inCart} di pesanan`}>{inCart}×</span>}
                      </span>
                      <span className={productCardStyles.media} aria-hidden="true">
                        <ProductImage className={productCardStyles.image} name={p.name} imageUrl={resolveProductImage(p.name, p.imageUrl)} eager={index < 12} />
                      </span>
                      <strong className={productCardStyles.name}>{p.name}</strong>
                      <span className={productCardStyles.footer}>
                        <span className={productCardStyles.price}>{p.temperatures ? `Mulai ${rupiah(Math.min(...prices))}` : rupiah(p.price)}</span>
                        <span className={productCardStyles.add} aria-hidden="true"><Plus size={18} strokeWidth={2.2} /></span>
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          </SurfaceCard>

          {temperatureFor && (
            <Modal title={temperatureFor.name} subtitle="Pilih suhu" onClose={() => setTemperatureFor(null)}>
              <div className="grid gap-2">
                {(['hot', 'ice'] as const).filter((t) => temperatureFor.temperatures?.[t]).map((t) => {
                  const soldOut = temperatureFor.soldOutTemperatures.includes(t);
                  return (
                    <Button key={t} variant="secondary" fullWidth disabled={soldOut} className="justify-between" onClick={() => { addEntry(entryFor(temperatureFor, t).key, 1); setTemperatureFor(null); }}>
                      {temperatureLabel(t)}{soldOut ? ' · Habis' : ''} · {rupiah(temperatureFor.temperatures![t]!)}
                    </Button>
                  );
                })}
              </div>
            </Modal>
          )}

          <SurfaceCard material="form" title="Pesanan kamu">
            <div className="grid gap-3">
              {items.length === 0 ? (
                <p className="text-sm text-[var(--color-text-secondary)]">Belum ada menu dipilih.</p>
              ) : (
                <ul className="grid gap-2">
                  {items.map((item) => (
                    <li key={item.key} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0">
                        <strong className="block">{item.name}</strong>
                        <span className="v8-tabular text-[var(--color-text-secondary)]">{rupiah(item.price * item.quantity)}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <Button variant="secondary" aria-label={`Kurangi ${item.name}`} onClick={() => addEntry(item.key, -1)}><Minus size={16} aria-hidden="true" /></Button>
                        <span className="v8-tabular min-w-6 text-center font-semibold">{item.quantity}</span>
                        <Button variant="secondary" aria-label={`Tambah ${item.name}`} onClick={() => addEntry(item.key, 1)}><Plus size={16} aria-hidden="true" /></Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis pesanan">
                {dineInAllowed && <Button type="button" aria-pressed={type === 'dine_in'} variant={type === 'dine_in' ? 'primary' : 'secondary'} onClick={() => setOrderType('dine_in')}>{table ? `Makan di sini · Meja ${table}` : 'Makan di sini'}</Button>}
                <Button type="button" aria-pressed={type === 'takeaway'} variant={type === 'takeaway' ? 'primary' : 'secondary'} onClick={() => setOrderType('takeaway')}>{translateKey(locale, 'ordering.takeAway')}</Button>
              </div>
              {usesTables && !table && (
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {meja ? 'QR meja tidak dikenali. Minta bantuan kasir, atau pesan untuk dibawa pulang.' : 'Untuk makan di sini, scan QR yang ada di meja kamu.'}
                </p>
              )}
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!busy) void submitOrder();
                }}
              >
                <FormErrorsProvider value={{ errors: fieldErrors, clear: (name) => setFieldErrors(({ [name]: _cleared, ...rest }) => rest) }}>
                  <FormField label="Nama pemesan" hint="Kasir memanggil kamu dengan nama ini.">
                    <TextInput name="customerName" value={customerName} required minLength={2} maxLength={160} autoComplete="given-name" onChange={(e) => setCustomerName(e.target.value)} placeholder="Contoh: Dewi" />
                  </FormField>
                  <FormField label="Catatan" optional>
                    <TextInput name="note" value={note} maxLength={240} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: es sedikit, tanpa gula" />
                  </FormField>
                </FormErrorsProvider>
                {error && <p role="alert" className="mb-3 text-sm text-[var(--color-critical-foreground)]">{error}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <strong className="v8-tabular text-base">Subtotal: {rupiah(subtotal)}</strong>
                  <Button type="submit" loading={busy} disabled={items.length === 0}>
                    {busy ? 'Mengirim pesanan…' : 'Kirim untuk konfirmasi kasir'}
                  </Button>
                </div>
                {items.length === 0 && <p className="mt-2 text-xs text-[var(--color-text-secondary)]">Pilih minimal 1 menu untuk mengirim pesanan.</p>}
              </form>
            </div>
          </SurfaceCard>
        </>
      ) : (
        <p role="status">Memuat menu outlet…</p>
      )}
    </main>
  );
}
