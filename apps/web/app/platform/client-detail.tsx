import { useEffect, useState } from 'react';
import { Button, Dialog, FormField, PasswordInput, Textarea, TextInput } from '@/components/design-system';
import { api, rupiah, type Row } from '../lib';
import { SupportTickets } from '../support';
import { Form } from '../page';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const timestamp = (value: string | null | undefined) => value ? `${dateTime.format(new Date(value))} WIB` : 'Belum tercatat';
const roles: Record<string, string> = { owner: 'Pemilik', manager: 'Manajer', cashier: 'Kasir', waiter: 'Pramusaji', staff: 'Staf' };
const packages: Record<string, string> = { starter: 'Starter', bisnis: 'Bisnis', custom: 'Pro' };
const actions: Record<string, string> = {
  'platform.subscription_paid': 'Pembayaran dicatat',
  'platform.client_created': 'Klien ditambahkan',
  'platform.invitation_reissued': 'Undangan diterbitkan ulang',
  'platform.support_ticket_updated': 'Tiket bantuan diperbarui',
  'platform.support_message_sent': 'Balasan bantuan dikirim',
  'platform.support_incident_detected': 'Insiden terdeteksi',
  'platform.owner_password_reset': 'Kata sandi pemilik diatur ulang',
  'platform.sessions_revoked': 'Sesi akun dicabut',
  'platform.device_revoked': 'Akses perangkat dicabut',
};
const accessActions = {
  reset_owner_password: 'Pulihkan akses pemilik',
  revoke_sessions: 'Cabut sesi akun',
  revoke_device: 'Cabut akses perangkat',
};

export function ClientDetail({ organizationId }: { organizationId: string }) {
  const [detail, setDetail] = useState<Row>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [showSupport, setShowSupport] = useState(false);
  const [access, setAccess] = useState<{ action: keyof typeof accessActions; id: string; name: string }>();
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let current = true;
    setError('');
    void api(`/platform/clients/${organizationId}`).then(
      (result) => { if (current) setDetail(result); },
      (cause: Error) => { if (current) setError(cause.message); },
    );
    return () => { current = false; };
  }, [organizationId, revision]);
  if (error) return <><p role="alert">{error}</p><Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>Coba lagi</Button></>;
  if (!detail) return <p role="status">Memuat detail klien…</p>;
  const outletName = (id: string | null) => id ? detail.outlets.find((outlet: Row) => outlet.id === id)?.name ?? 'Outlet tidak tersedia' : 'Tingkat organisasi';
  const sections = [
    { label: 'Outlet', values: detail.outlets.map((outlet: Row) => `${outlet.name} · ${outlet.active ? 'Aktif' : 'Nonaktif'}`) },
    { label: 'Pembayaran terakhir (hingga 50)', values: detail.payments.map((payment: Row) => `${timestamp(payment.paidAt)} · ${packages[payment.package]} · ${rupiah(payment.amount)} · Kuota ${payment.outletLimit} outlet · Dibayar sampai ${timestamp(payment.activeUntil)}`) },
    { label: 'Jejak Admin Platform (hingga 50)', values: detail.audit.map((event: Row) => `${timestamp(event.createdAt)} · ${actions[event.action] ?? event.action}${event.actor ? ` · ${event.actor}` : ''}${event.reason ? ` · ${event.reason}` : ''}`) },
  ];
  return (
    <div className="grid gap-4 break-words">
      <p>Login kata sandi Pemilik terakhir yang tercatat: {timestamp(detail.activity?.lastOwnerPasswordLoginAt)}</p>
      {notice && <p role="status">{notice}</p>}
      <section>
        <h3 className="v8-type-card-title">Pengguna dan akses</h3>
        {detail.members.length ? <ul className="grid gap-2">{detail.members.map((member: Row) => <li key={`${member.id}:${member.outletId}`}>
          <p>{member.displayName} · {member.email} · {roles[member.role] ?? member.role} · {outletName(member.outletId)} · {member.active ? 'Aktif' : 'Nonaktif'}</p>
          {member.active && <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setAccess({ action: 'revoke_sessions', id: member.id, name: member.displayName })}>Cabut sesi akun</Button>
            {member.role === 'owner' && <Button variant="secondary" onClick={() => setAccess({ action: 'reset_owner_password', id: member.id, name: member.displayName })}>Pulihkan akses pemilik</Button>}
          </div>}
        </li>)}</ul> : <p>Belum ada pengguna.</p>}
      </section>
      <section>
        <h3 className="v8-type-card-title">Perangkat</h3>
        {detail.devices.length ? <ul className="grid gap-2">{detail.devices.map((device: Row) => <li key={device.id}>
          <p>{device.name} · {outletName(device.outletId)} · {device.platform}{device.appVersion ? ` ${device.appVersion}` : ''} · {device.revokedAt ? 'Akses dicabut' : `Terakhir terhubung: ${timestamp(device.lastSeenAt)}`} · Sinkronisasi offline terakhir: {timestamp(device.lastSyncAt)}</p>
          {!device.revokedAt && <Button variant="secondary" onClick={() => setAccess({ action: 'revoke_device', id: device.id, name: device.name })}>Cabut akses perangkat</Button>}
        </li>)}</ul> : <p>Belum ada perangkat.</p>}
      </section>
      {sections.map(({ label, values }) => <section key={label}>
        <h3 className="v8-type-card-title">{label}</h3>
        {values.length ? <ul className="grid gap-2">{values.map((value: string, index: number) => <li key={index}>{value}</li>)}</ul> : <p>Belum ada data.</p>}
      </section>)}
      <Button variant="secondary" aria-expanded={showSupport} onClick={() => setShowSupport((value) => !value)}>{showSupport ? 'Tutup tiket bantuan' : 'Lihat tiket bantuan'}</Button>
      {showSupport && <SupportTickets admin organizationId={organizationId} />}
      {access && <Dialog open onClose={() => setAccess(undefined)} title={accessActions[access.action]}>
        <Form label={accessActions[access.action]} successMessage={null} submit={async (data) => {
          const path = `/platform/clients/${organizationId}`;
           const confirmation = { confirmed: data.confirmed === 'on', reason: data.reason, code: data.code };
          await (access.action === 'revoke_device'
            ? api(`${path}/devices/${access.id}/revoke`, 'POST', { ...confirmation, confirmedSynced: data.confirmedSynced === 'on' })
            : api(`${path}/users/${access.id}/access`, 'POST', { ...confirmation, action: access.action, password: data.password }));
          setNotice(`${accessActions[access.action]} berhasil: ${access.name}.`);
          setAccess(undefined);
          setRevision((value) => value + 1);
        }}>
          <p>Target: <strong>{access.name}</strong>. Sesi yang dicabut harus masuk kembali.</p>
          {access.action === 'reset_owner_password' && <>
            <FormField label="Kata sandi baru" required><PasswordInput name="password" required minLength={8} maxLength={200} autoComplete="new-password" /></FormField>
            <p>Berikan kata sandi ke pemilik secara privat. Jangan masukkan kata sandi di kolom alasan.</p>
          </>}
           <FormField label="Alasan tindakan" required><Textarea name="reason" required minLength={8} maxLength={200} rows={2} /></FormField>
           <FormField label="Kode autentikator baru" required>
             <TextInput name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} />
           </FormField>
          {access.action === 'revoke_device' && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="confirmedSynced" required /> Saya sudah memastikan transaksi perangkat tersinkron.</label>}
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="confirmed" required /> Saya mengonfirmasi tindakan ini.</label>
        </Form>
      </Dialog>}
    </div>
  );
}
