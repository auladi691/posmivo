import { useEffect, useState } from 'react';
import { subscriptionPlanNames } from '@pos/contracts';
import { Button, Dialog, FormField, PasswordInput, StatusBadge, Textarea, TextInput } from '@/components/design-system';
import { api, rupiah, type Row } from '../lib';
import { SupportTickets } from '../support';
import { Form } from '../store-workspace';
import { buildUpgradeWhatsappUrl } from './upgrade-wa';
import { invoiceLabels } from '../upgrade-panel';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const timestamp = (value: string | null | undefined) => value ? `${dateTime.format(new Date(value))} WIB` : 'Belum tercatat';
const roles: Record<string, string> = { owner: 'Pemilik', manager: 'Manajer', cashier: 'Kasir', waiter: 'Pramusaji', staff: 'Staf' };
const packages: Readonly<Record<string, string>> = subscriptionPlanNames;
const actions: Record<string, string> = {
  'platform.subscription_paid': 'Pembayaran dicatat',
  'platform.payment_corrected': 'Koreksi pembayaran tertaut',
  'platform.upgrade_approved': 'Upgrade Pro disetujui',
  'platform.upgrade_rejected': 'Upgrade Pro ditolak',
  'platform.organization_suspended': 'Organisasi ditangguhkan',
  'platform.organization_unsuspended': 'Penangguhan dicabut',
  'platform.organization_closed': 'Organisasi ditutup atas permintaan pemilik',
  'platform.issue_updated': 'Status antrean masalah diperbarui',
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
  suspend_standard: 'Tangguhkan organisasi (pemberitahuan 24 jam)',
  suspend_security: 'Tangguhkan segera (insiden keamanan)',
  unsuspend: 'Cabut penangguhan organisasi',
  close_by_owner: 'Tutup organisasi atas permintaan pemilik',
  correct_payment: 'Koreksi catatan pembayaran',
};

export function ClientDetail({ organizationId, onChanged }: { organizationId: string; onChanged?: () => Promise<void> }) {
  const [detail, setDetail] = useState<Row>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [showSupport, setShowSupport] = useState(false);
  const [access, setAccess] = useState<{ action: keyof typeof accessActions; id: string; name: string; payment?: Row }>();
  const [notice, setNotice] = useState('');
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [previewProof, setPreviewProof] = useState<string>();
  const [reviewingInvoice, setReviewingInvoice] = useState<string>();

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

  const org = detail.organization as Row | undefined;
  const impact = detail.impact as Row | undefined;
  const ownerMember = (detail.members as Row[] | undefined)?.find((m) => m.role === 'owner' && m.active)
    ?? (detail.members as Row[] | undefined)?.find((m) => m.role === 'owner');
  const suspendedActive = Boolean(org?.suspendedAt && Date.parse(org.suspendedAt) <= Date.now());
  const outletName = (id: string | null) => id ? detail.outlets.find((outlet: Row) => outlet.id === id)?.name ?? 'Outlet tidak tersedia' : 'Tingkat organisasi';

  async function reviewUpgrade(invoiceId: string, action: 'approve' | 'reject') {
    setReviewingInvoice(invoiceId);
    setError('');
    setWaUrl(null);
    try {
      const reviewNote = action === 'reject' ? (window.prompt('Alasan penolakan (minimal 4 karakter):') ?? '') : '';
      if (action === 'reject' && reviewNote.trim().length < 4) return;
      const result = await api(`/platform/upgrade-invoices/${invoiceId}/review`, 'POST', action === 'approve' ? { action } : { action, reviewNote: reviewNote.trim() });
      setNotice(action === 'approve' ? 'Upgrade Pro disetujui dan periode aktif dicatat.' : 'Tagihan upgrade ditolak.');
      setWaUrl(buildUpgradeWhatsappUrl({
        phone: result.ownerPhone ?? ownerMember?.phone,
        status: action === 'approve' ? 'approved' : 'rejected',
        businessName: result.businessName ?? org?.name,
        outletLimit: result.outletLimit,
        amount: result.amount,
        activeUntil: result.payment?.activeUntil,
        reviewNote: result.reviewNote,
      }));
      setRevision((v) => v + 1);
      await onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReviewingInvoice(undefined);
    }
  }

  return (
    <div className="grid gap-5 break-words">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-4">
        <StatusBadge tone={org?.setupStep === 2 ? 'success' : 'warning'}>
          Setup: {org?.setupStep === 2 ? 'Selesai' : `Tahap ${org?.setupStep ?? 0}/2`}
        </StatusBadge>
        <StatusBadge tone={org?.closedAt ? 'critical' : org?.suspendedAt ? (suspendedActive ? 'critical' : 'warning') : 'success'}>
          {org?.closedAt ? 'Ditutup pemilik' : org?.suspendedAt ? (suspendedActive ? `Ditangguhkan (${org.suspensionType})` : 'Pemberitahuan tangguh 24 jam') : 'Operasional normal'}
        </StatusBadge>
        <span className="text-xs text-[var(--color-text-secondary)]">
          Sesi aktif: {impact?.activeSessions ?? 0} · Perangkat aktif: {impact?.activeDevices ?? 0} · Tagihan terbuka: {impact?.openBills ?? 0}
        </span>
      </div>

      <p className="text-sm text-[var(--color-text-secondary)]">Login kata sandi Pemilik terakhir: {timestamp(detail.activity?.lastOwnerPasswordLoginAt)}</p>
      {notice && (
        <div className="grid gap-2" role="status">
          <p className="text-sm text-[var(--color-success-foreground)]">{notice}</p>
          {waUrl && (
            <a
              className="button primary inline-flex min-h-11 w-fit items-center rounded-full px-4 text-sm font-semibold"
              href={waUrl}
              target="_blank"
              rel="noreferrer"
            >
              Kirim WA ke pemilik
            </a>
          )}
        </div>
      )}

      {!org?.closedAt && (
        <section className="grid gap-2">
          <h3 className="v8-type-card-title">Status operasional & penangguhan</h3>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Penangguhan menolak transaksi baru di server sambil melindungi baca/ekspor, pelunasan lama, dan replay offline sah. Tablet offline belum menerima status terbaru sampai kembali terhubung.
          </p>
          <div className="flex flex-wrap gap-2">
            {!org?.suspendedAt ? (
              <>
                <Button variant="destructive" onClick={() => setAccess({ action: 'suspend_standard', id: organizationId, name: org?.name ?? 'Organisasi' })}>
                  Tangguhkan (24 jam)
                </Button>
                <Button variant="destructive" onClick={() => setAccess({ action: 'suspend_security', id: organizationId, name: org?.name ?? 'Organisasi' })}>
                  Tangguhkan keamanan (segera)
                </Button>
              </>
            ) : (
              <Button variant="secondary" onClick={() => setAccess({ action: 'unsuspend', id: organizationId, name: org?.name ?? 'Organisasi' })}>
                Cabut penangguhan
              </Button>
            )}
            <Button variant="destructive" onClick={() => setAccess({ action: 'close_by_owner', id: organizationId, name: org?.name ?? 'Organisasi' })}>
              Tutup atas permintaan pemilik
            </Button>
          </div>
        </section>
      )}

      {detail.upgradeInvoices?.length > 0 && (
        <section className="grid gap-2">
          <h3 className="v8-type-card-title">Permintaan upgrade Pro</h3>
          <ul className="grid gap-2">
            {detail.upgradeInvoices.map((inv: Row) => {
              const historyWa = (inv.status === 'approved' || inv.status === 'rejected')
                ? buildUpgradeWhatsappUrl({
                    phone: ownerMember?.phone,
                    status: inv.status,
                    businessName: org?.name,
                    outletLimit: inv.outletLimit,
                    amount: inv.amount,
                    reviewNote: inv.reviewNote,
                  })
                : null;
              return (
                <li key={inv.id} className="grid gap-2 rounded-xl border border-[var(--color-border-subtle)] p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>Pro {inv.outletLimit} outlet · <span className="v8-tabular">{rupiah(inv.amount)}</span></strong>
                    <StatusBadge tone={invoiceLabels[inv.status]?.tone ?? 'neutral'}>{invoiceLabels[inv.status]?.label ?? inv.status}</StatusBadge>
                  </div>
                  {inv.transferReference && <p className="text-xs">Referensi: <strong>{inv.transferReference}</strong>{inv.transferNote ? ` · ${inv.transferNote}` : ''}</p>}
                  {!inv.transferReference && inv.transferNote && <p className="text-xs">Catatan: {inv.transferNote}</p>}
                  {inv.proofImageUrl && (
                    <div className="flex flex-wrap items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={String(inv.proofImageUrl)} alt="Bukti bayar QRIS" className="h-16 w-16 rounded-lg border border-[var(--color-border-subtle)] object-cover" />
                      <Button variant="secondary" onClick={() => setPreviewProof(String(inv.proofImageUrl))}>Lihat bukti bayar</Button>
                    </div>
                  )}
                  {inv.status === 'submitted' && (
                    <div className="flex flex-wrap gap-2">
                      <Button disabled={reviewingInvoice === inv.id} onClick={() => void reviewUpgrade(inv.id, 'approve')}>Cocok & aktifkan Pro</Button>
                      <Button variant="destructive" disabled={reviewingInvoice === inv.id} onClick={() => void reviewUpgrade(inv.id, 'reject')}>Tolak</Button>
                    </div>
                  )}
                  {historyWa && (
                    <a
                      className="button secondary inline-flex min-h-11 w-fit items-center rounded-full px-4 text-sm font-semibold"
                      href={historyWa}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Kirim WA ke pemilik
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="grid gap-2">
        <h3 className="v8-type-card-title">Pengguna dan akses</h3>
        {detail.members.length ? <ul className="grid gap-2">{detail.members.map((member: Row) => <li key={`${member.id}:${member.outletId}`} className="grid gap-1 rounded-xl border border-[var(--color-border-subtle)] p-3 text-sm">
          <p>{[member.displayName, member.phone, member.email, roles[member.role] ?? member.role, outletName(member.outletId), member.active ? 'Aktif' : 'Nonaktif'].filter(Boolean).join(' · ')}</p>
          {member.active && <div className="flex flex-wrap gap-2">
            <Button variant="destructive" onClick={() => setAccess({ action: 'revoke_sessions', id: member.id, name: member.displayName })}>Cabut sesi akun</Button>
            {member.role === 'owner' && !member.selfRegistered && <Button variant="secondary" onClick={() => setAccess({ action: 'reset_owner_password', id: member.id, name: member.displayName })}>Pulihkan akses pemilik</Button>}
          </div>}
        </li>)}</ul> : <p>Belum ada pengguna.</p>}
      </section>

      <section className="grid gap-2">
        <h3 className="v8-type-card-title">Perangkat</h3>
        {detail.devices.length ? <ul className="grid gap-2">{detail.devices.map((device: Row) => <li key={device.id} className="grid gap-1 rounded-xl border border-[var(--color-border-subtle)] p-3 text-sm">
          <p>{device.name} · {outletName(device.outletId)} · {device.platform}{device.appVersion ? ` ${device.appVersion}` : ''} · {device.revokedAt ? 'Akses dicabut' : `Terakhir terhubung: ${timestamp(device.lastSeenAt)}`} · Sinkronisasi offline terakhir: {timestamp(device.lastSyncAt)}</p>
          {!device.revokedAt && <Button variant="destructive" onClick={() => setAccess({ action: 'revoke_device', id: device.id, name: device.name })}>Cabut akses perangkat</Button>}
        </li>)}</ul> : <p>Belum ada perangkat.</p>}
      </section>

      <section className="grid gap-2">
        <h3 className="v8-type-card-title">Outlet</h3>
        {detail.outlets.length ? <ul className="grid gap-1 text-sm">{detail.outlets.map((outlet: Row) => <li key={outlet.id}>{outlet.name} · {outlet.active ? 'Aktif' : 'Nonaktif'}</li>)}</ul> : <p>Belum ada outlet.</p>}
      </section>

      <section className="grid gap-2">
        <h3 className="v8-type-card-title">Pembayaran terakhir (hingga 50)</h3>
        {detail.payments.length ? <ul className="grid gap-2">{detail.payments.map((payment: Row) => (
          <li key={payment.sequence} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] p-3 text-sm">
            <div>
              <p>#{payment.sequence} · {timestamp(payment.paidAt)} · {packages[payment.package]} · <span className="v8-tabular">{rupiah(payment.amount)}</span> · Kuota {payment.outletLimit} outlet · Sampai {timestamp(payment.activeUntil)}</p>
              {payment.correctionOfSequence && <p className="text-xs text-[var(--color-text-secondary)]">Koreksi tertaut dari #{payment.correctionOfSequence}: {payment.correctionNote}</p>}
            </div>
            <Button variant="secondary" onClick={() => setAccess({ action: 'correct_payment', id: String(payment.sequence), name: `Pembayaran #${payment.sequence}`, payment })}>
              Koreksi tertaut
            </Button>
          </li>
        ))}</ul> : <p>Belum ada data pembayaran.</p>}
      </section>

      <section className="grid gap-2">
        <h3 className="v8-type-card-title">Jejak Admin Platform (hingga 50)</h3>
        {detail.audit.length ? <ul className="grid gap-1 text-xs text-[var(--color-text-secondary)]">{detail.audit.map((event: Row, index: number) => (
          <li key={index}>{timestamp(event.createdAt)} · <strong className="text-[var(--color-text-primary)]">{actions[event.action] ?? event.action}</strong>{event.actor ? ` · ${event.actor}` : ''}{event.reason ? ` · ${event.reason}` : ''}</li>
        ))}</ul> : <p>Belum ada jejak audit.</p>}
      </section>

      <Button variant="secondary" aria-expanded={showSupport} onClick={() => setShowSupport((value) => !value)}>{showSupport ? 'Tutup tiket bantuan' : 'Lihat tiket bantuan'}</Button>
      {showSupport && <SupportTickets admin organizationId={organizationId} />}

      <Dialog open={Boolean(previewProof)} onClose={() => setPreviewProof(undefined)} title="Screenshot bukti bayar" size="md">
        {previewProof && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewProof} alt="Screenshot bukti bayar" className="max-h-[70dvh] w-full rounded-2xl object-contain" />
        )}
      </Dialog>

      {access && <Dialog open onClose={() => setAccess(undefined)} title={accessActions[access.action]}>
        <Form label={accessActions[access.action]} successMessage={null} submit={async (data) => {
          const path = `/platform/clients/${organizationId}`;
          const confirmation = { confirmed: data.confirmed === 'on', reason: data.reason, code: data.code };
          if (access.action === 'revoke_device') {
            await api(`${path}/devices/${access.id}/revoke`, 'POST', { ...confirmation, confirmedSynced: data.confirmedSynced === 'on' });
          } else if (access.action === 'suspend_standard' || access.action === 'suspend_security') {
            await api(`${path}/suspension`, 'POST', { ...confirmation, action: 'suspend', type: access.action === 'suspend_security' ? 'security' : 'standard' });
          } else if (access.action === 'unsuspend' || access.action === 'close_by_owner') {
            await api(`${path}/suspension`, 'POST', { ...confirmation, action: access.action });
          } else if (access.action === 'correct_payment') {
            await api(`${path}/payments/${access.id}/correct`, 'POST', {
              ...confirmation,
              package: data.package,
              outletLimit: Number(data.outletLimit),
              amount: Number(data.amount),
              activeUntil: new Date(String(data.activeUntil)).toISOString(),
              reduceConfirmed: data.reduceConfirmed === 'on',
            }, crypto.randomUUID());
          } else {
            await api(`${path}/users/${access.id}/access`, 'POST', { ...confirmation, action: access.action, password: data.password });
          }
          setNotice(`${accessActions[access.action]} berhasil: ${access.name}.`);
          setAccess(undefined);
          setRevision((value) => value + 1);
          await onChanged?.();
        }}>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-3 text-xs">
            <strong>Pratinjau dampak:</strong> Target {access.name}. Sesi aktif: {impact?.activeSessions ?? 0}, perangkat aktif: {impact?.activeDevices ?? 0}, tagihan terbuka: {impact?.openBills ?? 0}.
            {access.action.startsWith('suspend') && ' Transaksi baru ditolak setelah berlaku; baca/ekspor, pelunasan lama, dan replay offline sah tetap terlindungi. Tablet offline tidak langsung menerima status terbaru.'}
            {access.action === 'close_by_owner' && ' Slot Free dilepas ke daftar tunggu tanpa menghapus riwayat transaksi.'}
          </div>
          {access.action === 'reset_owner_password' && <>
            <FormField label="Kata sandi baru" required><PasswordInput name="password" required minLength={8} maxLength={200} autoComplete="new-password" /></FormField>
            <p className="text-xs text-[var(--color-text-secondary)]">Berikan kata sandi ke pemilik secara privat. Jangan masukkan kata sandi di kolom alasan.</p>
          </>}
          {access.action === 'correct_payment' && access.payment && <>
            <FormField label="Paket" required><TextInput name="package" required defaultValue={access.payment.package} /></FormField>
            <FormField label="Kuota outlet" required><TextInput name="outletLimit" type="number" required defaultValue={String(access.payment.outletLimit)} /></FormField>
            <FormField label="Nominal koreksi (Rp)" required><TextInput name="amount" type="number" required defaultValue={String(access.payment.amount)} /></FormField>
            <FormField label="Aktif sampai (ISO/tanggal)" required><TextInput name="activeUntil" required defaultValue={new Date(access.payment.activeUntil).toISOString()} /></FormField>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="reduceConfirmed" /> Konfirmasi jika koreksi mengurangi masa aktif sebelumnya.</label>
          </>}
          <FormField label="Alasan tindakan" required><Textarea name="reason" required minLength={8} maxLength={200} rows={2} /></FormField>
          <FormField label="Kode autentikator baru (MFA ulang)" required>
            <TextInput name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} />
          </FormField>
          {access.action === 'revoke_device' && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="confirmedSynced" required /> Saya sudah memastikan transaksi perangkat tersinkron.</label>}
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="confirmed" required /> Saya mengonfirmasi tindakan ini.</label>
        </Form>
      </Dialog>}
    </div>
  );
}
