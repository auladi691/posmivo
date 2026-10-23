// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { PinPad } from './pin-pad';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
let dispose: (() => void) | undefined;
afterEach(() => {
  act(() => dispose?.());
  document.body.innerHTML = '';
});
it('submits only after six digits, masks digits, and suppresses repeated submissions', () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  dispose = () => root.unmount();
  const complete = vi.fn();
  act(() => root.render(<PinPad onComplete={complete} />));
  const press = (name: string) =>
    act(() =>
      container
        .querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!
        .click(),
    );
  for (const n of ['7', '4', '3', '8', '1']) press(n);
  expect(complete).not.toHaveBeenCalled();
  press('Hapus angka terakhir');
  press('1');
  press('0');
  expect(complete).toHaveBeenCalledExactlyOnceWith('743810');
  press('0');
  expect(complete).toHaveBeenCalledTimes(1);
  expect(container.textContent).not.toContain('743810');
  act(() => root.render(<PinPad onComplete={complete} resetKey={1} />));
  expect(
    container.querySelector('[role="status"]')?.getAttribute('aria-label'),
  ).toContain('0 dari 6');
});
it('supports physical numeric keys and disables interaction while awaiting server', () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  dispose = () => root.unmount();
  const complete = vi.fn();
  act(() => root.render(<PinPad onComplete={complete} />));
  const group = container.querySelector('[role="group"]')!;
  for (const key of ['1', '2', '3', 'Escape', '4', '5', '6', '7', '8', '9'])
    act(() =>
      group.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })),
    );
  expect(complete).toHaveBeenCalledExactlyOnceWith('456789');
  act(() =>
    root.render(<PinPad onComplete={complete} disabled resetKey={1} />),
  );
  expect(
    [...container.querySelectorAll('button')].every((b) => b.disabled),
  ).toBe(true);
});
