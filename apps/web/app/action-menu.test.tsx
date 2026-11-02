// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { Table } from './components';

describe('table action menus', () => {
  it('keeps a single action direct and moves multiple actions outside the scrolling table; keyboard and click remain usable', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const edit = vi.fn();
    try {
      await act(async () =>
        root.render(
          <Table
            rows={[
              { id: 'one', name: 'Kopi' },
              { id: 'two', name: 'Teh' },
            ]}
            columns={[
              { label: 'Nama', render: (r) => r.name },
              {
                label: 'Tindakan',
                render: (r) =>
                  r.id === 'one' ? (
                    <div className="rowActions">
                      <button onClick={edit}>Edit menu</button>
                      <button>Resep</button>
                    </div>
                  ) : (
                    <button>Detail teh</button>
                  ),
              },
            ]}
          />,
        ),
      );
      expect(host.querySelectorAll('button')).toHaveLength(2);
      expect(host.textContent).not.toContain('Edit menu');
      expect(host.textContent).toContain('Detail teh');
      const trigger = host.querySelector<HTMLButtonElement>(
        '[aria-haspopup="menu"]',
      )!;
      await act(async () => trigger.click());
      const menu = document.querySelector('[role="menu"]')!;
      expect(menu).not.toBeNull();
      expect(host.contains(menu)).toBe(false);
      expect(menu.textContent).toContain('Resep');
      expect(document.activeElement?.textContent).toBe('Edit menu');
      await act(async () =>
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        ),
      );
      expect(document.activeElement?.textContent).toBe('Resep');
      await act(async () =>
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        ),
      );
      expect(document.querySelector('[role="menu"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
      await act(async () => trigger.click());
      await act(async () =>
        document
          .querySelector<HTMLButtonElement>('[role="menu"] button')!
          .click(),
      );
      expect(edit).toHaveBeenCalledOnce();
      expect(document.querySelector('[role="menu"]')).toBeNull();
    } finally {
      await act(async () => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
