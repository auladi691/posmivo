// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { brandThemeForMode } from '@/app/brand-theme';
import { V8DataTable as Table } from '@/components/v8/data-table';
import { FeedbackProvider, useFeedback } from '@/app/feedback';
import {
  SegmentedTabs,
  StatusBadge,
  V8Button,
  V8DataTable,
  V8Dialog,
  V8IconButton,
  V8QuantityControl,
  V8SearchField,
  V8Switch,
} from '@/components/v8';
import {
  I18nProvider,
  formatCurrencyIDR,
  formatDate,
  useI18n,
} from '@/lib/v8/i18n';
import { ThemeProvider, useTheme } from '@/lib/v8/theme';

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
  it('keeps the app light with a saved dark preference and mode changes', async () => {
    localStorage.setItem('pos:theme', 'dark');
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return true;
      },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));

    function Harness() {
      const { mode, resolvedTheme, setMode } = useTheme();
      return (
        <div>
          <span data-testid="state">
            {mode}:{resolvedTheme}
          </span>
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
        <ThemeProvider initialMode="dark">
          <Harness />
        </ThemeProvider>,
      );
    });

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]',
    )!;
    const state = container.querySelector('[data-testid="state"]')!;
    expect(state.textContent).toBe('light:light');
    expect(meta.content).toBe('light');

    const buttons = Array.from(container.querySelectorAll('button'));
    await click(buttons.find((b) => b.textContent === 'to-dark') ?? null);
    expect(state.textContent).toBe('light:light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(meta.content).toBe('light');

    await click(buttons.find((b) => b.textContent === 'to-system') ?? null);
    expect(state.textContent).toBe('light:light');
    expect(meta.content).toBe('light');
    expect(localStorage.getItem('pos:theme')).toBe('dark');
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
          <V8Button onClick={onSave} loading>
            Simpan
          </V8Button>
          <V8IconButton aria-label="Tutup">X</V8IconButton>
          <V8QuantityControl
            value={qty}
            min={1}
            max={5}
            onChange={(next) => {
              qty = next;
            }}
          />
          <V8Switch
            checked={checked}
            onChange={(next) => {
              checked = next;
            }}
            label="Cetak otomatis"
          />
          <V8SearchField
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

  it('supports V8DataTable, legacy Table isActions, V8Dialog & non-blocking Toast', async () => {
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
          <V8Dialog open onClose={() => undefined} title="Dialog Uji">
            <p>Isi dialog</p>
          </V8Dialog>
        </div>
      );
    }

    await act(async () => {
      root.render(
        <FeedbackProvider>
          <ToastDialogHarness />
          <StatusBadge tone="success">Lunas</StatusBadge>
          <V8DataTable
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
