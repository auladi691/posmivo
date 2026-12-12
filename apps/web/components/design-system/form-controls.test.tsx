// @vitest-environment happy-dom
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { FieldGroup, FileUpload, FormErrorsProvider, FormField, NativeSelect, TextInput } from './form-controls';

it('keeps native refs, labels, constraints, help, and current validation connected', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const ref = createRef<HTMLInputElement>();
  const render = (error?: string) => act(() => root.render(
    <form><FieldGroup legend="Produk"><p id="units">Unit</p>
      <FormField label="Jumlah" hint="Angka bulat" required error={error}>
        <TextInput id="qty" name="qty" ref={ref} type="number" min={1} defaultValue={2} aria-describedby="units" />
      </FormField>
      <FormField label="Satuan"><NativeSelect name="unit"><option value="kg">Kilogram</option></NativeSelect></FormField>
    </FieldGroup></form>,
  ));
  try {
    render('Periksa jumlah');
    expect(host.querySelector('legend')?.textContent).toBe('Produk');
    expect(host.querySelector('label')?.htmlFor).toBe(ref.current?.id);
    expect(ref.current?.min).toBe('1');
    expect(ref.current?.required).toBe(true);
    expect(ref.current?.getAttribute('aria-invalid')).toBe('true');
    expect(ref.current?.getAttribute('aria-describedby')).toBe('units qty-hint qty-error');
    expect(host.querySelector('[role="alert"]')?.id).toBe(ref.current?.getAttribute('aria-errormessage'));
    expect(new FormData(host.querySelector('form')!).get('unit')).toBe('kg');
    render();
    expect(ref.current?.getAttribute('aria-describedby')).toBe('units qty-hint');
    expect(ref.current?.hasAttribute('aria-errormessage')).toBe(false);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('shows server field errors inline, clears them on input, and marks optional fields', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const clear = vi.fn();
  act(() => root.render(
    <FormErrorsProvider value={{ errors: { email: 'Masukkan alamat email yang valid.' }, clear }}>
      <FormField label="Email"><TextInput name="email" defaultValue="rina@" /></FormField>
      <FormField label="Catatan" optional><TextInput name="note" /></FormField>
      <FormField label="Foto"><FileUpload onSelectFile={() => {}} /></FormField>
    </FormErrorsProvider>,
  ));
  try {
    const email = host.querySelector<HTMLInputElement>('input[name="email"]')!;
    expect(email.value).toBe('rina@');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(email.getAttribute('aria-errormessage')!)?.textContent).toBe('Masukkan alamat email yang valid.');
    expect([...host.querySelectorAll('label')].map((l) => l.textContent)).toEqual(['Email', 'Catatan (opsional)', 'Foto']);
    const upload = host.querySelectorAll('label')[2]!;
    expect(document.getElementById(upload.htmlFor)?.tagName).toBe('BUTTON');
    act(() => email.dispatchEvent(new Event('input', { bubbles: true })));
    expect(clear).toHaveBeenCalledWith('email');
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
