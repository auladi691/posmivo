// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShiftStatusPill } from './shift-control';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('ShiftStatusPill', () => {
  it('menampilkan Buka shift saat tidak ada shift aktif dan memanggil onAction saat diklik', () => {
    const onAction = vi.fn();
    act(() => {
      root.render(<ShiftStatusPill activeShift={null} canManage onAction={onAction} />);
    });

    const button = container.querySelector('button');
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('Buka shift');

    act(() => {
      button?.click();
    });
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('menampilkan Tutup shift saat ada shift aktif dan memanggil onAction saat diklik', () => {
    const onAction = vi.fn();
    act(() => {
      root.render(
        <ShiftStatusPill
          activeShift={{
            id: 'shift-1',
            openingCash: 150000,
            openedAt: '2026-11-13T08:00:00.000Z',
          }}
          canManage
          onAction={onAction}
        />,
      );
    });

    const button = container.querySelector('button');
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('Tutup shift');

    act(() => {
      button?.click();
    });
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('bersifat non-interaktif saat pengguna tidak punya izin mengelola shift', () => {
    const onAction = vi.fn();
    act(() => {
      root.render(<ShiftStatusPill activeShift={null} canManage={false} onAction={onAction} />);
    });

    expect(container.querySelector('button')).toBeNull();
    expect(container.textContent).toContain('Buka shift');
  });
});
