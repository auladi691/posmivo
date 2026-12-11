// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CurrencyField } from './components';
import {
  currencyError,
  formatRupiahInput,
  normalizeRupiahInput,
} from './currency-input';

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});
const input = () =>
  container.querySelector<HTMLInputElement>('input[type=text]')!;
async function type(value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )!.set!.call(input(), value);
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function render(props = {}) {
  await act(async () =>
    root.render(
      <form>
        <CurrencyField label="Nominal" name="amount" {...props} />
      </form>,
    ),
  );
}
const submitted = () =>
  new FormData(container.querySelector('form')!).get('amount');
async function isValid() {
  let valid = false;
  await act(async () => {
    valid = input().checkValidity();
  });
  return valid;
}

describe('input rupiah', () => {
  it('membedakan format database dan format tampilan tanpa mengalikan nominal', () => {
    expect(formatRupiahInput('31400.00')).toBe('31.400,00');
    expect(normalizeRupiahInput('31.400,00')).toBe('31400.00');
    expect(formatRupiahInput('12.3456')).toBe('12,3456');
    expect(normalizeRupiahInput('12abc34')).toBeNull();
    expect(normalizeRupiahInput('-12500')).toBeNull();
  });
  it('menampilkan titik dan mengirim angka mentah, termasuk setelah menghapus semua digit', async () => {
    await render();
    await type('25000');
    expect(input().value).toBe('25.000');
    expect(input().inputMode).toBe('numeric');
    expect(submitted()).toBe('25000');
    await type('');
    expect(submitted()).toBe('');
    expect(await isValid()).toBe(false);
  });
  it('mempertahankan biaya pecahan dan melarang pecahan pada uang tunai', async () => {
    await render({ value: '12.3456', fractionDigits: 4 });
    expect(input().value).toBe('12,3456');
    expect(submitted()).toBe('12.3456');
    expect(await isValid()).toBe(true);
    expect(currencyError('12.5', 0, 0)).toContain('tanpa desimal');
  });
  it('memblokir nominal kurang, input tidak valid, dan batas server dengan pesan inline', async () => {
    await render({ min: 25000 });
    await type('20000');
    expect(await isValid()).toBe(false);
    expect(input().validationMessage).toContain('25.000');
    await type('30000');
    expect(await isValid()).toBe(true);
    await type('1e5');
    expect(input().value).toBe('1e5');
    expect(await isValid()).toBe(false);
    expect(currencyError('100000001', 0, 0)).toContain('terlalu besar');
  });
  it('menjaga posisi kursor saat menyunting angka di tengah', async () => {
    await render();
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!.call(input(), '125000');
      input().setSelectionRange(2, 2);
      input().dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(input().value).toBe('125.000');
    expect(input().selectionStart).toBe(2);
  });
});
