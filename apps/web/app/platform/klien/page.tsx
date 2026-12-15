'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button, DataTable, Dialog, FilterBar, SearchResultsBar, Select, SortControl, StatusBadge, SurfaceCard } from '@/components/design-system';
import { Field } from '../../components';
import { api, rupiah } from '../../lib';
import { Form } from '../../store-workspace';
import { SelectControl } from '../../select-control';
import { ClientDetail } from '../client-detail';
import { SourceStatus } from '../platform-data';
import { usePlatform } from '../platform-shell';
import {
  accessLabels, accessStatus, exportClients, jakartaDate, jakartaDateTime,
  setupLabel, statusLabels, suspensionLabel, type Client,
} from '../platform-types';

function useUrlState(key: string) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const value = searchParams.get(key) ?? '';
  const setValue = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set(key, next); else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };
  return [value, setValue] as const;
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
          {legacy && <option value="bisnis">Bisnis</option>}
          {canSelectPro && <option value="pro">Pro</option>}
          <option value="custom">Custom</option>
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
      ) : <p className="v8-tabular">{rupiah((plan === 'bisnis' ? 99000 : plan === 'pro' ? 49000 : 0) * outletLimit)} untuk 1 bulan</p>}
      <p className="text-[var(--vd-ink-2)]">Catat hanya setelah pembayaran diterima.</p>
      <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
    </Form>
  );
}

export default function KlienPage() {
  const { clients, refreshAll, refreshSource } = usePlatform();
  const [query, setQuery] = useUrlState('cari');
  const [invitationStatus, setInvitationStatus] = useUrlState('undangan');
  const [accessFilter, setAccessFilter] = useUrlState('langganan');
  const [activeClientId, setActiveClientId] = useUrlState('klien');
  const [paying, setPaying] = useState<string>();
  const [sortByDueDate, setSortByDueDate] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [invite, setInvite] = useState<{ url: string; email: string; expiresAt: string }>();
  const [copyStatus, setCopyStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const invitationHeading = useRef<HTMLHeadingElement>(null);
  const request = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => { if (invite) invitationHeading.current?.focus(); }, [invite]);

  const list = clients.status === 'ok' ? clients.data : null;
  const now = Date.now();
  const term = query.trim().toLocaleLowerCase('id');
  const visibleClients = list?.filter((client) =>
    (!invitationStatus || client.status === invitationStatus) &&
    (!accessFilter || accessStatus(client, now) === accessFilter) &&
    [client.businessName, client.outletName, client.phone, client.email].some((value) => value?.toLocaleLowerCase('id').includes(term)),
  ) ?? [];
  if (sortByDueDate) visibleClients.sort((a, b) => (a.activeUntil ?? '9999').localeCompare(b.activeUntil ?? '9999'));

  function showInvitation(email: string, result: { invitationToken?: string; expiresAt?: string }) {
    const url = new URL('/undangan-pemilik', location.origin);
    url.hash = result.invitationToken ?? '';
    setInvite({ url: url.href, email, expiresAt: result.expiresAt ?? '' });
    setCopyStatus('');
  }

  async function reissue(client: Client) {
    if (!client.email) return;
    setBusy(true);
    setError('');
    try {
      const result = await api(`/platform/clients/${client.organizationId}/invitation`, 'POST', {});
      showInvitation(client.email, result);
      await refreshAll();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">Klien</h1>
          <p className="text-[var(--vd-ink-2)]">Cari klien atau tambah klien. Satu klien satu usaha; outlet adalah cabangnya.</p>
        </div>
        <Button onClick={() => setRegistering(true)}>Tambah klien</Button>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}
      <SourceStatus source={clients} label="Daftar klien" onRetry={() => void refreshSource('clients')} />
      <SurfaceCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="v8-type-card-title">Daftar klien</h2>
          {visibleClients.length > 0 && <Button variant="secondary" onClick={() => exportClients(visibleClients, now)}>Ekspor daftar CSV</Button>}
        </div>
        {clients.status === 'error' ? null : !list || list.length === 0 ? (
          <p className="mt-2 text-[var(--vd-ink-2)]">Belum ada klien. Isi formulir Tambah klien untuk membuat organisasi pertama.</p>
        ) : (
          <>
            <FilterBar className="my-4" searchValue={query} onSearchChange={setQuery} searchPlaceholder="Cari organisasi, outlet, atau email" trailing={<>
              <Select className="sm:w-auto" ariaLabel="Status undangan" value={invitationStatus} onChange={setInvitationStatus} options={[{ value: '', label: 'Semua undangan' }, ...Object.entries(statusLabels).filter(([value]) => value !== 'lifetime').map(([value, label]) => ({ value, label }))]} />
              <Select className="sm:w-auto" ariaLabel="Status akses" value={accessFilter} onChange={setAccessFilter} options={[{ value: '', label: 'Semua langganan' }, ...Object.entries(accessLabels).map(([value, label]) => ({ value, label }))]} />
              <SortControl ariaLabel="Urutkan klien" value={sortByDueDate ? 'due' : 'newest'} onChange={(value) => setSortByDueDate(value === 'due')} options={[{ value: 'newest', label: 'Terbaru terdaftar' }, { value: 'due', label: 'Jatuh tempo terdekat' }]} />
            </>} />
            <SearchResultsBar totalCount={visibleClients.length} query={query} entityLabel="klien" hasActiveFilters={Boolean(invitationStatus || accessFilter)} onReset={() => { setQuery(''); setInvitationStatus(''); setAccessFilter(''); }} />
            <DataTable className="mt-2" rows={visibleClients} rowKey={(client) => client.organizationId} regionLabel="Daftar klien, dapat digeser mendatar" emptyState={<p className="p-4">Tidak ada klien yang cocok. Ubah pencarian atau filter.</p>} columns={[
              { label: 'Klien', render: (client) => <><Button variant="tertiary" className="whitespace-normal px-0 text-start hover:bg-transparent hover:underline" onClick={() => setActiveClientId(client.organizationId)}>{client.businessName}</Button>{(client.phone || client.email) && <p className="text-sm text-[var(--vd-ink-2)]">{[client.outletName, client.phone, client.email].filter(Boolean).join(' · ')}</p>}</> },
              { label: 'Langganan', render: (client) => <><StatusBadge>{accessLabels[accessStatus(client, now)]}</StatusBadge>{client.package && client.activeUntil && <p className="mt-1 text-xs text-[var(--vd-ink-2)]">{client.package} · {client.outletLimit} outlet · s/d {jakartaDate.format(new Date(client.activeUntil))}</p>}</> },
              { label: 'Setup', render: (client) => <StatusBadge tone={client.status === 'accepted' && (client.setupStep ?? 2) >= 2 ? 'success' : client.status === 'expired' ? 'warning' : 'neutral'}>{setupLabel(client)}</StatusBadge> },
              { label: 'Penangguhan', render: (client) => <StatusBadge tone={client.closedAt || (client.suspendedAt && Date.parse(client.suspendedAt) <= now) ? 'critical' : client.suspendedAt ? 'warning' : 'success'}>{suspensionLabel(client, now)}</StatusBadge> },
              { label: 'Outlet', align: 'right', tabular: true, render: (client) => client.activeOutletCount },
              { label: 'Akun', align: 'right', tabular: true, render: (client) => client.activeUserCount },
              { label: 'Penjualan terakhir', tabular: true, render: (client) => client.lastPaidOrderAt ? `${jakartaDateTime.format(new Date(client.lastPaidOrderAt))} WIB` : 'Belum tercatat' },
              { label: 'Tindakan', render: (client) => client.status === 'lifetime' ? <Button variant="secondary" onClick={() => setActiveClientId(client.organizationId)}>Detail</Button> : <div className="flex flex-wrap gap-1">
                <Button variant="secondary" disabled={busy} aria-label={`Catat pembayaran untuk ${client.businessName}`} onClick={() => setPaying(client.organizationId)}>Catat bayar</Button>
                {client.status !== 'accepted' && <Button variant="secondary" disabled={busy} aria-label={`Terbitkan ulang undangan untuk ${client.businessName}`} onClick={() => void reissue(client)}>Ulang undangan</Button>}
              </div> },
            ]} />
          </>
        )}
      </SurfaceCard>

      <Dialog open={Boolean(paying)} onClose={() => setPaying(undefined)} title="Catat pembayaran">
        {list?.filter((client) => client.organizationId === paying).map((client) => <PaymentRecord key={client.organizationId} client={client} onCancel={() => setPaying(undefined)} onDone={async () => { await refreshAll(); setPaying(undefined); }} />)}
      </Dialog>
      <Dialog open={registering} onClose={() => setRegistering(false)} title="Tambah klien">
        <p className="mb-4 mt-1 text-sm text-[var(--vd-ink-2)]">Buat satu outlet dengan paket Free. Pemilik mengaktifkan akses lewat tautan undangan.</p>
        <Form key={formVersion} label="Buat organisasi dan undangan" successMessage={null}
          submit={async (data) => {
            const body = JSON.stringify(data);
            if (request.current?.body !== body) request.current = { body, key: crypto.randomUUID() };
            try {
              const result = await api('/platform/clients', 'POST', { ...data, package: 'free' }, request.current.key);
              if (result.invitationToken) showInvitation(String(data.email), result);
              request.current = null;
            } catch (e) {
              if ((e as { status?: number }).status === 403) await refreshAll();
              throw e;
            }
          }} onDone={async () => {
            setRegistering(false);
            setFormVersion((version) => version + 1);
            await refreshAll();
          }}>
          <Field label="Nama organisasi" name="businessName" maxLength={120} />
          <Field label="Nama outlet awal" name="outletName" maxLength={120} />
          <Field label="Email pemilik" name="email" type="email" />
        </Form>
      </Dialog>
      <Dialog open={Boolean(activeClientId)} onClose={() => setActiveClientId('')} title={list?.find((client) => client.organizationId === activeClientId)?.businessName ?? 'Detail klien'} size="lg">
        {activeClientId && <ClientDetail key={activeClientId} organizationId={activeClientId} onChanged={refreshAll} />}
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
  );
}
