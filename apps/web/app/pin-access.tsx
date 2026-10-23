'use client';
import { useState } from 'react';
import { api, date, type Row } from './lib';
import { Field, Modal, Table } from './components';
import { ErrorLine, Form, useApp, useData } from './page';
import { useFeedback } from './feedback';
import { PinPad } from './pin-pad';

export function PinEditor({
  member,
  onDone,
  onClose,
}: {
  member: Row;
  onDone: () => void;
  onClose: () => void;
}) {
  const { notify } = useFeedback();
  const [first, setFirst] = useState('');
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function complete(pin: string) {
    setError('');
    if (!first) {
      setFirst(pin);
      setStep((v) => v + 1);
      return;
    }
    if (first !== pin) {
      setError('Konfirmasi PIN berbeda. Masukkan kembali PIN baru.');
      setFirst('');
      setStep((v) => v + 1);
      return;
    }
    setBusy(true);
    try {
      await api(`/team/${member.id}/pin`, 'PUT', { pin });
      notify('PIN tersimpan. Gunakan pada tablet yang sudah diaktifkan.');
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setFirst('');
      setStep((v) => v + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={`PIN ${member.display_name}`} onClose={onClose}>
      <p>
        {first
          ? 'Masukkan lagi 6 angka yang sama.'
          : 'Buat PIN pribadi 6 digit. Setiap anggota memakai PIN berbeda.'}
      </p>
      <PinPad
        label={first ? 'Konfirmasi PIN' : 'PIN baru'}
        resetKey={step}
        disabled={busy}
        onComplete={(pin) => void complete(pin)}
      />
      <ErrorLine error={error} />
      {busy && <p role="status">Menyimpan PIN…</p>}
      {member.has_pin && (
        <button
          type="button"
          disabled={busy}
          className="danger spaced"
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              await api(`/team/${member.id}/pin`, 'PUT', { pin: null });
              notify('Akses PIN dihapus. Akun tetap dapat masuk dengan email.');
              onDone();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Hapus PIN
        </button>
      )}
    </Modal>
  );
}

export function TabletAccess({ onActivated }: { onActivated?: () => void }) {
  const { me } = useApp();
  const { confirm } = useFeedback();
  const { data, error, reload } = useData('/auth/terminals');
  const [activated, setActivated] = useState(false);
  return (
    <>
      <p>
        Aktifkan PIN pada tablet ini selama 30 hari. Atur PIN setiap anggota di
        Tim & akses.
      </p>
      <Form
        label="Aktifkan PIN di tablet ini"
        successMessage="Tablet siap menerima PIN tim."
        onDone={async () => {
          await reload();
          setActivated(true);
          onActivated?.();
        }}
        submit={(d) => api('/auth/terminal', 'POST', d)}
      >
        <Field
          label="Nama tablet"
          name="name"
          value="Tablet kasir"
          maxLength={160}
        />
        <Field
          label="Outlet tablet"
          name="outletId"
          value={me.user.outletId}
          options={me.outlets.map((o: Row) => ({ value: o.id, label: o.name }))}
        />
      </Form>
      {activated && (
        <p role="status">
          Siap. Ketuk Kunci layar untuk masuk menggunakan PIN.
        </p>
      )}
      <ErrorLine error={error} />
      <h3 className="spaced">Tablet terdaftar</h3>
      <Table
        loading={!data && !error}
        rows={data?.terminals ?? []}
        empty="Belum ada tablet untuk akses PIN"
        columns={[
          {
            label: 'Tablet',
            render: (t) => (
              <>
                <strong>{t.name}</strong>
                <small className="cellSub">{t.outlet_name}</small>
              </>
            ),
          },
          {
            label: 'Akses',
            render: (t) =>
              t.revoked_at
                ? 'Dicabut'
                : new Date(t.expires_at) <= new Date()
                  ? 'Kedaluwarsa'
                  : `Sampai ${date(t.expires_at)}`,
          },
          {
            label: 'Tindakan',
            render: (t) =>
              !t.revoked_at && (
                <button
                  className="danger"
                  onClick={() =>
                    confirm({
                      title: `Cabut akses ${t.name}?`,
                      description:
                        'Login PIN dan sesi PIN pada tablet ini akan dihentikan. Pemilik dapat mengaktifkannya kembali.',
                      actionLabel: 'Cabut akses',
                      successMessage: 'Akses tablet dicabut.',
                      action: async () => {
                        await api(`/auth/terminals/${t.id}/revoke`, 'POST', {});
                        await reload();
                      },
                    })
                  }
                >
                  Cabut akses
                </button>
              ),
          },
        ]}
      />
    </>
  );
}
