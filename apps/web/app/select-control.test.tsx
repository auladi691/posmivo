// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SelectControl } from './select-control';
let container: HTMLDivElement, root: Root;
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
  vi.restoreAllMocks();
});
const options = (
  <>
    <option value="">Pilih</option>
    <option value="cash">Tunai</option>
    <option value="qris">QRIS</option>
    <option value="off" disabled>
      Nonaktif
    </option>
  </>
);
async function open() {
  await act(async () =>
    (container.querySelector('[role="combobox"]') as HTMLButtonElement).click(),
  );
}
async function choose(value: string) {
  await open();
  const option = [
    ...container.querySelectorAll<HTMLButtonElement>('[role="option"]'),
  ].find((e) => e.textContent?.startsWith(value))!;
  await act(async () => option.click());
}
describe('dropdown anchored dengan nilai form native', () => {
  it('mengubah FormData dan mengirim onChange sekali serta event input untuk validasi', async () => {
    const change = vi.fn(),
      input = vi.fn();
    await act(async () =>
      root.render(
        <form onInputCapture={input}>
          <SelectControl name="method" defaultValue="cash" onChange={change}>
            {options}
          </SelectControl>
        </form>,
      ),
    );
    await choose('QRIS');
    expect(new FormData(container.querySelector('form')!).get('method')).toBe(
      'qris',
    );
    expect(change).toHaveBeenCalledOnce();
    expect(input).toHaveBeenCalledOnce();
    expect(container.querySelector('[role="combobox"]')?.textContent).toBe(
      'QRIS',
    );
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });
  it('menghormati controlled value kosong untuk tindakan Cetak', async () => {
    const change = vi.fn();
    await act(async () =>
      root.render(
        <SelectControl value="" onChange={change}>
          {options}
        </SelectControl>,
      ),
    );
    await choose('QRIS');
    expect(change).toHaveBeenCalledOnce();
    expect(container.querySelector('[role="combobox"]')?.textContent).toBe(
      'Pilih',
    );
  });
  it('menjaga required native dan mengembalikan fokus ke pemicu', async () => {
    await act(async () =>
      root.render(
        <form>
          <SelectControl name="x" required defaultValue="">
            {options}
          </SelectControl>
        </form>,
      ),
    );
    await act(async () => {
      expect(container.querySelector('select')?.checkValidity()).toBe(false);
    });
    expect(document.activeElement).toBe(
      container.querySelector('[role="combobox"]'),
    );
    await choose('Tunai');
    expect(container.querySelector('select')?.checkValidity()).toBe(true);
  });
  it('menempel di bawah atau di atas sesuai ruang tersedia', async () => {
    await act(async () =>
      root.render(<SelectControl>{options}</SelectControl>),
    );
    const trigger = container.querySelector('[role="combobox"]')!;
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      left: 50,
      top: 50,
      bottom: 94,
      width: 100,
      right: 150,
      height: 44,
      x: 50,
      y: 50,
      toJSON() {},
    });
    await open();
    expect(
      (container.querySelector('[role="listbox"]') as HTMLElement).style.top,
    ).toBe('100px');
    await act(async () =>
      trigger.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      ),
    );
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      left: 50,
      top: innerHeight - 70,
      bottom: innerHeight - 26,
      width: 100,
      right: 150,
      height: 44,
      x: 50,
      y: innerHeight - 70,
      toJSON() {},
    });
    await open();
    expect(
      (container.querySelector('[role="listbox"]') as HTMLElement).style.bottom,
    ).toBe('76px');
  });
  it('Escape dan klik di luar menutup panel, opsi disabled tidak dapat dipilih', async () => {
    const change = vi.fn();
    await act(async () =>
      root.render(<SelectControl onChange={change}>{options}</SelectControl>),
    );
    await open();
    const disabled = container.querySelector(
      'button[role="option"]:disabled',
    ) as HTMLButtonElement;
    await act(async () => disabled.click());
    expect(change).not.toHaveBeenCalled();
    await act(async () =>
      container
        .querySelector('[role="combobox"]')!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        ),
    );
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    await open();
    await act(async () =>
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true }),
      ),
    );
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });
  it('form reset mengembalikan label dan nilai awal', async () => {
    await act(async () =>
      root.render(
        <form>
          <SelectControl name="x" defaultValue="cash">
            {options}
          </SelectControl>
        </form>,
      ),
    );
    await choose('QRIS');
    await act(async () => container.querySelector('form')!.reset());
    expect(container.querySelector('[role="combobox"]')?.textContent).toBe(
      'Tunai',
    );
    expect(new FormData(container.querySelector('form')!).get('x')).toBe(
      'cash',
    );
  });
});
