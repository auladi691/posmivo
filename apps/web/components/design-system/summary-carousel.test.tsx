// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { SummaryCarousel } from './summary-carousel';

it('only offers navigation when cards overflow, including after their count changes', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        resize = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (count: number) =>
    act(() =>
      root.render(
        <SummaryCarousel
          label="Outlet"
          context="test-count"
          items={Array.from({ length: count }, (_, i) => ({ id: String(i) }))}
          render={(o) => o.id}
        />,
      ),
    );
  try {
    render(2);
    const track = host.querySelector('ul')!;
    Object.defineProperties(track, {
      clientWidth: { get: () => 600 },
      scrollWidth: { get: () => Math.max(600, track.children.length * 250) },
    });
    act(resize);
    expect(host.querySelector('button')).toBeNull();
    render(5);
    expect(host.querySelectorAll('button')).toHaveLength(2);
    render(1);
    expect(host.querySelectorAll('li')).toHaveLength(1);
    expect(host.querySelector('button')).toBeNull();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
