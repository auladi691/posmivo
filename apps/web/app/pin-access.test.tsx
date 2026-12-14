// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

const api = vi.fn(async () => ({ ok: true }));
const notify = vi.fn();
vi.mock('./lib', () => ({ api }));
vi.mock('./feedback', () => ({ useFeedback: () => ({ notify }) }));
vi.mock('./store-workspace', () => ({ ErrorLine: () => null }));
vi.mock('./components', () => ({
  Modal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

const { PinEditor } = await import('./pin-access');

// QA-D03: saving a PIN must report success once, not a PIN toast plus the team "saved" toast.
it('saves a confirmed PIN with exactly one success message', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const onDone = vi.fn();
  act(() =>
    root.render(
      <PinEditor member={{ id: 'm1', display_name: 'Rani', has_pin: false }} onDone={onDone} onClose={() => {}} />,
    ),
  );
  const zero = () =>
    act(() => container.querySelector<HTMLButtonElement>('button[aria-label="0"]')!.click());
  for (let i = 0; i < 6; i++) zero();
  await act(async () => {
    for (let i = 0; i < 6; i++) zero();
  });
  expect(api).toHaveBeenCalledExactlyOnceWith('/team/m1/pin', 'PUT', { pin: '000000' });
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone).toHaveBeenCalledWith({ silent: true });
  expect(notify).toHaveBeenCalledTimes(1);
  act(() => root.unmount());
});
