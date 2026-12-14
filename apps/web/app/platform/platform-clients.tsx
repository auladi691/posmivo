'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AlertTriangle, Building2, Clock, Mail, Wallet } from 'lucide-react';
import { monthlyOutletPrices, salesAccessEnded, subscriptionPlanNames as packageLabels } from '@pos/contracts';
import { Button, DataTable, Dialog, FilterBar, SearchResultsBar, Select, SortControl, StatusBadge, SurfaceCard, TextInput, buttonClassName } from '@/components/design-system';
import { Field, PasswordField } from '../components';
import { api, rupiah, type Row } from '../lib';
import { ErrorLine, Form } from '../store-workspace';
import { SelectControl } from '../select-control';
import { SupportTickets } from '../support';
import { ClientDetail } from './client-detail';
import { buildUpgradeWhatsappUrl } from './upgrade-wa';

type Client = {
  organizationId: string;
  businessName: string;
  outletName: string | null;
  email: string | null;
  phone?: string | null;
  status: 'pending' | 'expired' | 'accepted' | 'lifetime';
  selfRegistered?: boolean;
  setupStep?: number;
  suspensionType?: 'standard' | 'security' | null;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  closedAt?: string | null;
  pendingUpgradeCount?: number;
  openSupportCount?: number;
  package: keyof typeof packageLabels | null;
  outletLimit: number | null;
  activeUntil: string | null;
  registeredAt: string;
  ownerActivatedAt: string | null;
  activeOutletCount: number;
  activeUserCount: number;
  lastPaidOrderAt: string | null;
};

type Issue = {
  organizationId: string;
  businessName: string;
  issueKey: string;
  category: string;
  title: string;
  source: string;
  impact: string;
  count: number;
  lastOccurredAt: string;
  status: 'open' | 'in_progress' | 'resolved';
  reopened: boolean;
  note: string | null;
};

const statusLabels = { pending: 'Menunggu pemilik', expired: 'Undangan kedaluwarsa', accepted: 'Undangan diterima', lifetime: 'Beli putus' };
const jakartaDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
const jakartaDateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const accessLabels = { free: packageLabels.free, unpaid: 'Belum ada pembayaran', due: 'Segera jatuh tempo', grace: 'Masa tenggang', restricted: 'Penjualan baru dibatasi', active: 'Langganan aktif', lifetime: 'Beli putus' };
const issueStatusLabels: Record<Issue['status'], string> = { open: 'Terbuka', in_progress: 'Ditangani', resolved: 'Selesai' };

function exportClients(clients: Client[], now: number) {
  const cell = (value: string | number | null | undefined) => {
    const text = String(value ?? '');
    return `"${(/^[\s]*[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Klien', 'Paket', 'Status langganan', 'Status setup', 'Status operasional', 'Email undangan', 'Outlet aktif', 'Pengguna aktif', 'Terdaftar', 'Aktivasi pemilik', 'Penjualan terakhir', 'Dibayar sampai'],
    ...clients.map((client) => [
      client.businessName,
      client.package ? packageLabels[client.package] : null,
      accessLabels[accessStatus(client, now)],
      setupLabel(client),
      suspensionLabel(client, now),
      client.email,
      client.activeOutletCount,
      client.activeUserCount,
      client.registeredAt,
      client.ownerActivatedAt,
      client.lastPaidOrderAt,
      client.activeUntil,
    ]),
  ];
  const url = URL.createObjectURL(new Blob(['\ufeff', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'posmivo-klien.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function accessStatus(client: Client, now: number): keyof typeof accessLabels {
  if (client.status === 'lifetime') return 'lifetime';
  if (client.package === 'free') return 'free';
  if (!client.activeUntil) return 'unpaid';
  if (salesAccessEnded(client.activeUntil, now)) return 'restricted';
  const remaining = Date.parse(client.activeUntil) - now;
  if (remaining <= 0) return 'grace';
  return remaining <= 7 * 86_400_000 ? 'due' : 'active';
}

function setupLabel(client: Client) {
  if (client.status === 'lifetime') return 'Klien lama';
  if (!client.selfRegistered) return statusLabels[client.status];
  return (client.setupStep ?? 2) >= 2 ? 'Setup selesai' : `Setup ${client.setupStep ?? 0}/2`;
}

function suspensionLabel(client: Client, now: number) {
  if (client.closedAt) return 'Ditutup pemilik';
  if (!client.suspendedAt) return 'Aktif';
  return Date.parse(client.suspendedAt) <= now
    ? `Ditangguhkan (${client.suspensionType ?? 'standard'})`
    : 'Pemberitahuan 24 jam';
}

function PaymentRecord({ client, onDone, onCancel }: { client: Client; onDone: () => Promise<void>; onCancel: () => void }) {
  const [plan, setPlan] = useState(client.package === 'free' ? 'pro' : client.package ?? 'starter');
  const legacy = !client.package || client.package === 'starter' || client.package === 'bisnis';
  const canSelectPro = client.package !== 'custom' && !(legacy && client.activeUntil && Date.parse(client.activeUntil) > Date.now());
  const [outlets, setOutlets] = useState(String(client.outletLimit ?? 1));
  const [amount, setAmount] = useState('');
  const request = useRef<{ body: string; key: string } | null>(null);
  const outletLimit = plan === 'starter' ? 1 : Number(outlets);
  return (
    <Form label="Catat pembayaran" successMessage="Pembayaran tercatat."
      submit={async () => {
        const data = { package: plan, outletLimit, ...(plan === 'custom' && { amount: Number(amount) }) };
        const body = JSON.stringify(data);
        if (request.current?.body !== body) request.current = { body, key: crypto.randomUUID() };
        await api(`/platform/clients/${client.organizationId}/payments`, 'POST', data, request.current.key);
      }} onDone={onDone}>
      <label className="field">
        <span>Paket</span>
        <SelectControl value={plan} onChange={(event) => setPlan(event.target.value as typeof plan)}>
          {(!client.package || client.package === 'starter') && <option value="starter">Starter</option>}
          {legacy && <option value="bisnis">{packageLabels.bisnis}</option>}
          {canSelectPro && <option value="pro">{packageLabels.pro}</option>}
          <option value="custom">{packageLabels.custom}</option>
        </SelectControl>
      </label>
      {plan !== 'starter' && (
        <label className="field">
          <span>Jumlah outlet dilanggan</span>
          <input type="number" inputMode="numeric" required min={1} max={plan === 'pro' ? 3 : 9999} step={1} value={outlets} onChange={(event) => setOutlets(event.target.value)} />
        </label>
      )}
      {plan === 'custom' ? (
        <label className="field">
          <span>Pembayaran sesuai kontrak untuk 1 bulan (Rp)</span>
          <input type="number" inputMode="numeric" required min={1} max={2147483647} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
      ) : <p className="v8-tabular">{rupiah(monthlyOutletPrices[plan] * outletLimit)} untuk 1 bulan</p>}
      <p className="text-[var(--vd-ink-2)]">Catat hanya setelah pembayaran diterima.</p>
      <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
    </Form>
  );
}

export function PlatformClients() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [upgrades, setUpgrades] = useState<Row[]>([]);
  const [waitlist, setWaitlist] = useState<{ limit: number; used: number; available: number; waitlist: Row[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invite, setInvite] = useState<{ url: string; email: string; expiresAt: string }>();
  const [copyStatus, setCopyStatus] = useState('');
  const [formVersion, setFormVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<string>();
  const [query, setQuery] = useState('');
  const [invitationStatus, setInvitationStatus] = useState('');
  const [accessFilter, setAccessFilter] = useState('');
  const [sortByDueDate, setSortByDueDate] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [activeClient, setActiveClient] = useState<string>();
  const [qrisImageInput, setQrisImageInput] = useState('');
  const [qrisLabelInput, setQrisLabelInput] = useState('QRIS Posmivo Pro');
  const [qrisDirty, setQrisDirty] = useState(false);
  const [qrisPicking, setQrisPicking] = useState(false);
  const [qrisNotice, setQrisNotice] = useState('');
  const [previewProof, setPreviewProof] = useState<{ imageUrl: string; title: string; subtitle?: string }>();
  const [waNotify, setWaNotify] = useState<{ businessName: string; status: 'approved' | 'rejected'; waUrl: string | null; ownerPhone: string | null; message: string }>();
  const invitationHeading = useRef<HTMLHeadingElement>(null);
  const qrisFileRef = useRef<HTMLInputElement>(null);
  const request = useRef<{ body: string; key: string } | null>(null);

  async function refresh() {
    setError('');
    try {
      const [clientRes, issueRes, upgradeRes, waitRes, billingRes] = await Promise.all([
        api('/platform/clients'),
        api('/platform/issues').catch(() => ({ issues: [] })),
        api('/platform/upgrade-invoices').catch(() => ({ invoices: [] })),
        api('/platform/waitlist').catch(() => null),
        api('/platform/billing-settings').catch(() => null),
      ]);
      setClients(clientRes.clients);
      setIssues(issueRes.issues ?? []);
      setUpgrades(upgradeRes.invoices ?? []);
      setWaitlist(waitRes);
      if (billingRes && !qrisDirty) {
        setQrisImageInput(typeof billingRes.qrisImageUrl === 'string' ? billingRes.qrisImageUrl : '');
        setQrisLabelInput(typeof billingRes.qrisLabel === 'string' && billingRes.qrisLabel ? billingRes.qrisLabel : 'QRIS Posmivo Pro');
      }
    } catch (e) {
      if ((e as { status?: number }).status === 403) {
        setClients(null);
        setIssues([]);
        setUpgrades([]);
        setWaitlist(null);
        setInvite(undefined);
        setRegistering(false);
        setSupportOpen(false);
        setActiveClient(undefined);
        setPaying(undefined);
      } else setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);
  useEffect(() => { if (invite) invitationHeading.current?.focus(); }, [invite]);

  async function updateIssueStatus(issue: Issue, status: Issue['status']) {
    setBusy(true);
    setError('');
    try {
      await api(`/platform/issues/${issue.organizationId}/${encodeURIComponent(issue.issueKey)}`, 'PATCH', { status });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function pickQrisFile(file: File) {
    setQrisPicking(true);
    setError('');
    setQrisNotice('');
    try {
      const { compressImageFile } = await import('../image-upload');
      const result = await compressImageFile(file, 'qris');
      setQrisImageInput(result.dataUrl);
      setQrisDirty(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memproses gambar QRIS.');
    } finally {
      setQrisPicking(false);
    }
  }

  async function saveBillingQris(nextImageUrl = qrisImageInput) {
    setBusy(true);
    setError('');
    setQrisNotice('');
    try {
      const saved = await api('/platform/billing-settings', 'PUT', {
        qrisImageUrl: nextImageUrl,
        qrisLabel: qrisLabelInput.trim() || 'QRIS Posmivo Pro',
      });
      setQrisImageInput(saved.qrisImageUrl ?? '');
      setQrisLabelInput(saved.qrisLabel ?? 'QRIS Posmivo Pro');
      setQrisDirty(false);
      setQrisNotice(saved.qrisImageUrl ? 'Gambar QRIS Pro disimpan dan tampil di formulir upgrade pemilik.' : 'Gambar QRIS Pro dihapus.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reviewUpgrade(invoiceId: string, action: 'approve' | 'reject') {
    setBusy(true);
    setError('');
    try {
      const reviewNote = action === 'reject' ? (window.prompt('Alasan penolakan (minimal 4 karakter):') ?? '') : '';
      if (action === 'reject' && reviewNote.trim().length < 4) return;
      const result = await api(`/platform/upgrade-invoices/${invoiceId}/review`, 'POST', action === 'approve' ? { action } : { action, reviewNote: reviewNote.trim() });
      const status = action === 'approve' ? 'approved' : 'rejected';
      const waUrl = buildUpgradeWhatsappUrl({
        phone: result.ownerPhone,
        status,
        businessName: result.businessName,
        outletLimit: result.outletLimit,
        amount: result.amount,
        activeUntil: result.payment?.activeUntil,
        reviewNote: result.reviewNote,
      });
      setWaNotify({
        businessName: result.businessName || 'Pemilik',
        status,
        waUrl,
        ownerPhone: result.ownerPhone ?? null,
        message: action === 'approve'
          ? `Pro untuk ${result.businessName || 'klien'} sudah diaktifkan.`
          : `Bukti bayar ${result.businessName || 'klien'} ditolak.`,
      });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const term = query.trim().toLocaleLowerCase('id');
  const now = Date.now();
  const visibleClients = clients?.filter((client) =>
    client.organizationId === paying || (
      (!invitationStatus || client.status === invitationStatus) &&
      (!accessFilter || accessStatus(client, now) === accessFilter) &&
      [client.businessName, client.outletName, client.phone, client.email].some((value) => value?.toLocaleLowerCase('id').includes(term))
    ),
  ) ?? [];
  if (sortByDueDate) visibleClients.sort((a, b) => (a.activeUntil ?? '9999').localeCompare(b.activeUntil ?? '9999'));

  const openIssues = issues.filter((i) => i.status !== 'resolved');
  const pendingUpgrades = upgrades.filter((u) => u.status === 'submitted');

  const summary = clients && [
    { label: 'Masalah terbuka', count: openIssues.length, icon: AlertTriangle, invitation: '', access: '', target: 'platform-issues' },
    { label: 'Upgrade perlu cek', count: pendingUpgrades.length, icon: Clock, invitation: '', access: '', target: 'platform-upgrades' },
    { label: 'Klien terdaftar', count: clients.length, icon: Building2, invitation: '', access: '', target: 'platform-clients' },
    ...(['pending', 'expired'] as const).map((status) => ({ label: statusLabels[status], count: clients.filter((client) => client.status === status).length, icon: Mail, invitation: status, access: '', target: 'platform-clients' })),
    ...(['due', 'grace', 'restricted'] as const).map((status) => ({ label: accessLabels[status], count: clients.filter((client) => accessStatus(client, now) === status).length, icon: Wallet, invitation: '', access: status, target: 'platform-clients' })),
  ];

  function showInvitation(email: string, result: Row) {
    const url = new URL('/undangan-pemilik', location.origin);
    url.hash = result.invitationToken;
    setInvite({ url: url.href, email, expiresAt: result.expiresAt });
    setCopyStatus('');
  }

  async function reissue(client: Client) {
    if (!client.email) return;
    setBusy(true);
    setError('');
    try {
      const result = await api(`/platform/clients/${client.organizationId}/invitation`, 'POST', {});
      showInvitation(client.email, result);
      await refresh();
    } catch (e) {
      if ((e as { status?: number }).status === 403) await refresh();
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`mx-auto grid w-full gap-6 p-4 sm:p-6 ${clients ? 'max-w-7xl' : 'max-w-xl'}`}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Image src="/images/brand/kafe/logo.svg" alt="Posmivo" width={146} height={32} />
        <div className="flex flex-wrap items-center gap-2">
          {clients && (
            <Button variant="secondary" disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                await api('/platform/logout', 'POST', {});
                setClients(null);
                setIssues([]);
                setUpgrades([]);
                setWaitlist(null);
                setInvite(undefined);
                setPaying(undefined);
                setActiveClient(undefined);
                setRegistering(false);
                setSupportOpen(false);
                setQuery('');
                setInvitationStatus('');
                setAccessFilter('');
                setSortByDueDate(false);
                setError('');
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}>Keluar</Button>
          )}
        </div>
      </header>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">{clients ? 'Panel Super Admin' : 'Admin Platform'}</h1>
          <p className="text-[var(--vd-ink-2)]">{clients
            ? 'Pantau antrean masalah, kapasitas pilot Free, verifikasi upgrade Pro, dan operasional klien.'
            : 'Masuk dengan kata sandi dan autentikator untuk mengelola Posmivo.'}</p>
        </div>
        {clients && <div className="flex flex-wrap gap-2">
          <Link className={buttonClassName('secondary')} href="/platform/analytics">Analitik</Link>
          <Button variant="secondary" onClick={() => setSupportOpen(true)}>Tiket bantuan</Button>
          <Button onClick={() => setRegistering(true)}>Tambah klien</Button>
        </div>}
      </div>
      <ErrorLine error={error} />
      {loading ? <p role="status">Memeriksa sesi…</p> : !clients ? (
        <SurfaceCard material="form">
          <Form label="Masuk" busyLabel="Sedang masuk…" successMessage={null}
            submit={(data) => api('/platform/login', 'POST', { ...data, code: String(data.code).trim() })} onDone={refresh}>
            <Field label="Alamat email" name="email" type="email" autoComplete="username" />
            <PasswordField />
            <Field label="Kode autentikator atau kode cadangan" name="code" autoComplete="one-time-code"
              pattern="[0-9]{6}|[a-fA-F0-9]{24}" maxLength={24} />
          </Form>
        </SurfaceCard>
      ) : (
        <>
          <section aria-labelledby="platform-actions" className="grid gap-3">
            <h2 id="platform-actions" className="v8-type-card-title">Ringkasan prioritas</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {summary?.map(({ label, count, icon: Icon, invitation, access, target }) => (
                <button key={label} type="button" className="v8-surface-solid flex min-h-11 flex-col items-start justify-start gap-3 sm:flex-row sm:items-center rounded-[var(--radius-card)] p-[var(--v8-card-pad)] text-start transition-transform active:scale-[0.98] motion-reduce:transition-none" onClick={() => {
                  setQuery('');
                  setInvitationStatus(invitation);
                  setAccessFilter(access);
                  document.getElementById(target)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
                }}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--vd-subtle)]"><Icon size={18} aria-hidden="true" /></span>
                  <span className="grid">
                    <span className="text-sm text-[var(--vd-ink-2)]">{label}</span>
                    <span className="v8-tabular text-2xl font-semibold">{count}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section aria-label="Antrean masalah dan verifikasi upgrade" className="grid items-start gap-4 lg:grid-cols-2">
            <div id="platform-issues" className="scroll-mt-4"><SurfaceCard title="Antrean masalah" subtitle="Dikelompokkan per organisasi & sumber. Otomatis dibuka kembali bila berulang.">
              {issues.length === 0 ? (
                <p className="text-sm text-[var(--vd-ink-2)]">Tidak ada sinyal masalah aktif.</p>
              ) : (
                <ul className="grid gap-3">
                  {issues.map((issue) => (
                    <li key={`${issue.organizationId}:${issue.issueKey}`} className="grid gap-2 rounded-2xl border border-[var(--color-border-subtle)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Button variant="tertiary" className="p-0 text-start font-semibold" onClick={() => setActiveClient(issue.organizationId)}>
                          {issue.businessName}
                        </Button>
                        <div className="flex flex-wrap gap-1">
                          {issue.reopened && <StatusBadge tone="critical">Berulang</StatusBadge>}
                          <StatusBadge tone={issue.status === 'resolved' ? 'success' : issue.status === 'in_progress' ? 'info' : 'warning'}>
                            {issueStatusLabels[issue.status]}
                          </StatusBadge>
                        </div>
                      </div>
                      <p className="text-sm font-medium">{issue.title}</p>
                      <p className="text-xs text-[var(--vd-ink-2)]">
                        Sumber: {issue.source} · Dampak: {issue.impact} · {jakartaDateTime.format(new Date(issue.lastOccurredAt))} WIB
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {issue.status !== 'in_progress' && <Button variant="secondary" disabled={busy} onClick={() => void updateIssueStatus(issue, 'in_progress')}>Tandai ditangani</Button>}
                        {issue.status !== 'resolved' && <Button variant="secondary" disabled={busy} onClick={() => void updateIssueStatus(issue, 'resolved')}>Tandai selesai</Button>}
                        <Button variant="tertiary" onClick={() => setActiveClient(issue.organizationId)}>Detail klien</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SurfaceCard></div>

            <div id="platform-upgrades" className="grid scroll-mt-4 gap-4">
              <SurfaceCard title="Verifikasi upgrade Pro" subtitle="Cocokkan screenshot bukti bayar QRIS lalu aktifkan Pro dan kirim pemberitahuan WhatsApp.">
                {waNotify && (
                  <div className="mb-3 grid gap-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-3 text-sm" role="status">
                    <p className="font-medium text-[var(--color-text-primary)]">{waNotify.message}</p>
                    {waNotify.waUrl ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          className="button primary inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold"
                          href={waNotify.waUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Kirim WA ke pemilik ({waNotify.ownerPhone})
                        </a>
                        <Button variant="tertiary" onClick={() => setWaNotify(undefined)}>Tutup</Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--vd-ink-2)]">
                        <span>Nomor WhatsApp pemilik belum tercatat (akun email lama).</span>
                        <Button variant="tertiary" onClick={() => setWaNotify(undefined)}>Tutup</Button>
                      </div>
                    )}
                  </div>
                )}
                {pendingUpgrades.length === 0 ? (
                  <p className="text-sm text-[var(--vd-ink-2)]">Belum ada bukti bayar upgrade menunggu verifikasi.</p>
                ) : (
                  <ul className="grid gap-3">
                    {pendingUpgrades.map((inv) => (
                      <li key={inv.id} className="grid gap-2 rounded-2xl border border-[var(--color-border-subtle)] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Button variant="tertiary" className="p-0 font-semibold" onClick={() => setActiveClient(inv.organizationId)}>
                            {inv.businessName}
                          </Button>
                          {inv.lateTransfer && <StatusBadge tone="warning">Terlambat (&gt;24 jam)</StatusBadge>}
                        </div>
                        <p className="v8-tabular text-sm">Pro {inv.outletLimit} outlet · <strong>{rupiah(inv.amount)}</strong></p>
                        <p className="text-xs text-[var(--vd-ink-2)]">
                          {[inv.ownerName, inv.ownerPhone ? `WA ${inv.ownerPhone}` : inv.ownerEmail].filter(Boolean).join(' · ') || 'Pemilik'}
                        </p>
                        {inv.transferReference && (
                          <p className="text-xs text-[var(--vd-ink-2)]">
                            Ref: <strong className="text-[var(--vd-ink)]">{inv.transferReference}</strong>
                          </p>
                        )}
                        {inv.transferNote && (
                          <p className="text-xs text-[var(--vd-ink-2)]">Catatan: {inv.transferNote}</p>
                        )}
                        {inv.proofImageUrl && (
                          <div className="flex flex-wrap items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={String(inv.proofImageUrl)}
                              alt={`Bukti bayar ${inv.businessName}`}
                              className="h-20 w-20 rounded-xl border border-[var(--color-border-subtle)] object-cover"
                            />
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setPreviewProof({
                                  imageUrl: String(inv.proofImageUrl),
                                  title: `Bukti bayar · ${inv.businessName}`,
                                  subtitle: `Pro ${inv.outletLimit} outlet · ${rupiah(inv.amount)}`,
                                })
                              }
                            >
                              Lihat bukti bayar
                            </Button>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <Button disabled={busy} onClick={() => void reviewUpgrade(inv.id, 'approve')}>Cocok & aktifkan</Button>
                          <Button variant="destructive" disabled={busy} onClick={() => void reviewUpgrade(inv.id, 'reject')}>Tolak</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </SurfaceCard>

              <SurfaceCard title="QRIS Pembayaran Pro" subtitle="Gambar QRIS yang ditampilkan saat pemilik memilih bayar Pro.">
                <div className="grid gap-3">
                  {qrisNotice && <p role="status" className="text-sm text-[var(--color-success-foreground)]">{qrisNotice}</p>}
                  {qrisImageInput ? (
                    <div className="inline-block w-fit rounded-2xl border border-[var(--color-border-subtle)] bg-white p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrisImageInput}
                        alt={qrisLabelInput || 'QRIS Posmivo Pro'}
                        className="h-auto w-44 max-w-full rounded-lg object-contain"
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--vd-ink-2)]">Belum ada gambar QRIS terpasang.</p>
                  )}
                  <label className="grid gap-1 text-sm">
                    <span>Nama / label QRIS</span>
                    <TextInput
                      value={qrisLabelInput}
                      onChange={(e) => {
                        setQrisLabelInput(e.target.value);
                        setQrisDirty(true);
                      }}
                      placeholder="QRIS Posmivo Pro"
                    />
                  </label>
                  <input
                    ref={qrisFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void pickQrisFile(file);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={busy || qrisPicking}
                      onClick={() => qrisFileRef.current?.click()}
                    >
                      {qrisPicking ? 'Memproses QRIS…' : qrisImageInput ? 'Ganti gambar QRIS' : 'Pilih gambar QRIS'}
                    </Button>
                    <Button
                      disabled={busy || qrisPicking}
                      onClick={() => void saveBillingQris(qrisImageInput)}
                    >
                      Simpan QRIS
                    </Button>
                    {qrisImageInput && (
                      <Button
                        variant="destructive"
                        disabled={busy}
                        onClick={() => void saveBillingQris('')}
                      >
                        Hapus QRIS
                      </Button>
                    )}
                  </div>
                </div>
              </SurfaceCard>

              {waitlist && (
                <SurfaceCard
                  title={`Kapasitas pilot Free (${waitlist.used}/${waitlist.limit})`}
                  subtitle={`Sisa slot: ${waitlist.available}. Klaim daftar tunggu berlaku 24 jam sesuai urutan antre.`}
                  headerAction={
                    <Button variant="secondary" disabled={busy || waitlist.available === 0} onClick={async () => {
                      setBusy(true);
                      try { await api('/platform/waitlist/promote', 'POST', {}); await refresh(); }
                      catch (e) { setError((e as Error).message); }
                      finally { setBusy(false); }
                    }}>Tawarkan slot</Button>
                  }
                >
                  {waitlist.waitlist.length === 0 ? (
                    <p className="text-sm text-[var(--vd-ink-2)]">Belum ada antrean daftar tunggu.</p>
                  ) : (
                    <ul className="grid gap-2">
                      {waitlist.waitlist.slice(0, 10).map((w) => (
                        <li key={w.email} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] px-3 py-2 text-xs">
                          <span>{w.email} · antre {jakartaDateTime.format(new Date(w.queuedAt))}</span>
                          <div className="flex items-center gap-2">
                            <StatusBadge tone={w.claimedAt ? 'success' : w.claimExpiresAt ? 'info' : 'neutral'}>
                              {w.claimedAt ? 'Diklaim' : w.claimExpiresAt ? 'Jendela 24 jam' : 'Menunggu slot'}
                            </StatusBadge>
                            {!w.claimedAt && w.claimExpiresAt && (
                              <Button variant="tertiary" disabled={busy} onClick={async () => {
                                setBusy(true);
                                try { await api('/platform/waitlist/resend', 'POST', { email: w.email }); await refresh(); }
                                catch (e) { setError((e as Error).message); }
                                finally { setBusy(false); }
                              }}>Kirim ulang</Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </SurfaceCard>
              )}
            </div>
          </section>

          <div className="grid items-start gap-4">
            <section aria-labelledby="platform-clients" className="min-w-0">
              <SurfaceCard>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="platform-clients" className="v8-type-card-title">Daftar klien</h2>
                  {visibleClients.length > 0 && <Button variant="secondary" onClick={() => exportClients(visibleClients, now)}>Ekspor daftar CSV</Button>}
                </div>
                {clients.length === 0 ? <p className="mt-2 text-[var(--vd-ink-2)]">Belum ada klien. Isi formulir Tambah klien untuk membuat organisasi pertama.</p> : (
                  <>
                    <FilterBar className="my-4" searchValue={query} onSearchChange={setQuery} searchPlaceholder="Cari organisasi, outlet, atau email" trailing={<>
                      <Select className="sm:w-auto" ariaLabel="Status undangan" value={invitationStatus} onChange={setInvitationStatus} options={[{ value: '', label: 'Semua undangan' }, ...Object.entries(statusLabels).filter(([value]) => value !== 'lifetime').map(([value, label]) => ({ value, label }))]} />
                      <Select className="sm:w-auto" ariaLabel="Status akses" value={accessFilter} onChange={setAccessFilter} options={[{ value: '', label: 'Semua langganan' }, ...Object.entries(accessLabels).map(([value, label]) => ({ value, label }))]} />
                      <SortControl ariaLabel="Urutkan klien" value={sortByDueDate ? 'due' : 'newest'} onChange={(value) => setSortByDueDate(value === 'due')} options={[{ value: 'newest', label: 'Terbaru terdaftar' }, { value: 'due', label: 'Jatuh tempo terdekat' }]} />
                    </>} />
                    <SearchResultsBar totalCount={visibleClients.length} query={query} entityLabel="klien" hasActiveFilters={Boolean(invitationStatus || accessFilter)} onReset={() => { setQuery(''); setInvitationStatus(''); setAccessFilter(''); }} />
                    <DataTable className="mt-2" rows={visibleClients} rowKey={(client) => client.organizationId} regionLabel="Daftar klien, dapat digeser mendatar" emptyState={<p className="p-4">Tidak ada klien yang cocok. Ubah pencarian atau filter.</p>} columns={[
                      { label: 'Klien', render: (client) => <><Button variant="tertiary" className="whitespace-normal px-0 text-start hover:bg-transparent hover:underline" onClick={() => setActiveClient(client.organizationId)}>{client.businessName}</Button>{(client.phone || client.email) && <p className="text-sm text-[var(--vd-ink-2)]">{[client.outletName, client.phone, client.email].filter(Boolean).join(' · ')}</p>}</> },
                      { label: 'Langganan', render: (client) => <><StatusBadge>{accessLabels[accessStatus(client, now)]}</StatusBadge>{client.package && client.activeUntil && <p className="mt-1 text-xs text-[var(--vd-ink-2)]">{packageLabels[client.package]} · {client.outletLimit} outlet · s/d {jakartaDate.format(new Date(client.activeUntil))}</p>}</> },
                      { label: 'Setup', render: (client) => <StatusBadge tone={client.status === 'accepted' && (client.setupStep ?? 2) >= 2 ? 'success' : client.status === 'expired' ? 'warning' : 'neutral'}>{setupLabel(client)}</StatusBadge> },
                      { label: 'Penangguhan', render: (client) => <StatusBadge tone={client.closedAt || (client.suspendedAt && Date.parse(client.suspendedAt) <= now) ? 'critical' : client.suspendedAt ? 'warning' : 'success'}>{suspensionLabel(client, now)}</StatusBadge> },
                      { label: 'Outlet', align: 'right', tabular: true, render: (client) => client.activeOutletCount },
                      { label: 'Akun', align: 'right', tabular: true, render: (client) => client.activeUserCount },
                      { label: 'Penjualan terakhir', tabular: true, render: (client) => client.lastPaidOrderAt ? `${jakartaDateTime.format(new Date(client.lastPaidOrderAt))} WIB` : 'Belum tercatat' },
                      { label: 'Tindakan', render: (client) => client.status === 'lifetime' ? <Button variant="secondary" onClick={() => setActiveClient(client.organizationId)}>Detail</Button> : <div className="flex flex-wrap gap-1">
                        <Button variant="secondary" disabled={busy} aria-label={`Catat pembayaran untuk ${client.businessName}`} onClick={() => setPaying(client.organizationId)}>Catat bayar</Button>
                        {client.status !== 'accepted' && <Button variant="secondary" disabled={busy} aria-label={`Terbitkan ulang undangan untuk ${client.businessName}`} onClick={() => void reissue(client)}>Ulang undangan</Button>}
                      </div> },
                    ]} />
                  </>
                )}
              </SurfaceCard>
            </section>
            <Dialog open={Boolean(paying)} onClose={() => setPaying(undefined)} title="Catat pembayaran">
              {clients.filter((client) => client.organizationId === paying).map((client) => <PaymentRecord key={client.organizationId} client={client} onCancel={() => setPaying(undefined)} onDone={async () => { await refresh(); setPaying(undefined); }} />)}
            </Dialog>
            <Dialog open={registering} onClose={() => setRegistering(false)} title="Tambah klien">
              <p className="mb-4 mt-1 text-sm text-[var(--vd-ink-2)]">Buat satu outlet dengan paket Free. Pemilik mengaktifkan akses lewat tautan undangan.</p>
              <Form key={formVersion} label="Buat organisasi dan undangan" successMessage={null}
                submit={async (data) => {
                  const body = JSON.stringify(data);
                  if (request.current?.body !== body) request.current = { body, key: crypto.randomUUID() };
                  try {
                    const result = await api('/platform/clients', 'POST', { ...data, package: 'free' }, request.current.key);
                    if (result.invitationToken) showInvitation(data.email, result);
                    request.current = null;
                  } catch (e) {
                    if ((e as { status?: number }).status === 403) await refresh();
                    throw e;
                  }
                }} onDone={async () => {
                  setRegistering(false);
                  setFormVersion((version) => version + 1);
                  await refresh();
                }}>
                <Field label="Nama organisasi" name="businessName" maxLength={120} />
                <Field label="Nama outlet awal" name="outletName" maxLength={120} />
                <Field label="Email pemilik" name="email" type="email" />
              </Form>
            </Dialog>
            <Dialog open={supportOpen} onClose={() => setSupportOpen(false)} title="Bantuan klien" size="lg">
              {supportOpen && <SupportTickets admin />}
            </Dialog>
            <Dialog open={Boolean(activeClient)} onClose={() => setActiveClient(undefined)} title={clients.find((client) => client.organizationId === activeClient)?.businessName ?? 'Detail klien'} size="lg">
              {activeClient && <ClientDetail key={activeClient} organizationId={activeClient} onChanged={refresh} />}
            </Dialog>
            <Dialog open={Boolean(previewProof)} onClose={() => setPreviewProof(undefined)} title={previewProof?.title ?? 'Bukti bayar'} description={previewProof?.subtitle} size="md">
              {previewProof && (
                <div className="grid gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewProof.imageUrl}
                    alt={previewProof.title}
                    className="max-h-[70dvh] w-full rounded-2xl object-contain"
                  />
                </div>
              )}
            </Dialog>
            {invite && (
              <SurfaceCard>
                <h2 ref={invitationHeading} tabIndex={-1} className="v8-type-card-title">Undangan pemilik</h2>
                <p className="break-words text-[var(--vd-ink-2)]">Kirim tautan ini ke {invite.email} lewat WhatsApp. Berlaku sampai {jakartaDateTime.format(new Date(invite.expiresAt))} WIB.</p>
                <label className="field mt-3">
                  <span>Tautan undangan</span>
                  <input className="w-full min-w-0" readOnly value={invite.url} onFocus={(event) => event.currentTarget.select()} />
                </label>
                <Button variant="secondary" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(invite.url);
                    setCopyStatus('Tautan disalin.');
                  } catch {
                    setCopyStatus('Pilih dan salin tautan dari kolom di atas.');
                  }
                }}>Salin tautan</Button>
                <p role="status">{copyStatus}</p>
              </SurfaceCard>
            )}
          </div>
        </>
      )}
    </main>
  );
}
