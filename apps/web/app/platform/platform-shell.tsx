'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button, SurfaceCard } from '@/components/design-system';
import { Field, PasswordField } from '../components';
import { api } from '../lib';
import { ErrorLine, Form } from '../store-workspace';
import { NavIcon } from '../navigation-icon';
import { sourceError, sourceLoading, sourceOk, type SourceState } from './platform-data';
import type { Client, Issue, Waitlist } from './platform-types';

const NAV: { href: string; label: string; icon: 'dashboard' | 'team' | 'audit' | 'subscription' | 'reports' | 'settings' }[] = [
  { href: '/platform', label: 'Beranda', icon: 'dashboard' },
  { href: '/platform/klien', label: 'Klien', icon: 'team' },
  { href: '/platform/masalah', label: 'Masalah', icon: 'audit' },
  { href: '/platform/upgrade', label: 'Upgrade', icon: 'subscription' },
  { href: '/platform/analytics', label: 'Analitik', icon: 'reports' },
  { href: '/platform/pengaturan', label: 'Pengaturan', icon: 'settings' },
];

type PlatformData = {
  clients: SourceState<Client[]>;
  issues: SourceState<Issue[]>;
  waitlist: SourceState<Waitlist>;
  refreshAll: () => Promise<void>;
  refreshSource: (key: 'clients' | 'issues' | 'waitlist') => Promise<void>;
};

const PlatformContext = createContext<PlatformData | null>(null);
export const usePlatform = () => {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform harus dipakai di dalam PlatformShell');
  return ctx;
};

async function fetchSource<T>(path: string, pick: (body: Record<string, unknown>) => T): Promise<SourceState<T>> {
  try {
    return sourceOk(pick(await api(path)));
  } catch (e) {
    return sourceError<T>(e);
  }
}

function PlatformSidebar({ onLogout, busy }: { onLogout: () => void; busy: boolean }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('posmivo:platform-sidebar-collapsed') === '1'); } catch { /* abaikan */ }
  }, []);
  const toggle = () => setCollapsed((prev) => {
    const next = !prev;
    try { localStorage.setItem('posmivo:platform-sidebar-collapsed', next ? '1' : '0'); } catch { /* abaikan */ }
    return next;
  });
  return (
    <aside className={`vdSidebar platformSidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Menu admin platform">
      <div className="flex items-center justify-between gap-2">
        <Link href="/platform" aria-label="Beranda Super Admin" className="flex min-w-0 items-center gap-2">
          <Image src="/images/brand/kafe/logo.svg" alt="Posmivo" width={collapsed ? 40 : 146} height={32} className="platformBrand" />
        </Link>
        <Button variant="tertiary" size="sm" className="platformCollapse" aria-expanded={!collapsed} onClick={toggle}>
          {collapsed ? 'Perluas menu' : 'Ciutkan menu'}
        </Button>
      </div>
      <nav className="platformNav" aria-label="Navigasi admin platform">
        {NAV.map((item) => {
          const active = item.href === '/platform' ? pathname === '/platform' : pathname?.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className="platformNavLink" data-active={active || undefined} title={collapsed ? item.label : undefined}>
              <NavIcon name={item.icon} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto">
        <Button variant="secondary" disabled={busy} onClick={onLogout} className="w-full">{collapsed ? 'Keluar' : 'Keluar'}</Button>
      </div>
    </aside>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [clients, setClients] = useState<SourceState<Client[]>>(sourceLoading());
  const [issues, setIssues] = useState<SourceState<Issue[]>>(sourceLoading());
  const [waitlist, setWaitlist] = useState<SourceState<Waitlist>>(sourceLoading());

  const loadClients = useCallback(async () => {
    setClients((prev) => (prev.status === 'ok' ? prev : sourceLoading()));
    try {
      const body = await api('/platform/clients');
      setClients(sourceOk(body.clients as Client[]));
      setAuthed(true);
      return true;
    } catch (e) {
      if ((e as { status?: number }).status === 403) {
        setAuthed(false);
      } else {
        setClients(sourceError(e));
        setError((e as Error).message);
      }
      return false;
    }
  }, []);

  const loadIssues = useCallback(async () => {
    setIssues((prev) => (prev.status === 'ok' ? prev : sourceLoading()));
    setIssues(await fetchSource('/platform/issues', (b) => (b.issues ?? []) as Issue[]));
  }, []);

  const loadWaitlist = useCallback(async () => {
    setWaitlist((prev) => (prev.status === 'ok' ? prev : sourceLoading()));
    setWaitlist(await fetchSource('/platform/waitlist', (b) => b as unknown as Waitlist));
  }, []);

  const refreshAll = useCallback(async () => {
    setError('');
    const ok = await loadClients();
    if (ok) await Promise.all([loadIssues(), loadWaitlist()]);
  }, [loadClients, loadIssues, loadWaitlist]);

  const refreshSource = useCallback(async (key: 'clients' | 'issues' | 'waitlist') => {
    if (key === 'clients') await loadClients();
    else if (key === 'issues') await loadIssues();
    else await loadWaitlist();
  }, [loadClients, loadIssues, loadWaitlist]);

  useEffect(() => { void refreshAll(); }, [refreshAll]);

  const value = useMemo<PlatformData>(() => ({ clients, issues, waitlist, refreshAll, refreshSource }), [clients, issues, waitlist, refreshAll, refreshSource]);

  const logout = async () => {
    setBusy(true);
    setError('');
    try {
      await api('/platform/logout', 'POST', {});
      setAuthed(false);
      setClients(sourceLoading());
      setIssues(sourceLoading());
      setWaitlist(sourceLoading());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (authed === null) {
    return <main className="platformStandalone"><p role="status">Memeriksa sesi…</p></main>;
  }

  if (!authed) {
    return (
      <main className="platformStandalone platformLogin">
        <header className="flex items-center justify-between gap-4">
          <Image src="/images/brand/kafe/logo.svg" alt="Posmivo" width={146} height={32} priority />
        </header>
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">Admin Platform</h1>
          <p className="text-[var(--vd-ink-2)]">Masuk dengan kata sandi dan autentikator untuk mengelola Posmivo.</p>
        </div>
        <ErrorLine error={error} />
        <SurfaceCard material="form">
          <Form label="Masuk" busyLabel="Sedang masuk…" successMessage={null}
            submit={(data) => api('/platform/login', 'POST', { ...data, code: String(data.code).trim() })}
            onDone={refreshAll}>
            <Field label="Alamat email" name="email" type="email" autoComplete="username" />
            <PasswordField />
            <Field label="Kode autentikator atau kode cadangan" name="code" autoComplete="one-time-code"
              pattern="[0-9]{6}|[a-fA-F0-9]{24}" maxLength={24} />
          </Form>
        </SurfaceCard>
      </main>
    );
  }

  return (
    <div className="platformShell">
      <PlatformSidebar busy={busy} onLogout={() => void logout()} />
      <main className="platformMain">
        <ErrorLine error={error} />
        <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
      </main>
    </div>
  );
}
