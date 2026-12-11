// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderTypePicker } from './order-type-picker';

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
});
function Example({ allowDelivery = true }: { allowDelivery?: boolean }) {
  const [value, setValue] = useState('');
  return (
    <OrderTypePicker
      value={value}
      onChange={setValue}
      allowDelivery={allowDelivery}
    />
  );
}
describe('compact order type picker', () => {
  it('keeps options closed until requested and updates the selected label and icon', async () => {
    await act(async () => root.render(<Example />));
    const trigger =
      container.querySelector<HTMLButtonElement>('[role="combobox"]')!;
    expect(trigger.textContent).toContain('Pilih jenis pesanan');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    await act(async () => trigger.click());
    const choices = [
      ...container.querySelectorAll<HTMLButtonElement>('[role="option"]'),
    ].filter((button) => !button.disabled);
    expect(choices.map((button) => button.textContent)).toEqual([
      'Makan di sini',
      'Bawa pulang',
      'GoFood',
      'GrabFood',
    ]);
    const icons = choices.map((button) =>
      button.querySelector('svg path')?.getAttribute('d'),
    );
    expect(new Set(icons).size).toBe(4);
    await act(async () => choices[3]!.click());
    expect(trigger.textContent).toContain('GrabFood');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(container.querySelector('select')?.value).toBe('grabfood');
    expect(container.querySelector('select svg')).toBeNull();
  });
  it('preserves the waiter restriction and closes on Escape without changing selection', async () => {
    await act(async () => root.render(<Example allowDelivery={false} />));
    const trigger =
      container.querySelector<HTMLButtonElement>('[role="combobox"]')!;
    await act(async () => trigger.click());
    expect(
      container.querySelector('[role="listbox"]')?.textContent,
    ).not.toMatch(/GrabFood|GoFood/);
    await act(async () =>
      trigger.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      ),
    );
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(container.querySelector('select')?.value).toBe('');
  });
});
