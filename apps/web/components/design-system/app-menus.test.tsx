// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  brandTheme,
  brandThemeForMode,
  resolveShellBrandAccent,
} from '@/app/brand-theme';
import {
  MobileMoreMenuSheet,
  TabletMorePopover,
  type AppMenuGroup,
} from '@/components/design-system/app-menus';
import { FloatingLiquidDock } from '@/components/design-system/floating-dock';
import { LocaleSwitcher, ThemeSwitcher } from '@/components/design-system/navigation';
import { I18nProvider } from '@/lib/design-system/i18n';
import { ThemeProvider } from '@/lib/design-system/theme';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.open = false;
  });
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

describe('Navigation, Overlays & Brand Theme Adaptation', () => {
  it('keeps dock destinations keyboard-ready without requiring a More trigger', async () => {
    const prefetch = vi.fn();
    const select = vi.fn();
    await act(async () => {
      root.render(<FloatingLiquidDock compact={false} onExpand={() => {}} items={[
        { id: 'dashboard', label: 'Beranda', icon: null, active: true, onSelect: vi.fn() },
        { id: 'orders', label: 'Pesanan', icon: null, active: false, onSelect: select, onPrefetch: prefetch },
      ]} />);
    });
    const buttons = container.querySelectorAll('button');
    expect(buttons).toHaveLength(2);
    expect(buttons.item(0).getAttribute('aria-current')).toBe('page');
    buttons.item(1).focus();
    expect(prefetch).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();
    await click(buttons.item(1));
    expect(select).toHaveBeenCalledOnce();
  });

  it('renders ThemeSwitcher as null safely outside ThemeProvider and toggles locales via LocaleSwitcher', async () => {
    await act(async () => {
      root.render(<ThemeSwitcher compact />);
    });
    expect(container.innerHTML).toBe('');

    await act(async () => {
      root.render(
        <I18nProvider>
          <LocaleSwitcher />
        </I18nProvider>,
      );
    });
    const idBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('ID'),
    )!;
    expect(idBtn.getAttribute('aria-checked')).toBe('true');
    const enBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('EN'),
    )!;
    await click(enBtn);
    expect(enBtn.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.lang).toBe('en');
  });

  it('delegates brandTheme(..., "dark") to dark-mode tokens and resolves the shell to Velodrome lime', () => {
    expect(resolveShellBrandAccent('#294b38')).toBe('#1d65f3');
    expect(resolveShellBrandAccent('#191919')).toBe('#1d65f3');
    expect(resolveShellBrandAccent(undefined)).toBe('#1d65f3');
    expect(resolveShellBrandAccent('#0f766e')).toBe('#1d65f3');

    expect(brandTheme('#0072ff', 'dark')).toEqual(
      brandThemeForMode('#0072ff', 'dark'),
    );
  });

  it('opens MobileMoreMenuSheet, fires item selection & sign-out callbacks cleanly', async () => {
    const onClose = vi.fn();
    const onSelect = vi.fn();
    const onSignOut = vi.fn();
    const onSwitchOutlet = vi.fn(async () => undefined);

    const groups: AppMenuGroup[] = [
      {
        label: 'Operasional',
        items: [
          {
            id: 'recipes',
            label: 'Menu & resep',
            icon: <span aria-hidden="true">M</span>,
            active: false,
            onSelect,
          },
        ],
      },
    ];

    await act(async () => {
      root.render(
        <ThemeProvider>
          <MobileMoreMenuSheet
            open
            onClose={onClose}
            groups={groups}
            outlets={[{ id: 'out-1', name: 'Posmivo Store', code: 'PMS' }]}
            activeOutletId="out-1"
            activeOutletName="Posmivo Store"
            onSwitchOutlet={onSwitchOutlet}
            brandName="Posmivo Store"
            orgName="Posmivo Group"
            userName="User-1"
            userRole="Pemilik"
            onSignOut={onSignOut}
          />
        </ThemeProvider>,
      );
    });

    const dialog = container.querySelector('dialog.v8MoreMenuDialog');
    expect(dialog?.hasAttribute('open')).toBe(true);

    const menuBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Menu & resep'),
    )!;
    await click(menuBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);

    const signOutBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Keluar'),
    )!;
    await click(signOutBtn);
    expect(onClose).toHaveBeenCalled();
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('opens TabletMorePopover anchored to trigger and closes on Escape keydown', async () => {
    const onClose = vi.fn();
    const onSelect = vi.fn();
    const anchor = document.createElement('button');
    document.body.append(anchor);
    anchor.getBoundingClientRect = () =>
      ({
        top: 720,
        bottom: 776,
        left: 720,
        right: 800,
        width: 80,
        height: 56,
        x: 720,
        y: 720,
        toJSON: () => ({}),
      }) as DOMRect;

    const groups: AppMenuGroup[] = [
      {
        label: 'Sistem',
        items: [
          {
            id: 'audit',
            label: 'Jejak aktivitas',
            icon: <span aria-hidden="true">J</span>,
            active: false,
            onSelect,
          },
        ],
      },
    ];

    await act(async () => {
      root.render(
        <TabletMorePopover
          open
          onClose={onClose}
          anchorEl={anchor}
          groups={groups}
          outlets={[{ id: 'out-1', name: 'Posmivo Store' }]}
          activeOutletId="out-1"
          activeOutletName="Posmivo Store"
          onSwitchOutlet={async () => undefined}
          userName="User-1"
          userRole="Pemilik"
          onSignOut={() => undefined}
        />,
      );
    });

    expect(document.documentElement.style.overflow).toBe('hidden');

    const auditBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Jejak aktivitas'),
    )!;
    await click(auditBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalled();

    await act(async () => {
      root.render(
        <TabletMorePopover
          open={false}
          onClose={onClose}
          anchorEl={anchor}
          groups={groups}
          outlets={[{ id: 'out-1', name: 'Posmivo Store' }]}
          activeOutletId="out-1"
          activeOutletName="Posmivo Store"
          onSwitchOutlet={async () => undefined}
          userName="User-1"
          userRole="Pemilik"
          onSignOut={() => undefined}
        />,
      );
    });
    expect(document.documentElement.style.overflow).toBe('');

    anchor.remove();
  });

  it('translates MobileMoreMenuSheet shell chrome when I18nProvider is set to en', async () => {
    const groups: AppMenuGroup[] = [
      {
        label: 'Operations',
        items: [
          {
            id: 'recipes',
            label: 'Menu & Recipes',
            icon: <span aria-hidden="true">M</span>,
            active: false,
            onSelect: () => undefined,
          },
        ],
      },
    ];

    await act(async () => {
      root.render(
        <I18nProvider initialLocale="en">
          <ThemeProvider>
            <MobileMoreMenuSheet
              open
              onClose={() => undefined}
              groups={groups}
              outlets={[{ id: 'out-1', name: 'Posmivo Store' }]}
              activeOutletId="out-1"
              activeOutletName="Posmivo Store"
              onSwitchOutlet={async () => undefined}
              brandName="posmivo"
              orgName="Posmivo Group"
              userName="User-1"
              userRole="Owner"
              onSignOut={() => undefined}
            />
          </ThemeProvider>
        </I18nProvider>,
      );
    });

    expect(container.textContent).toContain('All menus');
    expect(container.textContent).toContain('Active outlet');
    expect(container.textContent).not.toContain('Appearance');
    expect(container.querySelector('[role="radiogroup"]')).toBeNull();
    expect(container.textContent).toContain('Sign out');
  });
});
