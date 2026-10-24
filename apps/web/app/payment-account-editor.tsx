'use client';
import { useState } from 'react';
import { Field } from './components';
import type { PaymentAccount } from './payment-options';

export function PaymentAccountEditor({
  initial,
  primaryLabel,
}: {
  initial: PaymentAccount[];
  primaryLabel: string;
}) {
  const [accounts, setAccounts] = useState(initial);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState('');
  function update(id: string, change: Partial<PaymentAccount>) {
    setAccounts((previous) =>
      previous.map((account) =>
        account.id === id ? { ...account, ...change } : account,
      ),
    );
  }
  async function upload(id: string, file: File) {
    setError('');
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError('Pilih gambar PNG, JPG, atau WebP maksimal 5 MB.');
      return;
    }
    setUploading(id);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext('2d');
      if (!context)
        throw new Error('Gambar tidak dapat diproses. Coba berkas lain.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL('image/png');
      if (result.length > 500_000)
        throw new Error(
          'Gambar masih terlalu besar. Gunakan potongan QRIS yang lebih kecil dan jelas.',
        );
      update(id, { imageUrl: result });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Gambar tidak dapat dibaca.',
      );
    } finally {
      URL.revokeObjectURL(url);
      setUploading('');
    }
  }
  return (
    <fieldset className="tableSettingsFields">
      <legend>Pilihan QRIS & EDC</legend>
      <p className="footnote">
        Tambahkan QRIS merchant lain atau mesin EDC. Kasir memilih tujuan
        pembayaran dan memeriksa hasilnya secara manual. Maksimal 8 pilihan
        tambahan.
      </p>
      <input
        type="hidden"
        name="paymentAccounts"
        value={JSON.stringify(accounts)}
      />
      {!accounts.length && (
        <p className="muted">
          Belum ada pilihan tambahan. {primaryLabel} di atas tetap dapat
          digunakan.
        </p>
      )}
      {accounts.map((account, index) => (
        <fieldset key={account.id} className="paymentAccountRow">
          <legend>Pilihan {index + 1}</legend>
          <div className="two">
            <Field
              label="Jenis pembayaran"
              name={`paymentType-${account.id}`}
              value={account.method}
              options={[
                { value: 'qris_static', label: 'QRIS' },
                { value: 'edc', label: 'EDC' },
              ]}
              onChange={(method) =>
                update(account.id, {
                  method: method as PaymentAccount['method'],
                  imageUrl: '',
                })
              }
            />
            <Field
              label="Nama tujuan"
              name={`paymentName-${account.id}`}
              value={account.label}
              maxLength={60}
              onChange={(label) => update(account.id, { label })}
            />
          </div>
          {account.method === 'qris_static' && (
            <>
              {account.imageUrl && (
                <img
                  className="paymentAccountPreview"
                  src={account.imageUrl}
                  alt={`Pratinjau ${account.label || 'QRIS'}`}
                  referrerPolicy="no-referrer"
                />
              )}
              <label className="field">
                <span>
                  {account.imageUrl ? 'Ganti gambar QRIS' : 'Gambar QRIS resmi'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required={!account.imageUrl}
                  disabled={Boolean(uploading)}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void upload(account.id, file);
                  }}
                />
              </label>
            </>
          )}
          <button
            type="button"
            disabled={Boolean(uploading)}
            onClick={() =>
              setAccounts((previous) =>
                previous.filter((a) => a.id !== account.id),
              )
            }
          >
            Hapus pilihan {index + 1}
          </button>
        </fieldset>
      ))}
      {error && (
        <p role="alert" className="fieldError">
          {error}
        </p>
      )}
      {uploading && <p role="status">Memproses gambar QRIS…</p>}
      <button
        type="button"
        disabled={accounts.length >= 8 || Boolean(uploading)}
        onClick={() => {
          setAccounts((previous) => [
            ...previous,
            { id: crypto.randomUUID(), label: '', method: 'edc', imageUrl: '' },
          ]);
        }}
      >
        Tambah pilihan pembayaran
      </button>
      <p className="footnote">
        Klik Simpan pengaturan kedai untuk menerapkan perubahan. Menghapus
        pilihan tidak mengubah struk transaksi lama.
      </p>
    </fieldset>
  );
}
