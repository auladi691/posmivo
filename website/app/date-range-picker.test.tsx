// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DatePickerField,
  DateRangeCalendarPanel,
  DateRangePicker,
} from './date-range-picker';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const dayButton = (iso: string) =>
  document.body.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`);

const clickText = async (text: string) => {
  const btn = [...document.body.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === text,
  );
  if (!btn) throw new Error(`Button "${text}" not found`);
  await act(async () => btn.click());
};

describe('DateRangePicker', () => {
  it('keeps the single-trigger mobile range unchanged on cancel and applies presets separately', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const onApply = vi.fn(), onPreset = vi.fn();
    await act(async () => root.render(
      <DateRangePicker
        singleTrigger
        from="2026-10-10"
        to="2026-10-12"
        onApply={onApply}
        presets={[{ label: '7 hari', selected: true, onSelect: onPreset }]}
      />,
    ));
    const triggers = container.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]');
    expect(triggers).toHaveLength(1);
    const trigger = triggers[0]!;
    const originalLabel = trigger.getAttribute('aria-label');
    await act(async () => trigger.click());
    await act(async () => dayButton('2026-10-15')!.click());
    expect(onApply).not.toHaveBeenCalled();
    await act(async () => document.body.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(trigger.getAttribute('aria-label')).toBe(originalLabel);
    expect(document.activeElement).toBe(trigger);
    expect(onApply).not.toHaveBeenCalled();
    expect(onPreset).not.toHaveBeenCalled();
    await act(async () => trigger.click());
    await clickText('7 hari');
    expect(onPreset).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
    expect(document.body.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('moves keyboard focus without applying a date or focusing disabled days', async () => {
    const onApply = vi.fn();
    await act(async () => root.render(
      <DateRangeCalendarPanel from="2026-10-14" to="2026-10-14"
        minDate="2026-10-10" maxDate="2026-10-20" onApply={onApply} />,
    ));
    const press = (key: string) => act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    });
    dayButton('2026-10-14')!.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(dayButton('2026-10-15'));
    press('ArrowUp');
    expect(document.activeElement).toBe(dayButton('2026-10-15'));
    press('Home');
    expect(document.activeElement).toBe(dayButton('2026-10-12'));
    press('End');
    expect(document.activeElement).toBe(dayButton('2026-10-18'));
    expect(onApply).not.toHaveBeenCalled();
    expect(container.querySelector('[role="grid"]')).toBeNull();
  });

  it('restores focus to either mobile range trigger after cancel', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const onApply = vi.fn();
    await act(async () => root.render(
      <DateRangePicker from="2026-10-10" to="2026-10-12" onApply={onApply} />,
    ));
    const triggers = container.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]');
    for (const trigger of triggers) {
      trigger.focus();
      await act(async () => trigger.click());
      const dialog = document.body.querySelector('dialog')!;
      expect(dialog.open).toBe(true);
      expect(document.activeElement?.getAttribute('data-date')).toBe(
        trigger === triggers[0] ? '2026-10-10' : '2026-10-12',
      );
      await act(async () => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
      expect(document.body.querySelector('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    }
    expect(onApply).not.toHaveBeenCalled();
  });

  it('supports single-date selection (1 click + Terapkan)', async () => {
    const onApply = vi.fn();
    await act(async () =>
      root.render(
        <DateRangeCalendarPanel
          from="2026-10-05"
          to="2026-10-05"
          maxDate="2026-10-31"
          onApply={onApply}
        />,
      ),
    );
    await act(async () => dayButton('2026-10-12')!.click());
    expect(container.textContent).toContain('12 Okt 2026 · 1 hari');
    await clickText('Terapkan');
    expect(onApply).toHaveBeenCalledWith({
      from: '2026-10-12',
      to: '2026-10-12',
    });
  });

  it('orders reversed two-click ranges automatically', async () => {
    const onApply = vi.fn();
    await act(async () =>
      root.render(
        <DateRangeCalendarPanel
          from="2026-10-01"
          to="2026-10-01"
          maxDate="2026-10-31"
          onApply={onApply}
        />,
      ),
    );
    await act(async () => dayButton('2026-10-20')!.click());
    await act(async () => dayButton('2026-10-10')!.click());
    expect(container.textContent).toContain('10 Okt – 20 Okt 2026 · 11 hari');
    await clickText('Terapkan');
    expect(onApply).toHaveBeenCalledWith({
      from: '2026-10-10',
      to: '2026-10-20',
    });
  });

  it('rejects ranges exceeding maxSpanDays cleanly', async () => {
    const onApply = vi.fn();
    await act(async () =>
      root.render(
        <DateRangeCalendarPanel
          from="2026-10-01"
          to="2026-10-01"
          maxDate="2026-10-31"
          maxSpanDays={7}
          onApply={onApply}
        />,
      ),
    );
    await act(async () => dayButton('2026-10-01')!.click());
    await act(async () => dayButton('2026-10-15')!.click());
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Rentang maksimal 7 hari.',
    );
    await act(async () => dayButton('2026-10-05')!.click());
    expect(container.querySelector('[role="alert"]')).toBeNull();
    await clickText('Terapkan');
    expect(onApply).toHaveBeenCalledWith({
      from: '2026-10-01',
      to: '2026-10-05',
    });
  });

  it('opens desktop popover with calendar grid when triggered', async () => {
    const onApply = vi.fn();
    await act(async () =>
      root.render(
        <DateRangePicker
          from="2026-10-14"
          to="2026-10-14"
          maxDate="2026-10-31"
          label="Periode test"
          onApply={onApply}
        />,
      ),
    );
    const triggers = container.querySelectorAll<HTMLButtonElement>(
      'button[aria-haspopup="dialog"]',
    );
    expect(triggers).toHaveLength(2);
    expect(triggers[0]!.textContent).toContain('14 Okt 2026');
    expect(triggers[1]!.textContent).toContain('14 Okt 2026');
    await act(async () => triggers[0]!.click());
    expect(
      container.querySelector('[role="dialog"][aria-label="Kalender rentang tanggal"]'),
    ).not.toBeNull();
  });

  it('allows updating end date directly when opening the second pill', async () => {
    const onApply = vi.fn();
    await act(async () =>
      root.render(
        <DateRangePicker
          from="2026-10-10"
          to="2026-10-12"
          maxDate="2026-10-31"
          label="Rentang"
          onApply={onApply}
        />,
      ),
    );
    const triggers = container.querySelectorAll<HTMLButtonElement>(
      'button[aria-haspopup="dialog"]',
    );
    expect(triggers[0]!.textContent).toContain('10 Okt 2026');
    expect(triggers[1]!.textContent).toContain('12 Okt 2026');
    await act(async () => triggers[1]!.click());
    await act(async () => dayButton('2026-10-18')!.click());
    await clickText('Terapkan');
    expect(onApply).toHaveBeenCalledWith({
      from: '2026-10-10',
      to: '2026-10-18',
    });
  });

  it('supports single-date DatePickerField with form integration and clear action', async () => {
    const onChange = vi.fn();
    const submitted: Record<string, FormDataEntryValue>[] = [];
    await act(async () =>
      root.render(
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitted.push(Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <DatePickerField
            name="receivedDate"
            defaultValue="2026-10-14"
            max="2026-10-31"
            allowClear
            label="Tanggal masuk"
            onChange={onChange}
          />
          <button type="submit">Kirim</button>
        </form>,
      ),
    );
    const trigger = container.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="dialog"]',
    )!;
    expect(trigger.textContent).toContain('14 Okt 2026');
    await act(async () => trigger.click());
    await act(async () => dayButton('2026-10-20')!.click());
    expect(onChange).toHaveBeenCalledWith('2026-10-20');
    expect(trigger.textContent).toContain('20 Okt 2026');
    await clickText('Kirim');
    expect(submitted[0]).toEqual({ receivedDate: '2026-10-20' });

    await act(async () => trigger.click());
    await clickText('Hapus');
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(trigger.textContent).toContain('Pilih tanggal');
  });
});
