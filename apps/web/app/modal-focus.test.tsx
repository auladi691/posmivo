// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Modal } from './components';
import { FeedbackProvider } from './feedback';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };

// QA-D07: the checkout trigger disables itself while the quote loads, so focus falls to <body>
// before the dialog mounts. Closing the dialog must still return focus to the trigger.
function Harness() {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <FeedbackProvider>
      <button
        type="button"
        disabled={busy}
        onClick={(event) => {
          setBusy(true);
          // Browsers move focus off a control the moment it becomes disabled.
          event.currentTarget.blur();
          setTimeout(() => {
            setOpen(true);
            setBusy(false);
          }, 0);
        }}
      >
        Periksa & bayar
      </button>
      {open && (
        <Modal title="Terima pembayaran" subtitle="Meja 3 · Rp33.000" onClose={() => setOpen(false)}>
          <button type="button" onClick={() => setOpen(false)}>Tutup</button>
        </Modal>
      )}
    </FeedbackProvider>
  );
}

it('returns focus to a trigger that was disabled while the dialog loaded', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(<Harness />));
  const trigger = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Periksa & bayar')!;
  trigger.focus();
  await act(async () => trigger.click());
  expect(document.activeElement).toBe(document.body);
  await act(async () => new Promise((r) => setTimeout(r, 10)));
  const dialog = container.querySelector('dialog')!;
  const description = document.getElementById(dialog.getAttribute('aria-describedby') ?? '');
  expect(description?.textContent).toBe('Meja 3 · Rp33.000');
  const close = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tutup')!;
  await act(async () => close.click());
  await act(async () => new Promise<void>((r) => requestAnimationFrame(() => r())));
  expect(document.activeElement).toBe(trigger);
  await act(async () => root.unmount());
});
