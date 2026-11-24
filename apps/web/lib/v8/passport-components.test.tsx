// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  V8Accordion,
  V8Banner,
  V8Breadcrumb,
  V8Button,
  V8ButtonGroup,
  V8Checkbox,
  V8ConfirmDialog,
  V8CurrencyInput,
  V8FileUpload,
  V8Link,
  V8MultiSelect,
  V8Pagination,
  V8PasswordInput,
  V8PinInput,
  V8Popover,
  V8ProgressBar,
  V8RadioGroup,
  V8SearchResultsBar,
  V8SideSheet,
  V8Stepper,
  V8SuccessState,
  ZenithServiceIcon,
} from '@/components/v8';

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

describe('Passport × Zenith V8 design system components', () => {
  it('renders V8Button variants, loading state, ButtonGroup and disabled V8Link', async () => {
    const onClick = vi.fn();
    await act(async () => {
      root.render(
        <div>
          <V8ButtonGroup ariaLabel="Aksi">
            <V8Button variant="primary" loading onClick={onClick}>
              Simpan
            </V8Button>
            <V8Button variant="danger-solid">Hapus</V8Button>
          </V8ButtonGroup>
          <V8Link href="#test" disabled onClick={onClick}>
            Nonaktif
          </V8Link>
        </div>,
      );
    });

    const group = container.querySelector('[role="group"]');
    expect(group?.getAttribute('aria-label')).toBe('Aksi');
    const busyBtn = container.querySelector('button[aria-busy="true"]');
    expect(busyBtn?.hasAttribute('disabled')).toBe(true);
    const link = container.querySelector('a[aria-disabled="true"]');
    expect(link).not.toBeNull();
    await act(async () => {
      link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('supports Passport form controls: Currency, Password toggle, PIN, Checkbox indeterminate, RadioGroup, FileUpload, MultiSelect', async () => {
    const onCurrency = vi.fn();
    const onRadio = vi.fn();
    const onMulti = vi.fn();
    const onCheck = vi.fn();
    const onPin = vi.fn();

    await act(async () => {
      root.render(
        <div>
          <V8CurrencyInput value={25000} onValueChange={onCurrency} aria-label="Harga" />
          <V8PasswordInput value="secret" onChange={() => {}} aria-label="Sandi" />
          <V8PinInput value="12" onChange={onPin} length={4} ariaLabel="PIN" />
          <V8Checkbox checked={false} indeterminate onChange={onCheck} label="Pilih semua" />
          <V8RadioGroup
            name="tipe"
            value="a"
            onChange={onRadio}
            options={[
              { value: 'a', label: 'Opsi A' },
              { value: 'b', label: 'Opsi B' },
            ]}
          />
          <V8FileUpload fileName="struk.png" onSelectFile={() => {}} onClear={() => {}} />
          <V8MultiSelect
            values={['kasir']}
            onChange={onMulti}
            ariaLabel="Peran"
            options={[
              { value: 'kasir', label: 'Kasir' },
              { value: 'manajer', label: 'Manajer' },
            ]}
          />
        </div>,
      );
    });

    const currency = container.querySelector('input[aria-label="Harga"]') as HTMLInputElement;
    expect(currency.value).toBe('25.000');

    const togglePwd = container.querySelector('button[aria-label="Tampilkan kata sandi"]') as HTMLButtonElement;
    expect(togglePwd.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      togglePwd.click();
    });
    expect(container.querySelector('input[aria-label="Sandi"]')?.getAttribute('type')).toBe('text');

    const cb = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(cb.indeterminate).toBe(true);

    const radios = container.querySelectorAll('input[type="radio"]');
    expect(radios.length).toBe(2);

    const removeChip = container.querySelector('[aria-label="Hapus Kasir"]') as HTMLElement;
    await act(async () => {
      removeChip.click();
    });
    expect(onMulti).toHaveBeenCalledWith([]);
  });

  it('toggles V8Accordion, renders Breadcrumb, Pagination, Stepper, Banner, ProgressBar, SuccessState and ZenithServiceIcon', async () => {
    const onPage = vi.fn();
    const onDismiss = vi.fn();
    const onReset = vi.fn();

    await act(async () => {
      root.render(
        <div>
          <V8Breadcrumb items={[{ label: 'Beranda', onClick: () => {} }, { label: 'Laporan' }]} />
          <V8Pagination page={2} totalPages={5} onPageChange={onPage} />
          <V8Stepper
            currentStepIndex={1}
            steps={[
              { id: '1', label: 'Langkah 1' },
              { id: '2', label: 'Langkah 2' },
            ]}
          />
          <V8Accordion
            items={[
              { id: 'tax', title: 'Pajak', content: 'PB1 10%' },
            ]}
          />
          <V8Banner tone="info" title="Info" message="Tersinkron" onDismiss={onDismiss} />
          <V8ProgressBar value={50} label="Progres" showValue />
          <V8SuccessState title="Berhasil" description="Data tersimpan" />
          <V8SearchResultsBar totalCount={4} query="kopi" onReset={onReset} />
          <ZenithServiceIcon id="dashboard" size={40} />
        </div>,
      );
    });

    const accBtn = container.querySelector('#v8-acc-trigger-tax') as HTMLButtonElement;
    expect(accBtn.getAttribute('aria-expanded')).toBe('false');
    await act(async () => {
      accBtn.click();
    });
    expect(accBtn.getAttribute('aria-expanded')).toBe('true');
    expect(container.textContent).toContain('PB1 10%');

    const nextPage = container.querySelector('button[aria-label="Halaman berikutnya"]') as HTMLButtonElement;
    await act(async () => {
      nextPage.click();
    });
    expect(onPage).toHaveBeenCalledWith(3);

    const dismissBtn = container.querySelector('button[aria-label="Tutup pemberitahuan"]') as HTMLButtonElement;
    await act(async () => {
      dismissBtn.click();
    });
    expect(onDismiss).toHaveBeenCalledOnce();

    const pb = container.querySelector('[role="progressbar"]');
    expect(pb?.getAttribute('aria-valuenow')).toBe('50');
    expect(container.querySelector('.mobileZenithSvgIcon')).not.toBeNull();
  });

  it('renders V8ConfirmDialog, V8SideSheet and V8Popover cleanly', async () => {
    const onConfirm = vi.fn();
    await act(async () => {
      root.render(
        <div>
          <V8ConfirmDialog
            open
            onClose={() => {}}
            onConfirm={onConfirm}
            tone="destructive"
            title="Hapus?"
            description="Aksi permanen"
            confirmLabel="Hapus sekarang"
          />
          <V8SideSheet open onClose={() => {}} title="Panel Detail">
            <p>Isi panel</p>
          </V8SideSheet>
          <V8Popover
            trigger={({ toggle, ...aria }) => (
              <button type="button" onClick={toggle} {...aria}>
                Info
              </button>
            )}
          >
            <p>Konten popover</p>
          </V8Popover>
        </div>,
      );
    });

    const confirmBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Hapus sekarang'),
    );
    await act(async () => {
      confirmBtn?.click();
    });
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(container.textContent).toContain('Panel Detail');

    const popTrigger = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Info',
    );
    await act(async () => {
      popTrigger?.click();
    });
    expect(container.textContent).toContain('Konten popover');
  });
});
