'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Building2, Mail, Wallet } from 'lucide-react';
import { salesAccessEnded } from '@pos/contracts';
import { Button, DataTable, Dialog, FilterBar, SearchResultsBar, Select, SortControl, StatusBadge, SurfaceCard, ThemeSwitcher } from '@/components/design-system';
import { Field, PasswordField } from '../components';
import { api, rupiah, type Row } from '../lib';
import { ErrorLine, Form } from '../page';
import { SelectControl } from '../select-control';
import { SupportTickets } from '../support';
import { ClientDetail } from './client-detail';

type Client = {
  organizationId: string;
  businessName: string;
  outletName: string | null;
  email: string | null;
  status: 'pending' | 'expired' | 'accepted' | 'lifetime';
  package: 'starter' | 'bisnis' | 'custom' | null;
  outletLimit: number | null;
  activeUntil: string | null;
  registeredAt: string;
  ownerActivatedAt: string | null;
  activeOutletCount: number;
  activeUserCount: number;
  lastPaidOrderAt: string | null;
};

const statusLabels = { pending: 'Menunggu pemilik', expired: 'Undangan kedaluwarsa', accepted: 'Undangan diterima', lifetime: 'Beli putus' };
const packageLabels = { starter: 'Starter', bisnis: 'Bisnis', custom: 'Custom (Pro)' };
const jakartaDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
const jakartaDateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const accessLabels = { unpaid: 'Belum ada pembayaran', due: 'Segera jatuh tempo', grace: 'Masa tenggang', restricted: 'Penjualan baru dibatasi', active: 'Langganan aktif', lifetime: 'Beli putus' };

function exportClients(clients: Client[], now: number) {
  const cell = (value: string | number | null) => {
    const text = String(value ?? '');
    return `"${(/^[\s]*[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Klien', 'Paket', 'Status akses', 'Email undangan', 'Outlet aktif', 'Pengguna aktif', 'Terdaftar', 'Aktivasi pemilik', 'Penjualan terakhir', 'Dibayar sampai'],
    ...clients.map((client) => [client.businessName, client.package ? packageLabels[client.package] : null,
      accessLabels[accessStatus(client, now)], client.email, client.activeOutletCount, client.activeUserCount,
      client.registeredAt, client.ownerActivatedAt, client.lastPaidOrderAt, client.activeUntil]),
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
  if (!client.activeUntil) return 'unpaid';
  if (salesAccessEnded(client.activeUntil, now)) return 'restricted';
  const remaining = Date.parse(client.activeUntil) - now;
  if (remaining <= 0) return 'grace';
  return remaining <= 7 * 86_400_000 ? 'due' : 'active';
}

function PaymentRecord({ client, onDone, onCancel }: { client: Client; onDone: () => Promise<void>; onCancel: () => void }) {
  const [plan, setPlan] = useState(client.package ?? 'starter');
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
        Paket
        <SelectControl value={plan} onChange={(event) => setPlan(event.target.value as typeof plan)}>
          {(!client.package || client.package === 'starter') && <option value="starter">Starter</option>}
          {client.package !== 'custom' && <option value="bisnis">Bisnis</option>}
          <option value="custom">Custom (Pro)</option>
        </SelectControl>
      </label>
      {plan !== 'starter' && (
        <label className="field">
          Jumlah outlet dilanggan
          <input type="number" required min={plan === 'custom' ? 2 : 1} max={9999} step={1} value={outlets} onChange={(event) => setOutlets(event.target.value)} />
        </label>
      )}
      {plan === 'custom' ? (
        <label className="field">
          Pembayaran sesuai kontrak untuk 1 bulan (Rp)
          <input type="number" required min={1} max={2147483647} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
      ) : <p className="v8-tabular">{rupiah(plan === 'starter' ? 149_000 : 245_000 * outletLimit)} untuk 1 bulan</p>}
      <p className="text-[var(--vd-ink-2)]">Catat hanya setelah pembayaran diterima.</p>
      <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
    </Form>
  );
}

export function PlatformClients() {
  const [clients, setClients] = useState<Client[] | null>(null);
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
  const invitationHeading = useRef<HTMLHeadingElement>(null);
  const request = useRef<{ body: string; key: string } | null>(null);

  async function refresh() {
    setError('');
    try {
      setClients((await api('/platform/clients')).clients);
    } catch (e) {
      if ((e as { status?: number }).status === 403) {
        setClients(null);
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

  const term = query.trim().toLocaleLowerCase('id');
  const now = Date.now();
  const visibleClients = clients?.filter((client) =>
    client.organizationId === paying || (
      (!invitationStatus || client.status === invitationStatus) &&
      (!accessFilter || accessStatus(client, now) === accessFilter) &&
      [client.businessName, client.outletName, client.email].some((value) => value?.toLocaleLowerCase('id').includes(term))
    ),
  ) ?? [];
  if (sortByDueDate) visibleClients.sort((a, b) => (a.activeUntil ?? '9999').localeCompare(b.activeUntil ?? '9999'));
  const summary = clients && [
    { label: 'Klien terdaftar', count: clients.length, icon: Building2, invitation: '', access: '' },
    ...(['pending', 'expired'] as const).map((status) => ({ label: statusLabels[status], count: clients.filter((client) => client.status === status).length, icon: Mail, invitation: status, access: '' })),
    ...(['unpaid', 'due', 'grace', 'restricted'] as const).map((status) => ({ label: accessLabels[status], count: clients.filter((client) => accessStatus(client, now) === status).length, icon: Wallet, invitation: '', access: status })),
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
    <main className={`mx-auto grid w-full gap-5 p-4 sm:p-6 ${clients ? 'max-w-7xl' : 'max-w-xl'}`}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image src="/images/brand/posmivo-symbol.svg" alt="" width={36} height={36} className="dark:hidden" />
          <Image src="/images/brand/posmivo-symbol-inverse.svg" alt="" width={36} height={36} className="hidden dark:block" />
          <span className="font-semibold">Posmivo</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeSwitcher compact />
          {clients && (
          <Button variant="secondary" disabled={busy} onClick={async () => {
            setBusy(true);
            try {
              await api('/platform/logout', 'POST', {});
              setClients(null);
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
          <h1 className="v8-type-page-title">{clients ? 'Kelola klien' : 'Admin Platform'}</h1>
          <p className="text-[var(--vd-ink-2)]">{clients
            ? 'Daftarkan organisasi, pantau undangan pemilik, dan catat pembayaran paket.'
            : 'Masuk untuk mengelola pendaftaran klien dan langganan Posmivo.'}</p>
        </div>
        {clients && <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSupportOpen(true)}>Bantuan</Button>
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
            <h2 id="platform-actions" className="v8-type-card-title">Perlu tindakan</h2>
            <div className="grid gap-3 sm:grid-cols-3">
            {summary?.map(({ label, count, icon: Icon, invitation, access }) => (
              <SurfaceCard key={label}>
                <Button type="button" variant="secondary" className="w-full justify-start text-start" onClick={() => {
                  setQuery('');
                  setInvitationStatus(invitation);
                  setAccessFilter(access);
                }}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--vd-subtle)]"><Icon size={18} aria-hidden="true" /></span>
                  <span className="grid whitespace-normal">
                    <span className="text-sm">{label}</span>
                    <span className="v8-tabular text-2xl font-semibold">{count}</span>
                  </span>
                </Button>
              </SurfaceCard>
            ))}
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
                   <Select className="sm:w-auto" ariaLabel="Status akses" value={accessFilter} onChange={setAccessFilter} options={[{ value: '', label: 'Semua status akses' }, ...Object.entries(accessLabels).map(([value, label]) => ({ value, label }))]} />
                   <SortControl ariaLabel="Urutkan klien" value={sortByDueDate ? 'due' : 'newest'} onChange={(value) => setSortByDueDate(value === 'due')} options={[{ value: 'newest', label: 'Terbaru terdaftar' }, { value: 'due', label: 'Jatuh tempo terdekat' }]} />
                 </>} />
                 <SearchResultsBar totalCount={visibleClients.length} query={query} entityLabel="klien" hasActiveFilters={Boolean(invitationStatus || accessFilter)} onReset={() => { setQuery(''); setInvitationStatus(''); setAccessFilter(''); }} />
                 <DataTable className="mt-2" rows={visibleClients} rowKey={(client) => client.organizationId} regionLabel="Daftar klien, dapat digeser mendatar" emptyState={<p className="p-4">Tidak ada klien yang cocok. Ubah pencarian atau filter.</p>} columns={[
                   { label: 'Klien', render: (client) => <><Button variant="tertiary" className="whitespace-normal text-start" onClick={() => setActiveClient(client.organizationId)}>{client.businessName}</Button>{client.email && <p className="text-sm text-[var(--vd-ink-2)]">{client.outletName} · {client.email}</p>}</> },
                   { label: 'Akses & paket', render: (client) => <><StatusBadge>{accessLabels[accessStatus(client, now)]}</StatusBadge>{client.package && client.activeUntil && <p>{packageLabels[client.package]} · Kuota {client.outletLimit} outlet<br />Dibayar sampai {jakartaDate.format(new Date(client.activeUntil))}</p>}</> },
                   { label: 'Undangan pemilik', render: (client) => client.status === 'lifetime' ? 'Tidak berlaku' : <StatusBadge tone={client.status === 'accepted' ? 'success' : client.status === 'expired' ? 'warning' : 'neutral'}>{statusLabels[client.status]}</StatusBadge> },
                   { label: 'Outlet aktif', align: 'right', tabular: true, render: (client) => client.activeOutletCount },
                   { label: 'Pengguna aktif', align: 'right', tabular: true, render: (client) => client.activeUserCount },
                   { label: 'Terdaftar', tabular: true, render: (client) => client.registeredAt ? jakartaDate.format(new Date(client.registeredAt)) : 'Belum tercatat' },
                   { label: 'Aktivasi pemilik', tabular: true, render: (client) => client.ownerActivatedAt ? jakartaDate.format(new Date(client.ownerActivatedAt)) : 'Belum tercatat' },
                   { label: 'Penjualan terakhir', tabular: true, render: (client) => client.lastPaidOrderAt ? `${jakartaDateTime.format(new Date(client.lastPaidOrderAt))} WIB` : 'Belum tercatat' },
                   { label: 'Tindakan', render: (client) => client.status === 'lifetime' ? null : <>
                     <Button variant="secondary" disabled={busy} aria-label={`Catat pembayaran untuk ${client.businessName}`} onClick={() => setPaying(client.organizationId)}>Catat pembayaran</Button>
                     {client.status !== 'accepted' && <Button variant="secondary" disabled={busy} aria-label={`Terbitkan ulang undangan untuk ${client.businessName}`} onClick={() => void reissue(client)}>Terbitkan ulang undangan</Button>}
                   </> },
                 ]} />
              </>
            )}
          </SurfaceCard>
           </section>
           <Dialog open={Boolean(paying)} onClose={() => setPaying(undefined)} title="Catat pembayaran">
             {clients.filter((client) => client.organizationId === paying).map((client) => <PaymentRecord key={client.organizationId} client={client} onCancel={() => setPaying(undefined)} onDone={async () => { await refresh(); setPaying(undefined); }} />)}
           </Dialog>
          <Dialog open={registering} onClose={() => setRegistering(false)} title="Tambah klien">
            <p className="mb-4 mt-1 text-sm text-[var(--vd-ink-2)]">Buat organisasi dan outlet pertama. Pemilik mengaktifkan akses lewat tautan undangan.</p>
            <Form key={formVersion} label="Buat organisasi dan undangan" successMessage={null}
              submit={async (data) => {
                const body = JSON.stringify(data);
                if (request.current?.body !== body) request.current = { body, key: crypto.randomUUID() };
                try {
                  const result = await api('/platform/clients', 'POST', data, request.current.key);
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
            {activeClient && <ClientDetail key={activeClient} organizationId={activeClient} />}
          </Dialog>
          {invite && (
            <SurfaceCard>
              <h2 ref={invitationHeading} tabIndex={-1} className="v8-type-card-title">Undangan pemilik</h2>
              <p className="break-words text-[var(--vd-ink-2)]">Kirim tautan ini ke {invite.email} lewat WhatsApp. Berlaku sampai {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(invite.expiresAt))} WIB.</p>
              <label className="field mt-3">
                Tautan undangan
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
