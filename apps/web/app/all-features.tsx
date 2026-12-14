'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import { salesAccessEnded, subscriptionPlanNames, type Role } from '@pos/contracts';
import { Button, StatusBadge } from '@/components/design-system';
import { buttonClassName } from '@/components/design-system/button';
import { translateKey, useOptionalI18n } from '@/lib/design-system/i18n';
import { StateIllustration } from './ui-illustration';
import { AuthFrame } from './auth-frame';
import { Modal } from './components';
import { MobileServiceIcon, hasMobileServiceIcon } from './mobile-home-icons';
import { NavIcon } from './navigation-icon';
import type { Row } from './lib';
import styles from './all-features.module.css';

export type FeatureItem = {
  id: string;
  label: string;
  description?: string;
  /** Terkunci oleh paket (bukan oleh izin peran). Item tanpa izin tidak ditampilkan sama sekali. */
  locked?: boolean;
};
export type FeatureGroup = { label: string; items: FeatureItem[] };

export const serviceIconId = (id: string) => id === 'settings:identitas' ? 'settings' : id;

export function FeatureIcon({ id, size = 44 }: { id: string; size?: number }) {
  if (hasMobileServiceIcon(serviceIconId(id))) return <MobileServiceIcon id={serviceIconId(id)} size={size} />;
  return (
    <span className={styles.fallbackIcon} style={{ width: size, height: size }}>
      <NavIcon name={id === 'support' ? 'support' : 'more'} />
    </span>
  );
}

export function AllFeatures({ groups, onOpen, children }: { groups: FeatureGroup[]; onOpen: (item: FeatureItem) => void; children?: ReactNode }) {
  return (
    <div className={styles.page}>
      {children && <div>{children}</div>}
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
                    {item.description && <small>{item.description}</small>}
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
  const locale = useOptionalI18n()?.locale ?? 'id';
  return (
    <Modal title={`${feature.label} tersedia di Pro`} subtitle={feature.description} onClose={onClose}>
      <div className="grid gap-4">
        <ul className={styles.benefits}>
          <li>Resep, potong stok bahan otomatis, HPP, dan laba</li>
          <li>{translateKey(locale, 'ordering.selfOrderBenefit')}</li>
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

const intro = [
  { key: 'welcome', art: 'onboarding' },
  { key: 'receipt', art: 'print-receipt' },
  { key: 'offline', art: 'offline-saved' },
] as const;

const anchors = {
  sales: '[data-tour="sales"]',
  features: '[data-action="all_menus"], [data-nav-id="features"]',
  cashier: '[data-nav-id="cashier"]',
  orders: '[data-nav-id="orders"]',
  waiter: '[data-nav-id="cashier"]',
  shifts: '[data-nav-id="shifts"]',
};
const tours = {
  owner: ['sales', 'features', 'cashier'],
  manager: ['sales', 'features', 'orders'],
  cashier: ['cashier', 'orders', 'shifts'],
  waiter: ['orders', 'waiter'],
  staff: ['orders'],
} satisfies Record<Role, (keyof typeof anchors)[]>;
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
  const locale = useOptionalI18n()?.locale ?? 'id';
  const [ready, setReady] = useState<boolean | null>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    try { setReady(!!localStorage.getItem(introKey) || Object.keys(localStorage).some(k => k.startsWith('posmivo:coach:home:'))); } catch { setReady(true); }
  }, []);
  if (ready === null) return null;
  if (ready) return children;
  const current = intro[step]!;
  const last = step === intro.length - 1;
  function done() {
    try { localStorage.setItem(introKey, new Date().toISOString()); } catch {}
    setReady(true);
  }
  return (
    <AuthFrame title={translateKey(locale, `onboarding.${current.key}.title`)} description={translateKey(locale, `onboarding.${current.key}.body`)}>
      <div className={styles.intro}>
        <p role="status">{translateKey(locale, 'onboarding.progress', { step: step + 1, total: intro.length })}</p>
        <StateIllustration state={current.art} size={144} />
        <div className={styles.coachActions}>
          {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>{translateKey(locale, 'common.back')}</Button>}
          <Button onClick={last ? done : () => setStep(step + 1)}>{translateKey(locale, last ? 'onboarding.signIn' : 'common.next')}</Button>
        </div>
        {!last && <Button variant="tertiary" onClick={done}>{translateKey(locale, 'onboarding.skip')}</Button>}
      </div>
    </AuthFrame>
  );
}

export function HomeCoachMarks({ userId, role }: { userId: string; role: Role }) {
  const locale = useOptionalI18n()?.locale ?? 'id';
  const [step, setStep] = useState(-1);
  const [tour, setTour] = useState<(keyof typeof anchors)[]>([]);
  const [target, setTarget] = useState<DOMRect>();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const selector = anchors[tour[step]!];
  const open = step >= 0;

  useEffect(() => {
    try { if (localStorage.getItem(coachKey(userId))) return; } catch { return; }
    const start = () => {
      if (document.querySelector('[aria-label="Memuat Posmivo"], #posmivo-app[inert], [role="dialog"][aria-modal="true"], dialog[open]')) return;
      const available = tours[role].filter((key) => visibleTarget(anchors[key]));
      if (!available.length) return;
      setTour(available);
      observer.disconnect();
      setStep(0);
    };
    const observer = new MutationObserver(start);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'aria-modal', 'aria-label', 'inert'] });
    start();
    return () => observer.disconnect();
  }, [userId, role]);

  const done = useCallback(() => {
    try { localStorage.setItem(coachKey(userId), new Date().toISOString()); } catch {}
    dialog.current?.close();
    setStep(-1);
    setTour([]);
    setTarget(undefined);
  }, [userId]);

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
  const current = tour[step]!;
  const last = step === tour.length - 1;
  const advance = () => {
    if (!last) return setStep(step + 1);
    done();
  };
  return (
    <dialog ref={dialog} className={styles.tour} data-guiding="true"
      aria-labelledby="coach-title" aria-describedby="coach-body" onCancel={done}>
      {target && (
        <div className={styles.spotlight} aria-hidden="true" style={{
          left: target.left - 4, top: target.top - 4, width: target.width + 8, height: target.height + 8,
        }} />
      )}
      <div className={styles.coach} ref={panel}>
        <div className={styles.coachHeader}>
          <span>{translateKey(locale, 'onboarding.progress', { step: step + 1, total: tour.length })}</span>
          <Button variant="tertiary" size="sm" onClick={done}>{translateKey(locale, 'onboarding.skip')}</Button>
        </div>
        <div key={step} className={styles.slide} aria-live="polite">
          <h2 id="coach-title">{translateKey(locale, `onboarding.${current}.title`)}</h2>
          <p id="coach-body">{translateKey(locale, `onboarding.${current}.body`)}</p>
        </div>
        <div className={styles.progress} aria-hidden="true">
          {tour.map((key, i) => <span key={key} data-current={step === i} />)}
        </div>
        <div className={styles.coachActions}>
          {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>{translateKey(locale, 'common.back')}</Button>}
          <button ref={next} type="button" className={buttonClassName('primary')} onClick={advance}>
            {translateKey(locale, last ? 'onboarding.done' : 'common.next')}
          </button>
        </div>
      </div>
    </dialog>
  );
}

const jakartaDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });

const jakartaBillingDate = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
});

function packageStatus(pkg: string, activeUntil?: string, billing = false) {
  if (pkg === 'free') return { detail: 'Gratis selamanya, 1 outlet' };
  if (pkg === 'lifetime') return { detail: 'Tanpa langganan bulanan' };
  if (pkg === 'pending') return { detail: 'Menunggu pembayaran' };
  const until = activeUntil && Date.parse(activeUntil);
  if (typeof until !== 'number' || !Number.isFinite(until) || !Object.hasOwn(subscriptionPlanNames, pkg)) {
    return { detail: 'Status paket belum tersedia' };
  }
  const now = Date.now();
  const date = billing ? `${jakartaBillingDate.format(until)} WIB` : jakartaDate.format(until);
  if (until > now) return { detail: `Aktif sampai ${date}` };
  const ended = salesAccessEnded(activeUntil, now);
  return { detail: `Periode berakhir ${date}`, badge: ended ? 'Penjualan baru dibatasi' : 'Masa tenggang', tone: ended ? 'critical' : 'warning' } as const;
}

export function PackageSummary({ subscription, billing = false, children }: { subscription?: Row; billing?: boolean; children?: ReactNode }) {
  const sub = subscription ?? {};
  const pkg = String(sub.package ?? '');
  const premium = ['pro', 'bisnis', 'custom'].includes(pkg);
  const planName = Object.hasOwn(subscriptionPlanNames, pkg) ? subscriptionPlanNames[pkg as keyof typeof subscriptionPlanNames]
    : pkg === 'lifetime' ? 'Beli putus' : undefined;
  const tier = pkg === 'free' || pkg === 'pro' || pkg === 'custom' ? pkg : undefined;
  const status = packageStatus(pkg, sub.activeUntil, billing);
  const benefits = premium ? ['Resep & HPP', 'Tagihan meja', 'Tiket Bar/Dapur']
    : pkg === 'free' || pkg === 'starter' ? ['Kasir', 'QRIS statis', 'Struk pelanggan'] : [];
  return (
    <div className={styles.page}>
      <section className={styles.tierCard} data-tier={tier} aria-label="Paket langganan">
        <div className={styles.tierHeader}>
          <div className={styles.tierCopy}>
            <h2>{planName ? `Paket ${planName}` : 'Paket toko'}</h2>
            <p>{status.detail}</p>
            {billing && premium && sub.outletLimit != null && <p>Kuota {sub.outletLimit} outlet</p>}
            {status.badge && <StatusBadge tone={status.tone}>{status.badge}</StatusBadge>}
          </div>
        </div>
        {benefits.length > 0 && (
          <ul className={styles.benefitStrip} aria-label="Manfaat paket">
            {benefits.map((b) => <li key={b}><Check size={15} aria-hidden="true" />{b}</li>)}
          </ul>
        )}
      </section>
      {children}
    </div>
  );
}
