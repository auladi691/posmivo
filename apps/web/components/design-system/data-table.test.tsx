// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { DataTable } from './data-table';

it('preserves filtered, sorted and selected rows across comparison modes and pages', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const rows = Array.from({ length: 101 }, (_, id) => ({
    id,
    name: `${id % 2 ? 'Teh' : 'Kopi'} ${'Nusantara '.repeat(18)}${id}`,
    total: id * 1000,
  }));
  function Report() {
    const [filter, setFilter] = useState(false);
    return (
      <>
        <button onClick={() => setFilter(true)}>Kopi saja</button>
        <DataTable
          mobileLayout="compare"
          pageSize={25}
          rows={filter ? rows.filter((r) => r.name.startsWith('Kopi')) : rows}
          selectedKey="50"
          columns={[
            { label: 'Menu', render: (r) => r.name },
            {
              label: 'Total',
              summary: true,
              tabular: true,
              sortValue: (r) => r.total,
              render: (r) => r.total,
            },
            { label: 'Kode', render: (r) => r.id },
          ]}
        />
      </>
    );
  }
  const click = (selector: string) =>
    act(() => host.querySelector<HTMLButtonElement>(selector)!.click());
  const values = () =>
    Array.from(
      host.querySelectorAll('td[data-label="Total"]'),
      (e) => e.textContent,
    );
  try {
    act(() => root.render(<Report />));
    click('button');
    click('.thSort');
    click('.thSort');
    click('[aria-label="Halaman berikutnya"]');
    const page = values();
    expect(page).toHaveLength(25);
    expect(page[0]).toBe('50000');
    expect(host.querySelector('tbody tr')?.getAttribute('aria-selected')).toBe(
      'true',
    );
    click('.vdCompactDetails');
    click('.vdTableMode button');
    expect(values()).toEqual(page);
    expect(
      host.querySelector('[role="region"]')?.getAttribute('tabindex'),
    ).toBe('0');
    expect(
      host.querySelector('th[aria-sort="descending"]')?.className,
    ).toContain('tableColRight');
    click('.vdTableMode button');
    expect(
      host.querySelector('.vdCompactDetails')?.getAttribute('aria-expanded'),
    ).toBe('true');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
