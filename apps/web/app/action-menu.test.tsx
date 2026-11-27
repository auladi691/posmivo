// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { DataTable as Table } from '../components/design-system/data-table';

describe('table action menus', () => {
  it('shows up to two actions as pills, folds three or more into the kebab menu, and keeps keyboard and click usable', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const edit = vi.fn();
    const resep = vi.fn();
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
                      <button onClick={resep}>Resep</button>
                      <button>Hapus menu</button>
                    </div>
                  ) : (
                    <button>Detail teh</button>
                  ),
              },
            ]}
          />,
        ),
      );
      // Dua baris: baris pertama = pill primer + trigger kebab, baris kedua = satu pill.
      expect(host.querySelectorAll('button')).toHaveLength(3);
      expect(host.textContent).toContain('Edit menu');
      expect(host.textContent).toContain('Detail teh');
      const trigger = host.querySelector<HTMLButtonElement>(
        '[aria-haspopup="menu"]',
      )!;
      await act(async () => trigger.click());
      const menu = document.querySelector('[role="menu"]')!;
      expect(menu).not.toBeNull();
      expect(host.contains(menu)).toBe(false);
      expect(menu.textContent).toContain('Resep');
      expect(menu.textContent).toContain('Hapus menu');
      expect(document.activeElement?.textContent).toBe('Resep');
      await act(async () =>
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        ),
      );
      expect(document.activeElement?.textContent).toBe('Hapus menu');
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
      expect(resep).toHaveBeenCalledOnce();
      expect(document.querySelector('[role="menu"]')).toBeNull();
    } finally {
      await act(async () => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
