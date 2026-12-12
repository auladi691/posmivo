// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Accordion,
  Banner,
  Breadcrumb,
  Button,
  ButtonGroup,
  Checkbox,
  ConfirmDialog,
  CurrencyInput,
  FileUpload,
  ActionLink,
  FormField,
  Select,
  MultiSelect,
  Pagination,
  PasswordInput,
  PinInput,
  Popover,
  ProgressBar,
  RadioGroup,
  SearchResultsBar,
  SideSheet,
  Stepper,
  SuccessState,
  MobileServiceIcon,
} from '@/components/design-system';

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

describe('Posmivo Velodrome design system components', () => {
  it('renders Button variants, loading state, ButtonGroup and disabled ActionLink', async () => {
    const onClick = vi.fn();
    await act(async () => {
      root.render(
        <div>
          <ButtonGroup ariaLabel="Aksi">
            <Button variant="primary" loading onClick={onClick}>
              Simpan
            </Button>
            <Button variant="danger-solid">Hapus</Button>
          </ButtonGroup>
          <ActionLink href="#test" disabled onClick={onClick}>
            Nonaktif
          </ActionLink>
        </div>,
      );
    });

    const group = container.querySelector('[role="group"]');
    expect(group?.getAttribute('aria-label')).toBe('Aksi');
    const busyBtn = container.querySelector<HTMLButtonElement>('button[aria-busy="true"]');
    // Loading keeps focus and role colors (no `disabled`) but ignores activation.
    expect(busyBtn?.disabled).toBe(false);
    expect(busyBtn?.getAttribute('aria-disabled')).toBe('true');
    await act(async () => busyBtn?.click());
    const link = container.querySelector('a[aria-disabled="true"]');
    expect(link).not.toBeNull();
    await act(async () => {
      link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('associates the visible select trigger with its field label and error', async () => {
    await act(async () => {
      root.render(
        <FormField label="Jenis" error="Pilih jenis" required>
          <Select value="" options={[]} onChange={() => {}} />
        </FormField>,
      );
    });
    const trigger = container.querySelector('[role="combobox"]');
    expect(trigger?.id).toBe(container.querySelector('label')?.htmlFor);
    expect(trigger?.getAttribute('aria-invalid')).toBe('true');
    expect(trigger?.getAttribute('aria-required')).toBe('true');
    expect(trigger?.getAttribute('aria-describedby')).toBe(container.querySelector('[role="alert"]')?.id);
  });

  it('supports Velodrome form controls: Currency, Password toggle, PIN, Checkbox indeterminate, RadioGroup, FileUpload, MultiSelect', async () => {
    const onCurrency = vi.fn();
    const onRadio = vi.fn();
    const onMulti = vi.fn();
    const onCheck = vi.fn();
    const onPin = vi.fn();

    await act(async () => {
      root.render(
        <div>
          <CurrencyInput value={25000} onValueChange={onCurrency} aria-label="Harga" />
          <PasswordInput value="secret" onChange={() => {}} aria-label="Sandi" />
          <PinInput value="12" onChange={onPin} length={4} ariaLabel="PIN" />
          <Checkbox checked={false} indeterminate onChange={onCheck} label="Pilih semua" />
          <RadioGroup
            name="tipe"
            value="a"
            onChange={onRadio}
            options={[
              { value: 'a', label: 'Opsi A' },
              { value: 'b', label: 'Opsi B' },
            ]}
          />
          <FileUpload fileName="struk.png" onSelectFile={() => {}} onClear={() => {}} />
          <MultiSelect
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

  it('toggles Accordion, renders Breadcrumb, Pagination, Stepper, Banner, ProgressBar, SuccessState and MobileServiceIcon', async () => {
    const onPage = vi.fn();
    const onDismiss = vi.fn();
    const onReset = vi.fn();

    await act(async () => {
      root.render(
        <div>
          <Breadcrumb items={[{ label: 'Beranda', onClick: () => {} }, { label: 'Laporan' }]} />
          <Pagination page={2} totalPages={5} onPageChange={onPage} />
          <Stepper
            currentStepIndex={1}
            steps={[
              { id: '1', label: 'Langkah 1' },
              { id: '2', label: 'Langkah 2' },
            ]}
          />
          <Accordion
            items={[
              { id: 'tax', title: 'Pajak', content: 'PB1 10%' },
            ]}
          />
          <Banner tone="info" title="Info" message="Tersinkron" onDismiss={onDismiss} />
          <ProgressBar value={50} label="Progres" showValue />
          <SuccessState title="Berhasil" description="Data tersimpan" />
          <SearchResultsBar totalCount={4} query="kopi" onReset={onReset} />
          <MobileServiceIcon id="dashboard" size={40} />
        </div>,
      );
    });

    const accBtn = [...container.querySelectorAll<HTMLButtonElement>('button[aria-controls]')].find(button => button.textContent === 'Pajak')!;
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

  it('renders ConfirmDialog, SideSheet and Popover cleanly', async () => {
    const onConfirm = vi.fn();
    await act(async () => {
      root.render(
        <div>
          <ConfirmDialog
            open
            onClose={() => {}}
            onConfirm={onConfirm}
            tone="destructive"
            title="Hapus?"
            description="Aksi permanen"
            confirmLabel="Hapus sekarang"
          />
          <SideSheet open onClose={() => {}} title="Panel Detail">
            <p>Isi panel</p>
          </SideSheet>
          <Popover
            trigger={({ toggle, ...aria }) => (
              <button type="button" onClick={toggle} {...aria}>
                Info
              </button>
            )}
          >
            <p>Konten popover</p>
          </Popover>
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
