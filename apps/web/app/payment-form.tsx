'use client';
import { useState } from 'react';
import { CurrencyField, Field } from './components';
import { Notice } from './feedback';
import { type Row, rupiah } from './lib';
import { type PaymentAccount, paymentLabels } from './payment-options';

export function PaymentForm({
  total,
  qrisLabel = 'QRIS utama',
  qrisUrl,
  accounts = [],
  hasCash,
  hasQris,
  pay,
  busy,
}: {
  total: number;
  qrisLabel?: string;
  qrisUrl: string;
  accounts?: PaymentAccount[];
  hasCash: boolean;
  hasQris: boolean;
  pay: (data: Row) => Promise<void>;
  busy: boolean;
}) {
  const qris = [
    ...(qrisUrl
      ? [
          {
            id: '',
            label: qrisLabel,
            method: 'qris_static' as const,
            imageUrl: qrisUrl,
          },
        ]
      : []),
    ...accounts.filter((a) => a.method === 'qris_static'),
  ];
  const edc = accounts.filter((a) => a.method === 'edc');
  const canQris = hasQris && qris.length > 0;
  const methods = [
    ...(hasCash ? ['cash'] : []),
    ...(canQris ? ['qris_static'] : []),
    ...(edc.length ? ['edc'] : []),
  ];
  const [method, setMethod] = useState(methods[0] ?? 'cash');
  const [mixed, setMixed] = useState(false);
  const [cashAmount, setCashAmount] = useState(0);
  const [tendered, setTendered] = useState(total);
  const [accountId, setAccountId] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [failedImage, setFailedImage] = useState('');
  const [reference, setReference] = useState('');
  const options = method === 'qris_static' ? qris : edc;
  const selected = options.find((a) => a.id === accountId) ?? options[0];
  const noncashAmount = mixed ? total - cashAmount : total;
  const cashDue = method === 'cash' ? total : mixed ? cashAmount : 0;
  const invalidImage =
    method === 'qris_static' &&
    (!selected?.imageUrl || failedImage === selected.imageUrl);
  const invalidSplit = mixed && (cashAmount <= 0 || cashAmount >= total);
  const invalid =
    !methods.includes(method) ||
    invalidImage ||
    invalidSplit ||
    ((method === 'cash' || mixed) && tendered < cashDue) ||
    (method !== 'cash' && !confirmed);
  if (!methods.length)
    return (
      <Notice>
        Belum ada metode pembayaran yang siap. Minta pemilik mengatur pembayaran
        di Pengaturan.
      </Notice>
    );

  function resetConfirmation() {
    setConfirmed(false);
    setReference('');
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || invalid) return;
        const parts = [
          ...(method === 'cash' || mixed
            ? [{ method: 'cash', amount: cashDue, tendered }]
            : []),
          ...(method !== 'cash'
            ? [
                {
                  method,
                  amount: noncashAmount,
                  tendered: noncashAmount,
                  ...(selected?.id ? { accountId: selected.id } : {}),
                  confirmed,
                  reference,
                },
              ]
            : []),
        ];
        void pay({
          method: mixed ? 'mixed' : method,
          tendered: method === 'cash' || mixed ? tendered : total,
          confirmed: confirmed ? 'on' : '',
          reference,
          payments: parts,
        });
      }}
    >
      <fieldset disabled={busy} className="paymentFields">
        <Field
          label="Metode pembayaran"
          name="method"
          value={method}
          options={methods.map((value) => ({
            value,
            label: paymentLabels[value]!,
          }))}
          onChange={(value) => {
            setMethod(value);
            setAccountId('');
            setMixed(false);
            resetConfirmation();
          }}
        />
        {method !== 'cash' && (
          <>
            <Field
              label={method === 'edc' ? 'Mesin EDC' : 'QRIS tujuan'}
              name="paymentAccount"
              value={selected?.id ?? ''}
              required={false}
              options={options.map((a) => ({ value: a.id, label: a.label }))}
              onChange={(value) => {
                setAccountId(value);
                resetConfirmation();
              }}
            />
            {hasCash && total > 1 && (
              <label className="checkRow">
                <input
                  type="checkbox"
                  checked={mixed}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    setMixed(enabled);
                    if (enabled) {
                      setCashAmount(0);
                      setTendered(0);
                    } else {
                      setTendered(total);
                    }
                    resetConfirmation();
                  }}
                />
                <span>Bayar sebagian dengan tunai</span>
              </label>
            )}
          </>
        )}
        {mixed && (
          <>
            <CurrencyField
              label="Porsi tunai (Rp)"
              name="cashAmount"
              min={1}
              value={cashAmount}
              onChange={(value) => {
                const amount = Number(value);
                setCashAmount(amount);
                setTendered(amount);
                resetConfirmation();
              }}
            />
            {invalidSplit && (
              <p className="fieldError" role="alert">
                Porsi tunai harus lebih dari nol dan kurang dari total tagihan.
              </p>
            )}
            <p className="totalLine" aria-live="polite">
              <span>Sisa melalui {paymentLabels[method]}</span>
              <strong>{rupiah(Math.max(0, noncashAmount))}</strong>
            </p>
          </>
        )}
        {(method === 'cash' || mixed) && (
          <>
            <CurrencyField
              label="Uang tunai diterima (Rp)"
              name="tendered"
              min={cashDue}
              value={tendered}
              onChange={(value) => setTendered(Number(value))}
            />
            <p className="totalLine" aria-live="polite">
              <span>Kembalian tunai</span>
              <strong>{rupiah(Math.max(0, tendered - cashDue))}</strong>
            </p>
          </>
        )}
        {method !== 'cash' && (
          <>
            {method === 'qris_static' && (
              <div className="qrisPaymentPanel">
                {invalidImage ? (
                  <Notice>
                    Gambar QRIS tidak dapat dimuat. Pilih QRIS lain atau metode
                    pembayaran lain.
                  </Notice>
                ) : (
                  <img
                    className="qris"
                    src={selected?.imageUrl}
                    alt={`QRIS ${selected?.label}`}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      setFailedImage(selected!.imageUrl);
                      setConfirmed(false);
                    }}
                  />
                )}
              </div>
            )}
            <div className="qrisAmount" aria-live="polite">
              <span>
                {method === 'edc'
                  ? 'Nominal yang diproses di mesin EDC'
                  : 'Nominal yang dimasukkan pelanggan'}
              </span>
              <strong>{rupiah(Math.max(0, noncashAmount))}</strong>
              <small>
                {method === 'edc'
                  ? 'Proses pembayaran di mesin EDC. Aplikasi hanya mencatat hasil yang Anda konfirmasi.'
                  : 'QRIS statis tidak mengisi nominal otomatis. Periksa dana masuk di aplikasi merchant.'}
              </small>
            </div>
            <Field
              label="Nomor referensi (opsional)"
              name="reference"
              required={false}
              maxLength={120}
              value={reference}
              onChange={setReference}
            />
            <label className="checkRow">
              <input
                type="checkbox"
                checked={confirmed}
                required
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>
                {method === 'edc'
                  ? 'Mesin EDC menampilkan pembayaran berhasil dengan nominal yang sesuai.'
                  : 'Dana dengan nominal yang sesuai sudah masuk di aplikasi merchant.'}
              </span>
            </label>
          </>
        )}
        <button className="primary full" disabled={busy || invalid}>
          {busy ? 'Mencatat pembayaran…' : 'Catat pembayaran'}
        </button>
      </fieldset>
    </form>
  );
}
