'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Lock } from 'lucide-react';
import { salesAccessEnded, subscriptionPlanNames, type Role } from '@pos/contracts';
import { Button, StatusBadge } from '@/components/design-system';
import { buttonClassName } from '@/components/design-system/button';
import { StateIllustration, type IllustrationState } from './ui-illustration';
import { Modal } from './components';
import { MobileServiceIcon, hasMobileServiceIcon } from './mobile-home-icons';
import { NavIcon } from './navigation-icon';
import type { Row } from './lib';
import styles from './all-features.module.css';

export type FeatureItem = {
  id: string;
  label: string;
  description: string;
  /** Terkunci oleh paket (bukan oleh izin peran). Item tanpa izin tidak ditampilkan sama sekali. */
  locked?: boolean;
};
export type FeatureGroup = { label: string; items: FeatureItem[] };

/** Profil toko memakai ikon toko 2.5D yang sudah disetujui. */
export const serviceIconId = (id: string) => (id === 'profile' ? 'outlet' : id);

export function FeatureIcon({ id, size = 44 }: { id: string; size?: number }) {
  if (hasMobileServiceIcon(serviceIconId(id))) return <MobileServiceIcon id={serviceIconId(id)} size={size} />;
  return (
    <span className={styles.fallbackIcon} style={{ width: size, height: size }}>
      <NavIcon name={id === 'support' ? 'support' : 'more'} />
    </span>
  );
}

/** Halaman penuh "Semua fitur": bukan sheet, agar sesuai aturan mobile tanpa popup operasional. */
export function AllFeatures({ groups, onOpen }: { groups: FeatureGroup[]; onOpen: (item: FeatureItem) => void }) {
  return (
    <div className={styles.page}>
      {groups.map((group) => (
        <section key={group.label} className={styles.group} aria-labelledby={`fitur-${group.label}`}>
          <h2 id={`fitur-${group.label}`} className={styles.groupTitle}>{group.label}</h2>
          <ul className={styles.grid}>
            {group.items.map((item) => (
              <li key={item.id}>
                <button type="button" className={styles.tile} data-feature={item.id} data-locked={item.locked ? 'true' : undefined} onClick={() => onOpen(item)}
                  aria-label={item.locked ? `${item.label}, fitur Pro` : item.label}>
                  <span className={styles.tileIcon}>
                    <FeatureIcon id={item.id} />
                    {item.locked && <span className={styles.lock} aria-hidden="true"><Lock size={12} strokeWidth={2.4} /></span>}
                  </span>
                  <span className={styles.tileText}>
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                  {item.locked && <span className={styles.proPill} aria-hidden="true">Pro</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Popup upgrade: satu-satunya popup yang diizinkan di mobile selain coach mark dan dialog OS. */
export function UpgradePrompt({ feature, isOwner, onUpgrade, onClose }: { feature: FeatureItem; isOwner: boolean; onUpgrade: () => void; onClose: () => void }) {
  return (
    <Modal title={`${feature.label} tersedia di Pro`} subtitle={feature.description} onClose={onClose}>
      <div className="grid gap-4">
        <ul className={styles.benefits}>
          <li>Resep, potong stok bahan otomatis, HPP, dan laba</li>
          <li>Tagihan meja terbuka dan pesanan mandiri per meja</li>
          <li>Peran Manajer, Pelayan, dan Staf Bar/Dapur</li>
        </ul>
        {isOwner ? (
          <p className="text-sm text-[var(--color-text-secondary)]">Paket Free tetap aktif sampai pembayaran diverifikasi admin Posmivo.</p>
        ) : (
          <p className="text-sm text-[var(--color-text-secondary)]">Minta pemilik kedai untuk upgrade ke Pro.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Nanti saja</Button>
          {isOwner && <Button onClick={onUpgrade}>Lihat paket Pro</Button>}
        </div>
      </div>
    </Modal>
  );
}

type Slide = { title: string; body: string; art: IllustrationState };
const roleSlide: Record<Role, Slide> = {
  owner: { title: 'Ringkasan kedai', art: 'information', body: 'Lihat penjualan outlet di Beranda. Pilih periode untuk membandingkan hasilnya.' },
  manager: { title: 'Operasional outlet', art: 'information', body: 'Periksa penjualan dan pesanan outlet untuk melihat apa yang perlu ditangani tim hari ini.' },
  cashier: { title: 'Dari pesanan sampai struk', art: 'print-receipt', body: 'Catat pesanan di Kasir. Periksa total sebelum menerima pembayaran, lalu cetak struk pelanggan.' },
  waiter: { title: 'Catat pesanan meja', art: 'no-orders', body: 'Pastikan nomor meja dan pilihan menu sesuai pesanan pelanggan sebelum mengirimnya ke bar atau dapur.' },
  staff: { title: 'Siapkan pesanan', art: 'no-orders', body: 'Buka Pesanan untuk memeriksa menu, jumlah, dan catatan pelanggan sebelum menyiapkannya.' },
};

function introSlides(role: Role): Slide[] {
  return [
    { title: 'Selamat datang di Posmivo', art: 'onboarding', body: 'Periksa nama outlet sebelum mulai bertugas. Menu yang tampil mengikuti aksesmu di kedai.' },
    roleSlide[role] ?? { title: 'Menu untuk tugasmu', art: 'information', body: 'Gunakan menu yang tersedia untuk peranmu di outlet ini.' },
    role === 'staff' || role === 'waiter'
      ? { title: 'Saat koneksi terputus', art: 'connection-lost', body: 'Sambungkan kembali perangkat dan periksa daftar pesanan terbaru sebelum melanjutkan.' }
      : { title: 'Saat koneksi terputus', art: 'offline-saved', body: 'Periksa antrean di status koneksi. Tunggu sampai sinkronisasi selesai sebelum berganti perangkat.' },
  ];
}

const anchors = {
  sales: { target: '[data-tour="sales"]', title: 'Ringkasan penjualan', body: 'Cek total penjualan dan jumlah transaksi untuk periode yang dipilih.' },
  features: { target: '[data-action="all_menus"], [data-nav-id="features"]', title: 'Semua fitur', body: 'Buka daftar fitur yang tersedia untuk peranmu.' },
  cashier: { target: '[data-nav-id="cashier"]', title: 'Mulai berjualan', body: 'Buka Kasir untuk mencatat pesanan dan menerima pembayaran.' },
  orders: { target: '[data-nav-id="orders"]', title: 'Daftar pesanan', body: 'Periksa pesanan masuk dan statusnya di sini.' },
  waiter: { target: '[data-nav-id="cashier"]', title: 'Pesanan baru', body: 'Catat pesanan pelanggan untuk meja yang kamu layani.' },
  shifts: { target: '[data-nav-id="shifts"]', title: 'Shift kasir', body: 'Periksa shift sebelum mulai melayani pelanggan.' },
};
const tours = {
  owner: [anchors.sales, anchors.features, anchors.cashier],
  manager: [anchors.sales, anchors.features, anchors.orders],
  cashier: [anchors.cashier, anchors.orders, anchors.shifts],
  waiter: [anchors.orders, anchors.waiter],
  staff: [anchors.orders],
} satisfies Record<Role, (typeof anchors)[keyof typeof anchors][]>;
export const coachKey = (userId: string) => `posmivo:coach:home:v1:${userId}`;

function visibleTarget(selector: string) {
  const matches = [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => {
    if (el.closest('[hidden], [aria-hidden="true"], [inert]') || el.matches(':disabled')) return false;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    for (let node: HTMLElement | null = el; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      if (css.display === 'none' || css.visibility === 'hidden' || css.opacity === '0') return false;
    }
    return true;
  });
  return matches.find((el) => {
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  }) ?? matches[0];
}

const introKey = 'posmivo:intro:v1';

export function FirstLaunch({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setReady(!!localStorage.getItem(introKey) || Object.keys(localStorage).some(k => k.startsWith('posmivo:coach:home:'))); } catch { setReady(true); }
  }, []);
  return ready ? children : <HomeCoachMarks userId="" role="cashier" onIntroDone={() => setReady(true)} />;
}

export function HomeCoachMarks({ userId, role, onIntroDone }: { userId: string; role: Role; onIntroDone?: () => void }) {
  const intro = introSlides(role);
  const introOnly = !!onIntroDone;
  const [step, setStep] = useState(-1);
  const [tour, setTour] = useState<(typeof anchors)[keyof typeof anchors][]>([]);
  const [target, setTarget] = useState<DOMRect>();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const guiding = tour.length > 0;
  const selector = tour[step]?.target;
  const open = step >= 0;

  useEffect(() => {
    try { if (!introOnly && localStorage.getItem(coachKey(userId))) return; } catch { return; }
    const start = () => {
      if (document.querySelector('[aria-label="Memuat Posmivo"], #posmivo-app[inert], [role="dialog"][aria-modal="true"], dialog[open]')) return;
      if (!introOnly) {
        const available = tours[role].filter(({ target }) => visibleTarget(target));
        if (!available.length) return;
        setTour(available);
      }
      observer.disconnect();
      setStep(0);
    };
    const observer = new MutationObserver(start);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'aria-modal', 'aria-label', 'inert'] });
    start();
    return () => observer.disconnect();
  }, [userId, role, introOnly]);

  const done = useCallback(() => {
    try { localStorage.setItem(introOnly ? introKey : coachKey(userId), new Date().toISOString()); } catch {}
    dialog.current?.close();
    setStep(-1);
    setTour([]);
    setTarget(undefined);
    onIntroDone?.();
  }, [userId, introOnly, onIntroDone]);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!open || !node) return;
    const opener = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    next.current?.focus({ preventScroll: true });
    if (!selector) return;
    let frame = 0;
    let previous: HTMLElement | undefined;
    const resize = new ResizeObserver(() => schedule());
    const skipUnavailable = () => {
      setTarget(undefined);
      if (step === tour.length - 1) return done();
      setTour(tour.filter((_, i) => i !== step));
    };
    const measure = () => {
      const el = visibleTarget(selector);
      if (!el) return skipUnavailable();
      if (el !== previous) {
        if (previous) resize.unobserve(previous);
        resize.observe(el);
        previous = el;
        const rect = el.getBoundingClientRect();
        if (rect.top < 72 || rect.bottom > window.innerHeight - 92) {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      }
      const rect = el.getBoundingClientRect();
      const box = panel.current;
      if (!box) return;
      const below = window.innerHeight - rect.bottom;
      const room = Math.max(below, rect.top) - 28;
      if (room < 96 || rect.top >= window.innerHeight || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.right <= 0) return skipUnavailable();
      box.style.maxHeight = room + 'px';
      box.style.top = (below >= rect.top ? rect.bottom + 16 : rect.top - box.offsetHeight - 16) + 'px';
      box.style.left = Math.max(12, Math.min(window.innerWidth - box.offsetWidth - 12,
        rect.left + rect.width / 2 - box.offsetWidth / 2)) + 'px';
      setTarget((old) => old && old.x === rect.x && old.y === rect.y && old.width === rect.width && old.height === rect.height ? old : rect);
    };
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    measure();
    // Target bisa diganti node baru tanpa resize; pantau DOM agar sorotan selalu di elemen nyata.
    const mutations = new MutationObserver((records) => {
      if (records.some(({ target }) => !dialog.current?.contains(target))) schedule();
    });
    mutations.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style', 'inert', 'disabled', 'aria-hidden', 'data-tour', 'data-action', 'data-nav-id'] });
    resize.observe(document.documentElement);
    if (panel.current) resize.observe(panel.current);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      resize.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [done, open, selector, step, tour]);

  if (!open) return null;
  const steps = guiding ? tour : intro;
  const current = steps[step]!;
  const last = step === steps.length - 1;
  const advance = () => {
    if (!last) return setStep(step + 1);
    done();
  };
  return (
    <dialog ref={dialog} className={styles.tour} data-guiding={guiding}
      aria-labelledby="coach-title" aria-describedby="coach-body" onCancel={done}>
      {guiding && target && (
        <div className={styles.spotlight} aria-hidden="true" style={{
          left: target.left - 4, top: target.top - 4, width: target.width + 8, height: target.height + 8,
        }} />
      )}
      <div className={styles.coach} ref={panel}>
        <div className={styles.coachHeader}>
          <span>Panduan {step + 1} dari {steps.length}</span>
          <Button variant="tertiary" size="sm" onClick={done}>Lewati</Button>
        </div>
        <div key={guiding ? 'tour-' + step : step} className={styles.slide} aria-live="polite">
          {!guiding && <StateIllustration state={intro[step]!.art} size={192} />}
          <h2 id="coach-title">{current.title}</h2>
          <p id="coach-body">{current.body}</p>
        </div>
        <div className={styles.progress} aria-hidden="true">
          {steps.map(({ title }, i) => <span key={title} data-current={step === i} />)}
        </div>
        <div className={styles.coachActions}>
          {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Kembali</Button>}
          <button ref={next} type="button" className={buttonClassName('primary')} onClick={advance}>
            {last ? (guiding ? 'Selesai' : 'Mulai') : 'Lanjut'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

const jakartaDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });

function packageStatus(pkg: string, activeUntil?: string) {
  if (pkg === 'free') return { detail: 'Gratis selamanya, 1 outlet' };
  if (pkg === 'lifetime') return { detail: 'Tanpa langganan bulanan' };
  if (pkg === 'pending') return { detail: 'Menunggu pembayaran' };
  const until = activeUntil && Date.parse(activeUntil);
  if (typeof until !== 'number' || !Number.isFinite(until) || !Object.hasOwn(subscriptionPlanNames, pkg)) {
    return { detail: 'Status paket belum tersedia' };
  }
  const now = Date.now();
  const date = jakartaDate.format(until);
  if (until > now) return { detail: `Aktif sampai ${date}`, badge: 'Aktif', tone: 'success' } as const;
  const ended = salesAccessEnded(activeUntil, now);
  return { detail: `Periode berakhir ${date}`, badge: ended ? 'Penjualan baru dibatasi' : 'Masa tenggang', tone: ended ? 'critical' : 'warning' } as const;
}

type ProfileLink = { id: string; label: string; hint?: string; onSelect: () => void };
export function StoreProfile({ me, outletName, roleLabel, groups, onUpgrade, onSignOut }: {
  me: Row; outletName: string; roleLabel: string; groups: { label: string; items: ProfileLink[] }[]; onUpgrade?: () => void; onSignOut: () => void;
}) {
  const sub = (me.user.subscription ?? {}) as Row;
  const pkg = String(sub.package ?? '');
  const premium = ['pro', 'bisnis', 'custom'].includes(pkg);
  const planName = Object.hasOwn(subscriptionPlanNames, pkg) ? subscriptionPlanNames[pkg as keyof typeof subscriptionPlanNames]
    : pkg === 'lifetime' ? 'Beli putus' : undefined;
  const status = packageStatus(pkg, sub.activeUntil);
  const benefits = premium ? ['Resep & HPP', 'Tagihan meja', 'Tiket Bar/Dapur']
    : pkg === 'free' || pkg === 'starter' ? ['Kasir', 'QRIS statis', 'Struk pelanggan'] : [];
  const logo = me.organization.settings?.logoUrl as string | undefined;
  const initials = String(me.organization.name ?? 'P').split(/\s+/).map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className={styles.profile}>
      <div className={styles.identity}>
        <header className={styles.profileHeader}>
          <span className={styles.avatar}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo ? <img src={logo} alt="" /> : <span aria-hidden="true">{initials}</span>}
          </span>
          <div className={styles.profileName}>
            <strong>{me.organization.name}</strong>
            <small>{outletName} · {me.user.displayName}</small>
          </div>
          <dl className={styles.summary}>
            <div><dt>Outlet</dt><dd className="v8-tabular">{me.outlets.length}{sub.outletLimit ? ` / ${sub.outletLimit}` : ''}</dd></div>
            <div><dt>Peran kamu</dt><dd>{roleLabel}</dd></div>
          </dl>
        </header>
        <section className={styles.tierCard} data-tier={planName || pkg === 'pending' ? pkg : 'unknown'} aria-label="Paket langganan">
          <div>
            <h2 className={styles.tierLabel}>{planName ? `Paket ${planName}` : 'Paket toko'}</h2>
            <p>{status.detail}</p>
          </div>
          {pkg === 'free' && me.user.role === 'owner' && onUpgrade && <Button size="sm" onClick={onUpgrade}>Upgrade ke Pro</Button>}
          {status.badge && <StatusBadge tone={status.tone}>{status.badge}</StatusBadge>}
          {benefits.length > 0 && <ul className={styles.benefitStrip} aria-label="Manfaat paket">
            {benefits.map((b) => <li key={b}><Check size={15} aria-hidden="true" />{b}</li>)}
          </ul>}
        </section>
      </div>
      <div className={styles.profileGroups}>
        {groups.filter((g) => g.items.length).map((group) => (
          <section key={group.label} className={styles.settingsGroup}>
            <h2>{group.label}</h2>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={item.onSelect}>
                    <FeatureIcon id={item.id} size={32} />
                    <span>{item.label}{item.hint && <small>{item.hint}</small>}</span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <Button variant="secondary" fullWidth onClick={onSignOut}>Keluar</Button>
      </div>
    </div>
  );
}
