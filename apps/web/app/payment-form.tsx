'use client';
import { useState } from 'react';
import { CurrencyField, Field } from './components';
import { Notice } from './feedback';
import { PaymentReceiptActions } from './direct-print';
import { paymentGroups } from './payment-receipts';
import { type Row, rupiah } from './lib';
import {
  type PaymentAccount,
  paymentLabels,
  paymentSourceLabel,
} from './payment-options';
import { Button } from '@/components/design-system/button';

export type SplitBillMode = 'full' | 'item' | 'equal' | 'amount';

export type SplitBillItemOption = {
  id: string;
  name: string;
  quantity: number;
  paidQuantity?: number;
  unitPrice: number;
  note?: string;
};

export type ExistingOrderPayment = {
  id: string;
  method: string;
  amount: number | string;
  provider_name?: string;
  split_mode?: string;
  split_note?: string;
  paid_at?: string;
  idempotency_key?: string;
};

export function computeSplitItemAmount(
  items: ReadonlyArray<SplitBillItemOption>,
  selectedQuantities: Record<string, number>,
  remainingTotal: number,
): {
  unpaidSubtotal: number;
  selectedSubtotal: number;
  amountToPay: number;
  isFinalItemSplit: boolean;
} {
  if (remainingTotal <= 0) {
    return {
      unpaidSubtotal: 0,
      selectedSubtotal: 0,
      amountToPay: 0,
      isFinalItemSplit: false,
    };
  }
  let unpaidSubtotal = 0;
  let selectedSubtotal = 0;
  for (const item of items) {
    const remQty = Math.max(
      0,
      Number(item.quantity) - Number(item.paidQuantity ?? 0),
    );
    unpaidSubtotal += remQty * Number(item.unitPrice);
    const chosen = Math.max(
      0,
      Math.min(remQty, Math.floor(Number(selectedQuantities[item.id] ?? 0))),
    );
    selectedSubtotal += chosen * Number(item.unitPrice);
  }
  if (selectedSubtotal <= 0 || unpaidSubtotal <= 0) {
    return {
      unpaidSubtotal,
      selectedSubtotal: 0,
      amountToPay: 0,
      isFinalItemSplit: false,
    };
  }
  const isFinalItemSplit = selectedSubtotal >= unpaidSubtotal;
  const amountToPay = isFinalItemSplit
    ? remainingTotal
    : Math.min(
        remainingTotal - 1,
        Math.max(
          1,
          Math.round((selectedSubtotal / unpaidSubtotal) * remainingTotal),
        ),
      );
  return {
    unpaidSubtotal,
    selectedSubtotal,
    amountToPay,
    isFinalItemSplit,
  };
}

export function PaymentForm({
  total,
  paidTotal = 0,
  allowSplit = false,
  allowMixed = true,
  splitItems = [],
  existingPayments = [],
  orderId,
  qrisLabel = 'QRIS utama',
  qrisUrl,
  accounts = [],
  hasCash,
  hasQris,
  offline = false,
  fullOnly = false,
  pay,
  busy,
}: {
  total: number;
  paidTotal?: number;
  allowSplit?: boolean;
  allowMixed?: boolean;
  splitItems?: SplitBillItemOption[];
  existingPayments?: ExistingOrderPayment[];
  orderId?: string;
  qrisLabel?: string;
  qrisUrl: string;
  accounts?: PaymentAccount[];
  hasCash: boolean;
  hasQris: boolean;
  offline?: boolean;
  fullOnly?: boolean;
  pay: (data: Row) => Promise<void>;
  busy: boolean;
}) {
  const remainingTotal = Math.max(0, total - paidTotal);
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
  const [splitMode, setSplitMode] = useState<SplitBillMode>('full');
  const [splitCount, setSplitCount] = useState(2);
  const [customSplitAmount, setCustomSplitAmount] = useState(
    Math.max(1, Math.floor(remainingTotal / 2)),
  );
  const [selectedItemQty, setSelectedItemQty] = useState<
    Record<string, number>
  >({});
  const [splitNote, setSplitNote] = useState('');
  const [method, setMethod] = useState(methods[0] ?? 'cash');
  const [mixed, setMixed] = useState(false);
  const [cashAmount, setCashAmount] = useState(0);
  const [tendered, setTendered] = useState(remainingTotal);
  const [accountId, setAccountId] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [failedImage, setFailedImage] = useState('');
  const [reference, setReference] = useState('');

  const unpaidItems = splitItems.filter(
    (item) => Number(item.quantity) - Number(item.paidQuantity ?? 0) > 0,
  );
  const itemSplitCalc = computeSplitItemAmount(
    unpaidItems,
    selectedItemQty,
    remainingTotal,
  );

  const equalShare = Math.max(
    1,
    Math.min(
      remainingTotal,
      Math.floor(remainingTotal / Math.max(2, splitCount)),
    ),
  );

  const targetTotal =
    splitMode === 'full'
      ? remainingTotal
      : splitMode === 'item'
        ? itemSplitCalc.amountToPay
        : splitMode === 'equal'
          ? equalShare
          : customSplitAmount;

  const options = method === 'qris_static' ? qris : edc;
  const selected = options.find((a) => a.id === accountId) ?? options[0];
  const noncashAmount = mixed ? targetTotal - cashAmount : targetTotal;
  const cashDue = method === 'cash' ? targetTotal : mixed ? cashAmount : 0;
  const invalidImage =
    method === 'qris_static' &&
    (!selected?.imageUrl || failedImage === selected.imageUrl);
  const invalidSplit = mixed && (offline || cashAmount <= 0 || cashAmount >= targetTotal);
  const invalidSplitBill =
    (targetTotal <= 0 && !(total === 0 && method === 'cash' && splitMode === 'full')) ||
    targetTotal > remainingTotal ||
    (splitMode === 'item' && itemSplitCalc.selectedSubtotal <= 0);
  const invalid =
    !methods.includes(method) ||
    invalidSplitBill ||
    invalidImage ||
    invalidSplit ||
    (fullOnly && splitMode !== 'full') ||
    (offline && method === 'edc' && !reference.trim()) ||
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

  function syncTargetTendered(nextTarget: number) {
    setMixed(false);
    setCashAmount(0);
    setTendered(nextTarget);
    resetConfirmation();
  }

  function changeSplitMode(nextMode: SplitBillMode) {
    setSplitMode(nextMode);
    if (nextMode === 'full') {
      syncTargetTendered(remainingTotal);
    } else if (nextMode === 'equal') {
      syncTargetTendered(
        Math.max(1, Math.floor(remainingTotal / Math.max(2, splitCount))),
      );
    } else if (nextMode === 'amount') {
      const half = Math.max(1, Math.floor(remainingTotal / 2));
      setCustomSplitAmount(half);
      syncTargetTendered(half);
    } else if (nextMode === 'item') {
      const calc = computeSplitItemAmount(
        unpaidItems,
        selectedItemQty,
        remainingTotal,
      );
      syncTargetTendered(calc.amountToPay);
    }
  }

  function updateItemSplitQty(itemId: string, maxQty: number, nextQty: number) {
    const clamped = Math.max(0, Math.min(maxQty, Math.floor(nextQty)));
    const nextMap = { ...selectedItemQty, [itemId]: clamped };
    setSelectedItemQty(nextMap);
    const calc = computeSplitItemAmount(unpaidItems, nextMap, remainingTotal);
    syncTargetTendered(calc.amountToPay);
  }

  return (
    <form
      className="paymentForm"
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
        const chosenSplitItems =
          splitMode === 'item'
            ? unpaidItems
                .map((item) => ({
                  orderItemId: item.id,
                  quantity: Math.max(
                    0,
                    Math.min(
                      Number(item.quantity) - Number(item.paidQuantity ?? 0),
                      Math.floor(Number(selectedItemQty[item.id] ?? 0)),
                    ),
                  ),
                }))
                .filter((item) => item.quantity > 0)
            : undefined;
        const splitPayload =
          splitMode !== 'full' || paidTotal > 0
            ? {
                splitMode,
                splitAmount: targetTotal,
                ...(splitMode === 'equal' ? { splitCount } : {}),
                ...(splitNote.trim() ? { splitNote: splitNote.trim() } : {}),
                ...(chosenSplitItems ? { splitItems: chosenSplitItems } : {}),
              }
            : {};
        void pay({
          method: mixed ? 'mixed' : method,
          tendered: method === 'cash' || mixed ? tendered : targetTotal,
          confirmed: confirmed ? 'on' : '',
          reference,
          payments: parts,
          ...splitPayload,
        });
      }}
    >
      <fieldset disabled={busy} className="paymentFields">
        <div className="paymentFormBody">
          {fullOnly && splitMode !== 'full' && (
            <Notice>
              <p>Pembayaran sebagian di web memerlukan koneksi.</p>
              <Button variant="outline" type="button" onClick={() => changeSplitMode('full')}>
                Beralih ke pembayaran penuh
              </Button>
            </Notice>
          )}
          {(allowSplit || paidTotal > 0) && !fullOnly && (
            <div className="splitBillPanel">
              {existingPayments.length > 0 && (
                <details className="splitPaymentHistory">
                  <summary className="splitSectionLabel">
                    Riwayat pembayaran sebagian ({existingPayments.length})
                  </summary>
                  <ul>
                    {paymentGroups(existingPayments).map((group, idx) => {
                      const payment = group[0]!;
                      return (
                        <li key={payment.id || idx}>
                          <span>
                            Pembayaran #{idx + 1} ·{' '}
                            {paymentSourceLabel(
                              group.length > 1 ? 'mixed' : payment.method,
                              group.length > 1 ? '' : payment.provider_name,
                            )}
                            {payment.split_note
                              ? ` (${payment.split_note})`
                              : ''}
                          </span>
                          <strong>
                            {rupiah(
                              group.reduce((s, p) => s + Number(p.amount), 0),
                            )}
                          </strong>
                          {orderId && (
                            <PaymentReceiptActions
                              orderId={orderId}
                              paymentId={payment.id}
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}

              {remainingTotal > 1 && (
                <div
                  className="splitModeSelector"
                  role="radiogroup"
                  aria-label="Cara pembayaran tagihan"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={splitMode === 'full'}
                    className={splitMode === 'full' ? 'selected' : ''}
                    onClick={() => changeSplitMode('full')}
                  >
                    {paidTotal > 0 ? 'Lunasi sisa' : 'Bayar penuh'}
                  </button>
                  {unpaidItems.length > 0 && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={splitMode === 'item'}
                      className={splitMode === 'item' ? 'selected' : ''}
                      onClick={() => changeSplitMode('item')}
                    >
                      Per item
                    </button>
                  )}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={splitMode === 'equal'}
                    className={splitMode === 'equal' ? 'selected' : ''}
                    onClick={() => changeSplitMode('equal')}
                  >
                    Bagi rata
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={splitMode === 'amount'}
                    className={splitMode === 'amount' ? 'selected' : ''}
                    onClick={() => changeSplitMode('amount')}
                  >
                    Per nominal
                  </button>
                </div>
              )}

              {splitMode === 'item' && (
                <div className="splitItemPicker">
                  <div className="splitItemHeader">
                    <span>Pilih item yang dibayar pada giliran ini</span>
                    <button
                      type="button"
                      className="splitQuickBtn"
                      onClick={() => {
                        const allMap: Record<string, number> = {};
                        for (const item of unpaidItems) {
                          allMap[item.id] = Math.max(
                            0,
                            Number(item.quantity) -
                              Number(item.paidQuantity ?? 0),
                          );
                        }
                        setSelectedItemQty(allMap);
                        const calc = computeSplitItemAmount(
                          unpaidItems,
                          allMap,
                          remainingTotal,
                        );
                        syncTargetTendered(calc.amountToPay);
                      }}
                    >
                      Pilih semua sisa
                    </button>
                  </div>
                  <div className="splitItemList">
                    {unpaidItems.map((item) => {
                      const remQty = Math.max(
                        0,
                        Number(item.quantity) - Number(item.paidQuantity ?? 0),
                      );
                      const chosen = Math.max(
                        0,
                        Math.min(
                          remQty,
                          Math.floor(Number(selectedItemQty[item.id] ?? 0)),
                        ),
                      );
                      return (
                        <div key={item.id} className="splitItemRow">
                          <div className="splitItemInfo">
                            <strong>{item.name}</strong>
                            <small>
                              {rupiah(item.unitPrice)} / porsi · Tersisa{' '}
                              {remQty}
                              {item.note ? ` · ${item.note}` : ''}
                            </small>
                          </div>
                          <div className="qty">
                            <button
                              type="button"
                              aria-label={`Kurangi porsi bayar ${item.name}`}
                              disabled={chosen <= 0}
                              onClick={() =>
                                updateItemSplitQty(item.id, remQty, chosen - 1)
                              }
                            >
                              -
                            </button>
                            <span>
                              {chosen} / {remQty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah porsi bayar ${item.name}`}
                              disabled={chosen >= remQty}
                              onClick={() =>
                                updateItemSplitQty(item.id, remQty, chosen + 1)
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {itemSplitCalc.selectedSubtotal <= 0 ? (
                    <small className="fieldError">
                      Pilih minimal 1 item untuk menghitung porsi pembayaran.
                    </small>
                  ) : (
                    <p className="footnote">
                      Porsi item terpilih sudah menghitung diskon, pajak, dan
                      layanan secara proporsional:{' '}
                      <strong>{rupiah(itemSplitCalc.amountToPay)}</strong>.
                    </p>
                  )}
                </div>
              )}

              {splitMode === 'equal' && (
                <div className="splitEqualPicker">
                  <span>Bagi sisa tagihan untuk berapa orang?</span>
                  <div
                    className="splitCountPills"
                    role="group"
                    aria-label="Jumlah orang"
                  >
                    {[2, 3, 4, 5, 6].map((count) => (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={splitCount === count}
                        className={splitCount === count ? 'selected' : ''}
                        onClick={() => {
                          setSplitCount(count);
                          syncTargetTendered(
                            Math.max(1, Math.floor(remainingTotal / count)),
                          );
                        }}
                      >
                        {count} orang
                      </button>
                    ))}
                  </div>
                  <p className="footnote">
                    Porsi pembayaran ini: <strong>{rupiah(equalShare)}</strong>{' '}
                    · Sisa setelah pembayaran ini:{' '}
                    <strong>
                      {rupiah(Math.max(0, remainingTotal - equalShare))}
                    </strong>
                    .
                  </p>
                  <p className="footnote">Pembayaran bagi rata mengurangi saldo tanpa menandai item tertentu sebagai dibayar.</p>
                </div>
              )}

              {splitMode === 'amount' && (
                <div className="splitAmountPicker">
                  <CurrencyField
                    label="Nominal yang dibayar sekarang (Rp)"
                    name="splitCustomAmount"
                    min={1}
                    value={customSplitAmount}
                    onChange={(value) => {
                      const nextVal = Math.max(
                        0,
                        Math.min(remainingTotal, Number(value || 0)),
                      );
                      setCustomSplitAmount(nextVal);
                      syncTargetTendered(nextVal);
                    }}
                  />
                  <div className="splitQuickActions">
                    <button
                      type="button"
                      className="splitQuickBtn"
                      onClick={() => {
                        const half = Math.max(
                          1,
                          Math.floor(remainingTotal / 2),
                        );
                        setCustomSplitAmount(half);
                        syncTargetTendered(half);
                      }}
                    >
                      50% sisa (
                      {rupiah(Math.max(1, Math.floor(remainingTotal / 2)))})
                    </button>
                    <button
                      type="button"
                      className="splitQuickBtn"
                      onClick={() => {
                        setCustomSplitAmount(remainingTotal);
                        syncTargetTendered(remainingTotal);
                      }}
                    >
                      Seluruh sisa ({rupiah(remainingTotal)})
                    </button>
                  </div>
                </div>
              )}

              {splitMode !== 'full' && (
                <Field
                  label="Catatan pembagian (opsional)"
                  name="splitNote"
                  required={false}
                  maxLength={120}
                  placeholder="Contoh: Pelanggan A / Kursi 1"
                  value={splitNote}
                  onChange={setSplitNote}
                />
              )}
            </div>
          )}

          <Field
            label="Metode pembayaran"
            name="method"
            value={method}
            options={methods.map((value) => ({
              value,
              label: paymentLabels[value]!,
            }))}
            onChange={(value) => {
              if (value === method) return;
              setMethod(value);
              setAccountId('');
              setMixed(false);
              setTendered(targetTotal);
              resetConfirmation();
            }}
          />
          {hasQris && qris.length === 0 && (
            <p className="footnote">
              QRIS statis belum muncul karena gambar QRIS outlet belum diunggah di Pengaturan.
            </p>
          )}
          {method !== 'cash' && (
            <>
              <Field
                label={method === 'edc' ? 'Mesin EDC' : 'QRIS tujuan'}
                name="paymentAccount"
                value={selected?.id ?? ''}
                required={false}
                options={options.map((a) => ({
                  value: a.id,
                  label: paymentSourceLabel(a.method, a.label),
                }))}
                onChange={(value) => {
                  setAccountId(value);
                  resetConfirmation();
                }}
              />
              {allowMixed && hasCash && targetTotal > 1 && (!offline || mixed) && (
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
                        setTendered(targetTotal);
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
                  {offline
                    ? 'Pembayaran campuran memerlukan koneksi. Hapus porsi tunai untuk lanjut.'
                    : 'Porsi tunai harus lebih dari nol dan kurang dari total tagihan.'}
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
                      Gambar QRIS tidak dapat dimuat. Pilih QRIS lain atau
                      metode pembayaran lain.
                    </Notice>
                  ) : (
                    <img
                      className="qris"
                      src={selected?.imageUrl}
                      alt={`QRIS ${selected?.label}`}
                      width={220}
                      height={220}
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
                    ? 'Proses pembayaran di mesin EDC. Kasir mencatat hasil yang kamu konfirmasi.'
                    : 'QRIS statis tidak mengisi nominal otomatis. Pastikan dana dengan nominal yang sesuai sudah masuk.'}
                </small>
              </div>
              <details className="paymentReference" open={offline && method === 'edc' ? true : undefined}>
                <summary>{offline && method === 'edc' ? 'Nomor referensi EDC wajib' : 'Tambahkan nomor referensi'}</summary>
                <Field
                  key={`${method}:${selected?.id}`}
                  label={offline && method === 'edc' ? 'Nomor referensi mesin EDC' : 'Nomor referensi (opsional)'}
                  name="reference"
                  required={offline && method === 'edc'}
                  maxLength={120}
                  value={reference}
                  onChange={setReference}
                />
              </details>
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
        </div>
        <div className="paymentFormFooter">
          <div className="paymentDue" aria-live="polite">
            <span>Dibayar sekarang</span>
            <strong>{rupiah(targetTotal)}</strong>
          </div>
          <Button fullWidth type="submit" disabled={busy || invalid}>
            {busy
              ? 'Mencatat pembayaran…'
              : splitMode !== 'full' && targetTotal < remainingTotal
                ? 'Catat pembayaran sebagian'
                : paidTotal > 0
                  ? 'Lunasi sisa tagihan'
                  : 'Catat pembayaran'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
