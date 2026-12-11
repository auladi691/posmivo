'use client';

import { Power } from 'lucide-react';
import { CurrencyField, Field, Modal } from './components';
import { Notice } from './feedback';
import { rupiah, type Row } from './lib';
import { Form, useApp } from './page';
import { submitShiftAttempt } from './shift-attempt';

export type ShiftModalMode = '' | 'open' | 'close' | 'cash';

/** Status shift/kasir di top bar yang selaras dengan indikator Open/Close Order. */
export function ShiftStatusPill({
  activeShift,
  loading = false,
  canManage = false,
  onAction,
}: {
  activeShift: Row | null | undefined;
  loading?: boolean;
  canManage?: boolean;
  onAction: () => void;
}) {
  const isOpen = Boolean(activeShift);
  const label = loading
    ? 'Memeriksa shift'
    : isOpen
      ? 'Tutup shift'
      : 'Buka shift';
  const toneClass = loading
    ? 'isLoading'
    : isOpen
      ? 'isOpen'
      : 'isClosed';
  const ariaLabel = loading
    ? 'Memeriksa status shift'
    : isOpen
      ? 'Shift aktif, tutup shift'
      : 'Shift belum dibuka, buka shift';

  const content = (
    <>
      <span className="shiftDot" aria-hidden="true" />
      <span className="shiftLabel">{label}</span>
      <span className="shiftPowerIcon" aria-hidden="true">
        <Power size={15} strokeWidth={2} />
      </span>
    </>
  );

  if (!canManage || loading) {
    return (
      <span className={`shiftStatusPill ${toneClass}`} aria-label={ariaLabel}>
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`shiftStatusPill interactive ${toneClass}`}
      aria-label={ariaLabel}
      title={isOpen ? 'Tutup shift saat ini' : 'Buka shift untuk menerima pesanan'}
      onClick={onAction}
    >
      {content}
    </button>
  );
}

/** Dialog bersama untuk buka shift, tutup shift, dan catat kas masuk/keluar. */
export function ShiftActionModal({
  mode,
  shift,
  onClose,
  onDone,
}: {
  mode: Exclude<ShiftModalMode, ''>;
  shift: Row | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { me } = useApp();
  const title =
    mode === 'open'
      ? 'Buka shift'
      : mode === 'cash'
        ? 'Catat kas masuk atau keluar'
        : 'Tutup shift';
  const submitLabel =
    mode === 'close'
      ? 'Tutup shift'
      : mode === 'open'
        ? 'Buka shift'
        : 'Simpan pergerakan kas';

  return (
    <Modal
      title={title}
      headerVariant="focused"
      mobileMode={mode === 'close' ? 'fullscreen' : 'sheet'}
      dismissibleByBackdrop={mode !== 'close'}
      onClose={onClose}
    >
      <Form
        onDone={onDone}
        label={submitLabel}
        submit={(d: Row) =>
          submitShiftAttempt(
            `${me.user.sub}:${me.user.outletId}`,
            mode === 'open'
              ? '/shifts'
              : `/shifts/${shift!.id}/${mode === 'close' ? 'close' : 'cash'}`,
            Object.fromEntries(
              Object.entries(d).map(([k, v]) => [
                k,
                ['openingCash', 'closingCash', 'amount'].includes(k)
                  ? Number(v) *
                    (k === 'amount' && d.direction === 'out' ? -1 : 1)
                  : v,
              ]),
            ),
          )
        }
      >
        {mode === 'open' ? (
          <CurrencyField
            label="Kas awal laci (Rp)"
            name="openingCash"
            min={0}
          />
        ) : mode === 'cash' ? (
          <>
            <Field
              label="Jenis pergerakan kas"
              name="direction"
              value="in"
              options={[
                { value: 'in', label: 'Kas masuk' },
                { value: 'out', label: 'Kas keluar' },
              ]}
            />
            <CurrencyField label="Nominal (Rp)" name="amount" min={1} />
            <Field label="Alasan" name="reason" />
          </>
        ) : (
          <>
            {Number(shift?.pending_tabs) > 0 && (
              <Notice tone="info">
                Ada {shift!.pending_tabs} tagihan dengan pembayaran sebagian.
                Lunasi di Kasir sebelum menutup shift.
              </Notice>
            )}
            <p className="muted">
              Hitung uang di laci. Saldo seharusnya{' '}
              {rupiah(
                Number(shift?.opening_cash ?? 0) +
                  Number(shift?.cash_sales ?? 0) +
                  Number(shift?.cash_movements ?? 0),
              )}
              .
            </p>
            <CurrencyField
              label="Kas aktual di laci (Rp)"
              name="closingCash"
              min={0}
            />
            <Field
              label="Catatan penutupan"
              name="note"
              type="textarea"
              required={false}
            />
          </>
        )}
      </Form>
    </Modal>
  );
}
