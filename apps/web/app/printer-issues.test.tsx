// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const calls = vi.hoisted(() => ({
  api: vi.fn(),
  notify: vi.fn(),
  useData: vi.fn(),
  reload: vi.fn(),
  changed: vi.fn(),
  scope: vi.fn(),
}));
vi.mock('./lib', () => ({ api: calls.api, date: () => '29 Okt, 02.00' }));
vi.mock('./store-workspace', () => ({
  useData: calls.useData,
  ErrorLine: ({ error }: { error: string }) =>
    error ? <p role="alert">{error}</p> : null,
}));
vi.mock('./feedback', () => ({
  useFeedback: () => ({ notify: calls.notify }),
  StatusIcon: () => <svg aria-hidden="true" />,
}));
vi.mock('./components', () => ({
  Modal: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <section role="dialog" aria-label={title}>
      {children}
    </section>
  ),
}));
import { PrinterIssueDialog, PrinterIssueSummary } from './printer-issues';
let root: Root, container: HTMLDivElement;
const queue = { failed: 1, history: 23, pending: 0, printed_today: 4 };
const job = {
  id: 'private-job-id',
  target: 'bar',
  kind: 'ticket',
  order_type: 'dine_in',
  table_number: '3',
  customer_name: 'Nisa',
  delivery_state: 'unknown',
  created_at: '2026-10-28T19:00:00Z',
  last_error: 'connection dropped',
};
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  calls.api.mockReset().mockResolvedValue({ ok: true });
  calls.useData.mockReturnValue({
    data: { jobs: [job], total: 10, hasMore: true },
    error: '',
    reload: calls.reload,
  });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});
async function click(text: string) {
  const button = [...container.querySelectorAll('button')].find(
    (item) => item.textContent === text,
  )!;
  expect(button).toBeDefined();
  await act(async () => button.click());
}
async function dialog(scope: 'active' | 'history' = 'active') {
  await act(async () =>
    root.render(
      <PrinterIssueDialog
        scope={scope}
        queue={queue}
        stations
        onClose={vi.fn()}
        onScopeChange={calls.scope}
        onChanged={calls.changed}
      />,
    ),
  );
}
describe('compact printer issue interface', () => {
  it('keeps historical jobs out of the front panel and exposes one history action', async () => {
    await act(async () =>
      root.render(
        <PrinterIssueSummary
          queue={{ ...queue, failed: 0 }}
          onOpen={calls.scope}
        />,
      ),
    );
    expect(container.textContent).toContain(
      'Tidak ada catatan yang perlu ditangani',
    );
    expect(container.textContent).toContain('Riwayat cetak · 23 catatan');
    expect(container.querySelector('ul')).toBeNull();
    await click('Riwayat cetak · 23 catatan');
    expect(calls.scope).toHaveBeenCalledWith('history');
  });
  it('uses human names and requires paper checking before an uncertain retry', async () => {
    await dialog();
    const art = container.querySelector('.stateIllustration');
    expect(art?.getAttribute('aria-hidden')).toBe('true');
    expect(art?.querySelector('img')?.alt).toBe('');
    expect(container.textContent).toContain('Meja 3 · Nisa');
    expect(container.textContent).not.toContain(job.id);
    await click('Coba lagi');
    expect(calls.api).not.toHaveBeenCalled();
    await click('Sudah dicek, cetak ulang');
    expect(calls.api).toHaveBeenCalledWith(
      `/print-jobs/${job.id}/retry`,
      'POST',
      { confirmDuplicate: true },
      expect.any(String),
    );
  });
  it('marks review separately without requesting another print', async () => {
    await dialog();
    await click('Sudah diperiksa');
    expect(calls.api).toHaveBeenCalledWith(
      `/print-jobs/${job.id}/review`,
      'POST',
      {},
      expect.any(String),
    );
    expect(calls.api.mock.calls.some(([path]) => path.endsWith('/retry'))).toBe(
      false,
    );
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Catatan sudah ditandai diperiksa.');
    expect(calls.notify).not.toHaveBeenCalled();
  });
  it('prevents combined legacy tickets from being retried through history', async () => {
    calls.useData.mockReturnValue({
      data: { jobs: [{ ...job, target: 'staff' }], total: 1 },
      error: '',
      reload: calls.reload,
    });
    await dialog('history');
    expect(container.textContent).toContain(
      'Cetak ulang dari Pesanan → Bar / Dapur',
    );
    expect(
      [...container.querySelectorAll('button')].some(
        (button) => button.textContent === 'Coba lagi',
      ),
    ).toBe(false);
  });
  it('paginates at eight jobs per request', async () => {
    await dialog();
    expect(calls.useData).toHaveBeenCalledWith(
      '/print-jobs/issues?scope=active&page=1&limit=8',
      5000,
    );
    await click('Berikutnya');
    expect(calls.useData).toHaveBeenLastCalledWith(
      '/print-jobs/issues?scope=active&page=2&limit=8',
      5000,
    );
  });
  it('keeps the same retry key if the acknowledgement is lost', async () => {
    calls.api
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValue({ ok: true });
    await dialog();
    await click('Coba lagi');
    await click('Sudah dicek, cetak ulang');
    await click('Sudah dicek, cetak ulang');
    expect(calls.api.mock.calls[0]![3]).toBe(calls.api.mock.calls[1]![3]);
  });
});
