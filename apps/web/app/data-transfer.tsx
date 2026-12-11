'use client';
import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { ActionMenu } from './action-menu';
import { Modal } from './components';
import { api, type Row } from './lib';
import { useFeedback } from './feedback';
import { Button } from '@/components/design-system/button';

export function DataTransfer({
  kind,
  canImport,
  onDone,
  primary = false,
  iconOnly = false,
  icon,
  triggerClassName = '',
  leadingItems,
  children,
}: {
  kind: 'menu' | 'inventory';
  canImport: boolean;
  onDone: () => void;
  primary?: boolean;
  iconOnly?: boolean;
  icon?: React.ReactNode;
  triggerClassName?: string;
  leadingItems?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [preview, setPreview] = useState<Row | null>(null),
    [filename, setFilename] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const file = useRef(''),
    requestKey = useRef('');
  const { notify } = useFeedback();
  const title = kind === 'menu' ? 'menu & resep' : 'bahan persediaan';
  async function choose(selected: File) {
    setPreview(null);
    setError('');
    setFilename(selected.name);
    file.current = '';
    requestKey.current = crypto.randomUUID();
    if (
      !selected.name.toLowerCase().endsWith('.xlsx') ||
      selected.size > 1_000_000
    ) {
      setError('Pilih berkas .xlsx maksimal 1 MB.');
      return;
    }
    setBusy(true);
    try {
      const encoded = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
        r.onerror = () => reject(new Error('Berkas tidak dapat dibaca.'));
        r.readAsDataURL(selected);
      });
      file.current = encoded;
      setPreview(
        await api(`/data-transfer/${kind}/preview`, 'POST', { file: encoded }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!preview || preview.errors?.length || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await api(
        `/data-transfer/${kind}/import`,
        'POST',
        { file: file.current, revision: preview.revision },
        requestKey.current,
      );
      setOpen(false);
      onDone();
      notify(`${result.imported} data berhasil diimpor.`, 'success');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <ActionMenu
        label="Kelola data"
        context={title}
        iconOnly={iconOnly}
        icon={icon}
        triggerClassName={
          triggerClassName || (primary ? 'primary' : '')
        }
      >
        {leadingItems}
        <a href={`/api/data-transfer/${kind}/template`} download>
          Unduh template Excel
        </a>
        <a href={`/api/data-transfer/${kind}/export`} download>
          Ekspor data Excel
        </a>
        {canImport && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setPreview(null);
              setError('');
              setFilename('');
            }}
          >
            Impor Excel
          </button>
        )}
        {children}
      </ActionMenu>
      {open && (
        <Modal
          title={`Impor ${title}`}
          subtitle="Unggah dan tinjau berkas sebelum menyimpan perubahan"
          headerVariant="focused"
          mobileMode="fullscreen"
          dismissibleByBackdrop={false}
          locked={busy}
          onClose={() => {
            if (!busy) setOpen(false);
          }}
        >
          <p className="muted">
            Unggah berkas template yang sudah diisi, lalu periksa pratinjau
            sebelum menyimpan.
          </p>
          <p className="formHint">
            {kind === 'inventory'
              ? 'Impor memperbarui data bahan. Jumlah stok dan tanggal masuk tetap dicatat melalui Stok masuk.'
              : 'SKU yang sama memperbarui menu. Foto dan pilihan tambahan tetap. Sheet Resep yang diisi akan membuat versi resep baru.'}
          </p>
          <label className="field">
            <span>Berkas Excel</span>
            <input
              ref={input}
              type="file"
              accept=".xlsx"
              hidden
              disabled={busy}
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (selected) void choose(selected);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="importFileButton"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <Upload size={18} strokeWidth={1.75} aria-hidden="true" />
              {filename || 'Pilih berkas Excel'}
            </button>
            <small>Maksimal 1 MB, 500 baris per sheet.</small>
          </label>
          {busy && (
            <p role="status">
              {preview ? 'Menyimpan impor…' : 'Memeriksa berkas…'}
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {preview && (
            <section className="importPreview" aria-label="Pratinjau impor">
              <h3>{filename}</h3>
              {preview.destination && <p>Outlet aktif: <strong>{preview.destination.outletName}</strong>. Perubahan {kind === 'menu' ? 'menu dan resep' : 'data bahan'} berlaku untuk semua outlet di {preview.destination.organizationName}.</p>}
              <p>
                {preview.added} data baru · {preview.updated} diperbarui
                {kind === 'menu'
                  ? ` · ${preview.recipes.length} resep diganti`
                  : ''}
              </p>
              {!!preview.errors.length && (
                <div className="error" role="alert">
                  <strong>
                    Perbaiki {preview.errors.length} kesalahan sebelum
                    mengimpor.
                  </strong>
                  <ul>
                    {preview.errors.slice(0, 12).map((s: string) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(preview.errors.join('\n'))}`} download={`Posmivo-${kind}-kesalahan.txt`}>Unduh semua kesalahan</a>
                </div>
              )}
              <div className="tableWrap" data-mobile-layout="cards">
                <table>
                  <thead>
                    <tr>
                      <th>Baris</th>
                      <th>Data</th>
                      <th>Perubahan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((r: Row) => (
                      <tr key={r.line}>
                        <td data-label="Baris">{r.line}</td>
                        <td data-label="Data">
                          <strong>{r.name}</strong>
                          <small className="cellSub">{r.sku}</small>
                          <small className="cellSub">{r.detail}</small>
                        </td>
                        <td data-label="Perubahan">{r.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!!preview.recipes?.length && (
                <details>
                  <summary>
                    Periksa rincian resep ({preview.recipes.length})
                  </summary>
                  {preview.recipes.map((r: Row) => (
                    <section key={r.name}>
                      <strong>{r.name}</strong>
                      <ul>
                        {r.ingredients.map((i: Row) => (
                          <li key={i.name}>
                            {i.name}: {i.quantity} {i.unit} / porsi
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </details>
              )}
            </section>
          )}
          <div className="formFooter dataTransferFooter">
            <Button
              variant="outline"
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={
                busy ||
                !preview ||
                !!preview.errors.length ||
                !preview.rows.length
              }
              onClick={() => void save()}
            >
              Simpan impor
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
