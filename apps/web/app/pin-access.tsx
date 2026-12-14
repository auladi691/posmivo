'use client';
import { useState } from 'react';
import { api, type Row } from './lib';
import { Modal } from './components';
import { ErrorLine } from './store-workspace';
import { useFeedback } from './feedback';
import { PinPad } from './pin-pad';
import { Button } from '@/components/design-system/button';

export function PinEditor({
  member,
  onDone,
  onClose,
}: {
  member: Row;
  // PinEditor reports its own outcome; the caller must not add a second toast.
  onDone: (options: { silent: true }) => void;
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
      notify('PIN baru tersimpan dan siap dipakai masuk.');
      onDone({ silent: true });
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
        <Button
          variant="destructive"
          className="spaced"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              await api(`/team/${member.id}/pin`, 'PUT', { pin: null });
              notify('Akses PIN dihapus. Masuk dengan email dan kata sandi.');
              onDone({ silent: true });
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Hapus PIN
        </Button>
      )}
    </Modal>
  );
}
