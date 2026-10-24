'use client';
import { useId, useState } from 'react';
import { Modal } from './components';

type ActiveTable = {
  id: string;
  table_number: string;
  guest_count: number;
  customer_name?: string;
};

export function DineInPicker({
  tableNumber,
  guestCount,
  activeTables,
  tableError,
  tableCount,
  onReloadTables,
  disabled,
  onTableChange,
  onGuestChange,
}: {
  tableNumber: string;
  guestCount: number;
  activeTables?: ActiveTable[];
  tableError?: string;
  tableCount: number;
  onReloadTables: () => void;
  disabled: boolean;
  onTableChange: (
    table: string,
    existingGuests?: number,
    existingCustomerName?: string,
  ) => void;
  onGuestChange: (guests: number) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState<'table' | 'guests' | null>(null);
  const [guestDraft, setGuestDraft] = useState('1');
  const [validation, setValidation] = useState('');
  const tableNumbers = Array.from({ length: tableCount }, (_, index) =>
    String(index + 1),
  );
  const otherActiveTables =
    activeTables?.filter(
      (table) => !tableNumbers.includes(table.table_number),
    ) ?? [];

  function chooseTable(name: string) {
    const table = name.trim();
    const existing = activeTables?.find(
      (order) => order.table_number === table,
    );
    onTableChange(
      table,
      table !== tableNumber ? existing?.guest_count : undefined,
      table !== tableNumber ? existing?.customer_name : undefined,
    );
    setOpen(null);
  }

  return (
    <>
      <div className="orderContext" aria-label="Meja dan tamu">
        <button
          type="button"
          className="orderContextTrigger"
          aria-haspopup="dialog"
          aria-label={tableNumber ? `Ubah meja: ${tableNumber}` : 'Pilih meja'}
          title={tableNumber ? `Meja ${tableNumber}` : undefined}
          disabled={disabled}
          onClick={() => setOpen('table')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16v9H4V5Zm2 9v6m12-6v6M6 17h12" />
          </svg>
          <span>{tableNumber ? `Meja ${tableNumber}` : 'Pilih meja'}</span>
          <svg
            className="contextChevron"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="m8 10 4 4 4-4" />
          </svg>
        </button>
        <button
          type="button"
          className="orderContextTrigger"
          aria-haspopup="dialog"
          aria-label={`Ubah jumlah tamu: ${guestCount} tamu`}
          disabled={disabled}
          onClick={() => {
            setGuestDraft(String(guestCount));
            setValidation('');
            setOpen('guests');
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-16a4 4 0 0 1 0 7m3 9v-2a5 5 0 0 0-3-4.6" />
          </svg>
          <span>{guestCount} tamu</span>
          <svg
            className="contextChevron"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="m8 10 4 4 4-4" />
          </svg>
        </button>
      </div>
      {open === 'table' && (
        <Modal title="Pilih meja" onClose={() => setOpen(null)}>
          <div className="tablePicker">
            <p className="pickerHint">
              Sentuh nomor meja. Pilihan dengan tagihan aktif akan menambahkan
              pesanan ke tagihan yang sama.
            </p>
            {tableError ? (
              <div role="status" className="pickerHint">
                <p>
                  Daftar tagihan belum dapat dimuat. Muat ulang sebelum memilih
                  meja.
                </p>
                <button type="button" onClick={onReloadTables}>
                  Muat ulang meja
                </button>
              </div>
            ) : !activeTables ? (
              <p role="status" className="pickerHint">
                Memuat tagihan meja…
              </p>
            ) : null}
            <div
              className="tableChoiceGrid numberedTables"
              aria-label="Pilihan nomor meja"
            >
              {tableNumbers.map((number) => {
                const order = activeTables?.find(
                  (table) => table.table_number === number,
                );
                return (
                  <button
                    type="button"
                    key={number}
                    className={`tableChoice ${order ? 'hasTableOrder' : ''}`}
                    aria-label={
                      order
                        ? `Meja ${number}, tagihan aktif, ${order.guest_count} tamu`
                        : `Meja ${number}`
                    }
                    aria-pressed={tableNumber === number}
                    disabled={!activeTables || !!tableError}
                    onClick={() => chooseTable(number)}
                  >
                    <small>Meja</small>
                    <strong>{number}</strong>
                    {order && !tableError && (
                      <small>Tagihan aktif · {order.guest_count} tamu</small>
                    )}
                  </button>
                );
              })}
            </div>
            {otherActiveTables.length > 0 && (
              <section aria-labelledby={`${id}-other`}>
                <h3 id={`${id}-other`}>Tagihan di luar daftar meja</h3>
                <p className="pickerHint">
                  Tagihan ini tetap dapat dilanjutkan sampai selesai.
                </p>
                <div className="tableChoiceGrid">
                  {otherActiveTables.map((table) => (
                    <button
                      type="button"
                      key={table.id}
                      className="tableChoice"
                      aria-pressed={tableNumber === table.table_number}
                      disabled={!!tableError}
                      onClick={() => chooseTable(table.table_number)}
                    >
                      <strong>Meja {table.table_number}</strong>
                      <small>Tagihan aktif · {table.guest_count} tamu</small>
                    </button>
                  ))}
                </div>
              </section>
            )}
            <div className="pickerActions">
              <button type="button" onClick={() => setOpen(null)}>
                Batal
              </button>
            </div>
          </div>
        </Modal>
      )}
      {open === 'guests' && (
        <Modal title="Jumlah tamu" onClose={() => setOpen(null)}>
          <form
            className="guestPicker"
            onSubmit={(event) => {
              event.preventDefault();
              onGuestChange(Number(guestDraft));
              setOpen(null);
            }}
          >
            <p className="pickerHint">
              Total tamu
              {tableNumber ? ` di Meja ${tableNumber}` : ' untuk pesanan ini'}.
            </p>
            <label className="guestCountLabel" htmlFor={`${id}-guests`}>
              Jumlah tamu
            </label>
            <div className="guestStepper">
              <button
                type="button"
                aria-label="Kurangi jumlah tamu"
                disabled={Number(guestDraft) <= 1}
                onClick={() => {
                  setGuestDraft(String(Math.max(1, Number(guestDraft) - 1)));
                  setValidation('');
                }}
              >
                −
              </button>
              <input
                id={`${id}-guests`}
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                step={1}
                required
                value={guestDraft}
                aria-invalid={validation ? true : undefined}
                aria-describedby={validation ? `${id}-error` : `${id}-range`}
                onChange={(event) => {
                  setGuestDraft(event.target.value);
                  setValidation('');
                }}
                onInvalid={(event) => {
                  event.preventDefault();
                  setValidation('Masukkan jumlah tamu antara 1 dan 99.');
                  event.currentTarget.focus();
                }}
              />
              <button
                type="button"
                aria-label="Tambah jumlah tamu"
                disabled={Number(guestDraft) >= 99}
                onClick={() => {
                  setGuestDraft(
                    String(Math.min(99, (Number(guestDraft) || 0) + 1)),
                  );
                  setValidation('');
                }}
              >
                +
              </button>
            </div>
            {validation && (
              <p id={`${id}-error`} className="fieldError" role="alert">
                {validation}
              </p>
            )}
            <p id={`${id}-range`} className="pickerHint">
              1 sampai 99 tamu.
            </p>
            <div
              className="guestPresets"
              aria-label="Pilihan cepat jumlah tamu"
            >
              {[1, 2, 3, 4, 6, 8].map((count) => (
                <button
                  type="button"
                  key={count}
                  aria-label={`${count} tamu`}
                  aria-pressed={Number(guestDraft) === count}
                  onClick={() => {
                    setGuestDraft(String(count));
                    setValidation('');
                  }}
                >
                  {count}
                </button>
              ))}
            </div>
            <div className="pickerActions">
              <button type="button" onClick={() => setOpen(null)}>
                Batal
              </button>
              <button className="primary" type="submit">
                Simpan jumlah tamu
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
