// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { brandThemeForMode } from '@/app/brand-theme';
import { DataTable as Table } from '@/components/design-system/data-table';
import { FeedbackProvider, useFeedback } from '@/app/feedback';
import {
  SegmentedTabs,
  StatusBadge,
  Button,
  DataTable,
  Dialog,
  IconButton,
  QuantityControl,
  SearchField,
  Switch,
} from '@/components/design-system';
import {
  I18nProvider,
  formatCurrencyIDR,
  formatDate,
  useI18n,
} from '@/lib/design-system/i18n';
import { ThemeProvider, useTheme } from '@/lib/design-system/theme';

function luminance(hex: string) {
  const linear = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = false;
    },
  );
  document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
  document.documentElement.className = '';
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.themeMode;
  localStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function click(el: Element | null) {
  expect(el).not.toBeNull();
  await act(async () => {
    el!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

describe('V8 Theme Architecture', () => {
  it('defaults to system, persists light/dark/system, and tracks OS color-scheme changes', async () => {
    let systemDark = true;
    const listeners = new Set<() => void>();
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return systemDark;
      },
      addEventListener: (_event: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_event: string, cb: () => void) =>
        listeners.delete(cb),
    }));

    function Harness() {
      const { mode, resolvedTheme, setMode } = useTheme();
      return (
        <div>
          <span data-testid="state">
            {mode}:{resolvedTheme}
          </span>
          <button type="button" onClick={() => setMode('light')}>
            to-light
          </button>
          <button type="button" onClick={() => setMode('dark')}>
            to-dark
          </button>
          <button type="button" onClick={() => setMode('system')}>
            to-system
          </button>
        </div>
      );
    }

    await act(async () => {
      root.render(
        <ThemeProvider>
          <Harness />
        </ThemeProvider>,
      );
    });

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]',
    )!;
    const state = container.querySelector('[data-testid="state"]')!;
    // Default with no saved preference is system -> follows OS dark
    expect(state.textContent).toBe('system:dark');
    expect(document.documentElement.dataset.themeMode).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(meta.content).toBe('light dark');

    // OS switches to light while mode stays system
    await act(async () => {
      systemDark = false;
      for (const cb of listeners) cb();
    });
    expect(state.textContent).toBe('system:light');
    expect(document.documentElement.dataset.themeMode).toBe('system');
    expect(document.documentElement.classList.contains('light')).toBe(true);

    // Manual Dark persists & locks resolvedTheme to dark
    const buttons = Array.from(container.querySelectorAll('button'));
    await click(buttons.find((b) => b.textContent === 'to-dark') ?? null);
    expect(state.textContent).toBe('dark:dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(meta.content).toBe('dark');
    expect(localStorage.getItem('pos:theme')).toBe('dark');

    // Manual Light persists & locks resolvedTheme to light
    await click(buttons.find((b) => b.textContent === 'to-light') ?? null);
    expect(state.textContent).toBe('light:light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(meta.content).toBe('light');
    expect(localStorage.getItem('pos:theme')).toBe('light');

    // Return to System preserves 'system' preference and reacts to OS dark again
    await click(buttons.find((b) => b.textContent === 'to-system') ?? null);
    expect(state.textContent).toBe('system:light');
    expect(localStorage.getItem('pos:theme')).toBe('system');
    await act(async () => {
      systemDark = true;
      for (const cb of listeners) cb();
    });
    expect(state.textContent).toBe('system:dark');
    expect(localStorage.getItem('pos:theme')).toBe('system');
  });

  it('maintains WCAG AA contrast for custom accents in dark mode', () => {
    for (const color of ['#0072ff', '#d64005', '#0f766e', '#1c1917']) {
      const darkTokens = brandThemeForMode(color, 'dark');
      // Concept C: the label color is whatever --primary-foreground resolves to
      // (white on colored fills, near-black on the inverted ink fill).
      const primaryLum = luminance(darkTokens['--primary']);
      const foregroundLum = luminance(darkTokens['--primary-foreground']);
      const onPrimary =
        (Math.max(primaryLum, foregroundLum) + 0.05) /
        (Math.min(primaryLum, foregroundLum) + 0.05);
      const labelOnSurface =
        (luminance(darkTokens['--primary-deep']) + 0.05) /
        (luminance('#191919') + 0.05);
      expect(onPrimary).toBeGreaterThanOrEqual(4.5);
      expect(labelOnSurface).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('V8 i18n & Formatters', () => {
  it('formats IDR currency consistently across id and en locales', () => {
    expect(formatCurrencyIDR(24000, 'id')).toBe('Rp24.000');
    expect(formatCurrencyIDR(24000, 'en')).toBe('Rp24,000');
    expect(formatDate('2026-11-18T10:00:00Z', 'en')).toContain('2026');
  });

  it('updates localized strings and document lang dynamically', async () => {
    function Harness() {
      const { locale, setLocale, t } = useI18n();
      return (
        <div>
          <span data-testid="save-label">{t('common.save')}</span>
          <span data-testid="plural">{t('table.itemCount', { count: 3 })}</span>
          <button
            type="button"
            onClick={() => setLocale(locale === 'id' ? 'en' : 'id')}
          >
            toggle-lang
          </button>
        </div>
      );
    }

    await act(async () => {
      root.render(
        <I18nProvider initialLocale="id">
          <Harness />
        </I18nProvider>,
      );
    });

    expect(
      container.querySelector('[data-testid="save-label"]')?.textContent,
    ).toBe('Simpan');
    expect(
      container.querySelector('[data-testid="plural"]')?.textContent,
    ).toBe('3 baris');

    await click(container.querySelector('button'));
    expect(
      container.querySelector('[data-testid="save-label"]')?.textContent,
    ).toBe('Save');
    expect(
      container.querySelector('[data-testid="plural"]')?.textContent,
    ).toBe('3 items');
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('V8 Core Components, Dialog & Toast Integration', () => {
  it('handles button loading, quantity bounds, switch, and segmented tabs', async () => {
    const onSave = vi.fn();
    let qty = 1;
    let checked = false;
    let search = 'kopi';
    let tab = 'a';

    await act(async () => {
      root.render(
        <div>
          <Button onClick={onSave} loading>
            Simpan
          </Button>
          <IconButton aria-label="Tutup">X</IconButton>
          <QuantityControl
            value={qty}
            min={1}
            max={5}
            onChange={(next) => {
              qty = next;
            }}
          />
          <Switch
            checked={checked}
            onChange={(next) => {
              checked = next;
            }}
            label="Cetak otomatis"
          />
          <SearchField
            value={search}
            onChange={(next) => {
              search = next;
            }}
          />
          <SegmentedTabs
            ariaLabel="Tabs"
            value={tab}
            onChange={(next) => {
              tab = next;
            }}
            options={[
              { value: 'a', label: 'Tab A' },
              { value: 'b', label: 'Tab B' },
            ]}
          />
        </div>,
      );
    });

    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Simpan'),
    )!;
    await click(saveBtn);
    expect(onSave).not.toHaveBeenCalled();

    await click(
      container.querySelector('button[aria-label="Tambah jumlah"]'),
    );
    expect(qty).toBe(2);

    await click(container.querySelector('button[role="switch"]'));
    expect(checked).toBe(true);

    await click(
      container.querySelector('button[aria-label="Hapus pencarian"]'),
    );
    expect(search).toBe('');

    const tabB = container.querySelector('[data-tab-value="b"]');
    await click(tabB);
    expect(tab).toBe('b');
  });

  it('supports DataTable, legacy Table isActions, Dialog & non-blocking Toast', async () => {
    function ToastDialogHarness() {
      const fb = useFeedback();
      return (
        <div>
          <button
            type="button"
            onClick={() => fb.toast?.('Data tersimpan', { tone: 'success' })}
          >
            fire-toast
          </button>
          <Dialog open onClose={() => undefined} title="Dialog Uji">
            <p>Isi dialog</p>
          </Dialog>
        </div>
      );
    }

    await act(async () => {
      root.render(
        <FeedbackProvider>
          <ToastDialogHarness />
          <StatusBadge tone="success">Lunas</StatusBadge>
          <DataTable
            columns={[
              {
                key: 'name',
                label: 'Nama',
                render: (r: { name: string }) => r.name,
              },
            ]}
            rows={[{ id: '1', name: 'Es Jamu Kunyit' }]}
            rowKey={(r) => r.id}
          />
          <Table
            columns={[
              { label: 'Menu', render: (r: any) => r.name },
              {
                label: 'Aksi',
                isActions: true,
                render: () => (
                  <>
                    <button type="button">Edit</button>
                    <button type="button">Hapus</button>
                  </>
                ),
              },
            ]}
            rows={[{ id: 'r1', name: 'Beras Kencur' }]}
          />
        </FeedbackProvider>,
      );
    });

    expect(container.textContent).toContain('Es Jamu Kunyit');
    // Dua aksi kini tampil langsung sebagai pill tanpa kebab
    expect(
      container.querySelector('button[aria-label="Lainnya: Beras Kencur"]'),
    ).toBeNull();
    expect(container.textContent).toContain('Edit');
    expect(container.textContent).toContain('Hapus');
    expect(container.querySelector('dialog')?.open).toBe(true);

    const toastBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'fire-toast',
    )!;
    await click(toastBtn);
    expect(container.textContent).toContain('Data tersimpan');

    await click(
      container.querySelector('button[aria-label="Tutup notifikasi"]'),
    );
    expect(container.textContent).not.toContain('Data tersimpan');
  });
});
