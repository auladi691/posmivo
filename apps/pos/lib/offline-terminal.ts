import { canManagePrinterSettings } from './printer-access';
import { encodeOfflineDocument, decodeOfflineDocument } from './offline-codec';
import {
  applyOfflineEvent,
  offlineQuote,
  offlineOrderView,
  offlineReceipt,
  offlineShiftReport,
  type OfflineState,
  type OfflineEvent,
  type OfflineRow,
  type OfflineEffect,
} from '@pos/contracts/offline';
import { hasBasicSales, type PrintTarget } from '@pos/contracts';

type Request = {
  path: string;
  method: string;
  body?: any;
  key?: string;
  requestedAt?: string;
};
export type OfflineJob = {
  id: string;
  orderId: string;
  target: PrintTarget;
  itemIds: string[];
  paymentId?: string;
  receipt: OfflineRow;
  state: 'pending' | 'sending' | 'sent' | 'failed' | 'unknown' | 'resolved';
  error: string;
};
type Entry = {
  event: OfflineEvent;
  result: OfflineRow;
  status: 'pending' | 'synced' | 'review';
  error: string;
  requestKey: string;
  requestBody: string;
};
type Workspace = {
  state: OfflineState;
  entries: Entry[];
  jobs: OfflineJob[];
  bootstrapKey?: string;
  remotePending?: Request;
  onlineResults?: { key: string; requestBody: string; result: OfflineRow }[];
  refreshRequired?: boolean;
  preparedAt: number;
  checkedAt?: number;
};
type Store = {
  version: 1;
  activeKey: string;
  workspaces: Record<string, Workspace>;
  preparing?: { key: string; request: OfflineRow };
  disabledOutlets?: string[];
  releasing?: { key: string; outletId: string; body: OfflineRow };
};
export type TerminalStatus = {
  supported?: boolean;
  released?: boolean;
  releasing?: boolean;
  ready: boolean;
  blocked?: boolean;
  online: boolean;
  pending: number;
  review: number;
  printIssues: number;
  lastSync: string;
  message: string;
};
type Dependencies = {
  read(): Promise<{ revision: number; value: string } | null>;
  write(revision: number, value: string): Promise<number>;
  remote(
    path: string,
    method?: string,
    body?: unknown,
    key?: string,
  ): Promise<any>;
  device(outletId: string): Promise<string>;
  shell(state: OfflineState): Promise<unknown>;
  print(job: OfflineJob, outletId: string): Promise<unknown>;
  uuid(): string;
  now(): number;
  status(status: TerminalStatus): void;
};
const empty = (): Store => ({ version: 1, activeKey: '', workspaces: {} });
const operational = /^(\/sales|\/table-orders|\/shifts)$/;
const changeOrder = /^\/table-orders\/[\da-f-]{36}\/(pay|discount|cancel)$/i;
const removeOrderItem = /^\/table-orders\/[\da-f-]{36}\/items\/[\da-f-]{36}$/i;
const changeFulfillment = /^\/sales\/[\da-f-]{36}\/fulfillment$/i;
const changeShift = /^\/shifts\/[\da-f-]{36}\/(cash|close)$/i;
const fingerprint = (request: Request) =>
  JSON.stringify([request.path, request.body]);
const failure = (message: string, status = 409, code = 'REQUEST_FAILED') =>
  Object.assign(new Error(message), { status, code });
function canPayOffline(
  state: OfflineState,
  body: OfflineRow | undefined,
): boolean {
  const method = body?.method;
  if (!method) return false;
  if (
    Array.isArray(body?.payments) &&
    body.payments.some((p: OfflineRow) => p.method !== method)
  )
    return false;
  if (method === 'cash') return true;
  if (method === 'edc')
    return Boolean(String(body?.payments?.[0]?.reference ?? body?.reference ?? '').trim());
  if (method === 'qris_static') {
    const hasFeature = Boolean(
      state.snapshot.me?.user?.features?.includes('payments.qris_static'),
    );
    const settings = state.snapshot.settings ?? {};
    const hasQrisImage =
      Boolean(settings.qrisImageUrl) ||
      (Array.isArray(settings.paymentAccounts) &&
        settings.paymentAccounts.some(
          (a: OfflineRow) => a.method === 'qris_static' && Boolean(a.imageUrl),
        ));
    return hasFeature && hasQrisImage;
  }
  return false;
}

export class OfflineTerminal {
  private data: Store = empty();
  private revision = 0;
  private loaded?: Promise<void>;
  private chain: Promise<unknown> = Promise.resolve();
  private syncWork?: Promise<void>;
  private printWork?: Promise<void>;
  private syncing = false;
  private printing = false;
  private preparing = false;
  private storageFailed = false;
  private online = true;
  private lastSync = '';
  private message = '';
  private disconnecting = false;
  private currentMe?: OfflineRow;
  constructor(private d: Dependencies) {}
  private async load() {
    if (!this.loaded)
      this.loaded = (async () => {
        const document = await this.d.read();
        if (!document) return;
        const parsed = decodeOfflineDocument<Store>(document.value);
        if (parsed.version !== 1 || !parsed.workspaces)
          throw failure(
            'Penyimpanan offline perlu diperiksa. Jangan hapus data aplikasi.',
          );
        this.data = parsed;
        this.revision = document.revision;
        for (const workspace of Object.values(this.data.workspaces))
          for (const job of workspace.jobs)
            if (job.state === 'sending') {
              job.state = 'unknown';
              job.error =
                'Aplikasi terhenti saat mengirim. Periksa hasil kertas sebelum mencetak ulang.';
            }
        await this.save();
      })();
    return this.loaded;
  }
  private serialized<T>(work: () => Promise<T> | T): Promise<T> {
    const next = this.chain
      .catch(() => {})
      .then(async () => {
        await this.load();
        return work();
      });
    this.chain = next;
    return next;
  }
  private workspace() {
    const outletId = this.data.activeKey.split(':')[1];
    if (
      this.data.disabledOutlets?.includes(outletId) ||
      this.data.releasing?.outletId === outletId
    )
      return undefined;
    return this.data.workspaces[this.data.activeKey];
  }
  private async save() {
    // Never expose an accepted result until the SQLite transaction has committed.
    try {
      this.revision = await this.d.write(
        this.revision,
        encodeOfflineDocument(this.data),
      );
    } catch (error) {
      this.storageFailed = true;
      throw failure(
        'Penyimpanan tablet belum dapat dipastikan. Tutup dan buka ulang aplikasi sebelum melanjutkan. Jangan membuat transaksi pengganti.',
        507,
      );
    }
  }
  private publish() {
    const w = this.workspace();
    this.d.status({
      supported: true,
      released: this.data.disabledOutlets?.includes(this.data.activeKey.split(':')[1]) ?? false,
      releasing: Boolean(this.data.releasing),
      ready: Boolean(w),
      blocked: Boolean(
        w?.refreshRequired || w?.remotePending || this.storageFailed ||
          this.data.releasing,
      ),
      online: this.online,
      pending:
        (w?.entries.filter((e) => e.status === 'pending').length ?? 0) +
        Number(Boolean(w?.remotePending)),
      review: w?.entries.filter((e) => e.status === 'review').length ?? 0,
      printIssues:
        w?.jobs.filter((j) =>
          ['pending', 'failed', 'unknown'].includes(j.state),
        ).length ?? 0,
      lastSync: this.lastSync,
      message: this.message || (w?.remotePending
        ? 'Periksa hasil transaksi online sebelumnya melalui Coba sinkronkan.'
        : ''),
    });
  }
  private async remote(request: Request) {
    try {
      const result = await this.d.remote(
        request.path,
        request.method,
        request.body,
        request.key,
      );
      this.online = true;
      return result;
    } catch (error) {
      if (!(error as OfflineRow).status || (error as OfflineRow).status >= 500)
        this.online = false;
      throw error;
    } finally {
      this.publish();
    }
  }
  async request(request: Request): Promise<any> {
    await this.load();
    if (this.storageFailed && request.method !== 'GET')
      throw failure(
        'Buka ulang aplikasi untuk memeriksa penyimpanan transaksi sebelumnya.',
        507,
      );
    if (
      !/^\/(?!\/)[^\r\n\\#]{1,500}$/.test(request.path) ||
      !['GET', 'POST', 'PUT', 'DELETE'].includes(request.method)
    )
      throw failure('Permintaan aplikasi tidak valid.', 400);
    if (
      request.method !== 'GET' &&
      (this.disconnecting || this.data.releasing) &&
      request.path !== '/offline/disconnect'
    )
      throw failure(
        'Selesaikan pelepasan offline sebelum melanjutkan. Pilih Lepaskan offline kembali.',
      );
    if (request.path === '/auth/setup' && this.workspace())
      return {
        initialized: true,
        organization: this.workspace()!.state.snapshot.me.organization,
      };
    if (request.path === '/auth/me' && request.method === 'GET') {
      try {
        const me = await this.remote(request);
        this.currentMe = me;
        const key = `${me.user.sub}:${me.user.outletId}`;
        await this.serialized(async () => {
          const active = this.workspace();
          if (
            this.data.activeKey &&
            this.data.activeKey !== key &&
            (active?.entries.some((e) => e.status !== 'synced') ||
              active?.remotePending)
          )
            throw failure(
              'Masuk kembali dengan akun kasir sebelumnya untuk menyinkronkan transaksi yang masih tersimpan.',
            );
          this.data.activeKey = key;
          const workspace = this.workspace();
          if (workspace) {
            workspace.state.snapshot.me.user.permissions = me.user.permissions;
            workspace.state.snapshot.me.user.features = me.user.features;
            workspace.state.snapshot.me.user.role = me.user.role;
            workspace.state.snapshot.me.user.displayName = me.user.displayName;
            workspace.state.snapshot.me.user.email = me.user.email;
            workspace.state.snapshot.me.user.phone = me.user.phone;
            workspace.state.snapshot.me.user.avatarUrl = me.user.avatarUrl;
          }
          await this.save();
        });
        const w = this.workspace();
        if (!w || this.d.now() - w.preparedAt > 60000 ||
          me.user.subscription?.activeUntil !== w.state.snapshot.me.user.subscription?.activeUntil)
          void this.prepare(me).catch((e) => {
            this.message = (e as Error).message;
            this.publish();
          });
        this.publish();
        return me;
      } catch (error) {
        const w = this.workspace();
        if (
          (w && !(error as OfflineRow).status) ||
          (w && (error as OfflineRow).status >= 500)
        ) {
          this.message =
            'Mode offline. Pembayaran disimpan pada tablet ini.';
          this.publish();
          return { ...w!.state.snapshot.me, offlineResumed: true };
        }
        throw error;
      }
    }
    if (request.path === '/offline/disconnect') {
      if (request.method !== 'POST') throw failure('Metode tidak sesuai.', 405);
      return this.disconnectOffline();
    }
    if (request.path === '/offline/connect') {
      if (request.method !== 'POST') throw failure('Metode tidak sesuai.', 405);
      const me = await this.remote({ path: '/auth/me', method: 'GET' });
      if (!me.user.permissions.includes('settings.manage'))
        throw failure(
          'Hanya pengelola perangkat yang dapat menghubungkan offline.',
          403,
        );
      this.currentMe = me;
      await this.prepare(me, true);
      if (!this.workspace())
        throw failure(
          'Penyiapan offline belum selesai. Coba kembali setelah sinkronisasi.',
        );
      return this.summary();
    }
    if (request.path === '/offline/status') {
      this.publish();
      return this.summary();
    }
    if (request.path === '/offline/retry') {
      if (!this.workspace()) {
        await this.prepare(
          await this.remote({ path: '/auth/me', method: 'GET' }),
        );
        return this.summary();
      }
      if (this.syncWork) await this.syncWork;
      await this.sync(true);
      const w = this.workspace();
      if (w?.remotePending) await this.onlineOrderChange(w.remotePending);
      else if (w?.refreshRequired) await this.prepare(w.state.snapshot.me);
      await this.drainPrints();
      return this.summary();
    }
    const workspace = this.workspace();
    if (request.path === '/auth/logout' || request.path === '/auth/switch') {
      if (
        workspace?.entries.some((e) => e.status !== 'synced') ||
        workspace?.remotePending
      )
        throw failure(
          'Sinkronkan transaksi tablet sebelum keluar atau berganti outlet. Uang yang sudah diterima tetap tersimpan.',
        );
      const result = await this.remote(request);
      await this.serialized(async () => {
        this.data.activeKey = '';
        await this.save();
      });
      this.publish();
      return result;
    }
    if (request.path === '/devices' && request.method === 'POST') {
      if (workspace) return { id: workspace.state.snapshot.deviceId };
      const me = await this.remote({ path: '/auth/me', method: 'GET' });
      return { id: await this.d.device(me.user.outletId) };
    }
    if (!workspace) return this.remote(request);
    const completed = workspace.onlineResults?.find((entry) => entry.key === request.key);
    if (completed) {
      if (completed.requestBody !== fingerprint(request))
        throw failure('Nomor permintaan telah dipakai untuk data berbeda.');
      return completed.result;
    }
    if (request.method === 'GET') {
      if (
        /^\/shifts\/[\da-f-]{36}$/i.test(request.path) &&
        !workspace.entries.some((e) => e.status !== 'synced')
      ) {
        try {
          return await this.remote(request);
        } catch (error) {
          if ((error as OfflineRow).status && (error as OfflineRow).status < 500)
            throw error;
        }
      }
      const result = await this.serialized(() => this.localRead(request.path));
      if (result !== undefined) return result;
      return this.remote(request);
    }
    if (request.path === '/sales/quote') {
      if (workspace.refreshRequired)
        throw failure(
          'Sambungkan tablet untuk memperbarui tagihan sebelum transaksi berikutnya.',
          503,
        );
      return offlineQuote(
        workspace.state,
        request.body,
        new Date(this.d.now()).toISOString(),
      );
    }
    const printMatch = /^\/sales\/([\da-f-]{36})\/print$/i.exec(request.path);
    if (
      printMatch &&
      workspace.state.orders.some((o) => o.id === printMatch[1])
    )
      return this.manualPrint(printMatch[1]!, request.body ?? {}, request.key!);
    if (request.method === 'DELETE' && removeOrderItem.test(request.path))
      return this.onlineOrderChange(request);
    if (request.method === 'POST' && /^\/self-orders\/[\da-f-]{36}\/confirm$/i.test(request.path))
      return this.onlineOrderChange(request);
    if (
      operational.test(request.path) ||
      changeOrder.test(request.path) ||
      changeFulfillment.test(request.path) ||
      changeShift.test(request.path)
    ) {
      if (
        (request.path === '/sales' || request.path.endsWith('/pay')) &&
        !canPayOffline(workspace.state, request.body)
      )
        return this.onlineOrderChange(request);
      const result = await this.serialized(async () => {
        if (this.disconnecting || this.data.releasing)
          throw failure(
            'Pelepasan offline sedang diproses. Tunggu sampai selesai.',
          );
        const w = this.workspace()!;
        if (w.refreshRequired || w.remotePending)
          throw failure(
            'Sambungkan tablet untuk memastikan pembayaran sebelumnya sebelum melanjutkan.',
            503,
          );
        if (w.entries.some((e) => e.status === 'review'))
          throw failure(
            'Sinkronisasi perlu ditinjau sebelum menerima pembayaran berikutnya. Catatan lokal tetap tersimpan.',
          );
        const prior = w.entries.find((e) => e.requestKey === request.key);
        if (prior) {
          if (prior.requestBody !== fingerprint(request))
            throw failure('Nomor permintaan telah dipakai untuk data berbeda.');
          return {
            ...prior.result,
            syncPending: prior.status !== 'synced',
            offlineAccepted: true,
          };
        }
        const event: OfflineEvent = {
          id: request.key ?? this.d.uuid(),
          previousId: w.state.lastEventId,
          occurredAt: new Date(this.d.now()).toISOString(),
          path: request.path,
          body: request.body ?? {},
          entityIds: [],
        };
        if (request.path === '/sales' || request.path === '/table-orders')
          event.entityIds = Array.from(
            {
              length:
                (request.body.items?.length ?? 0) +
                (request.path === '/sales' ? 1 : 0),
            },
            () => this.d.uuid(),
          );
        const applied = applyOfflineEvent(w.state, event);
        const next: Workspace = {
          ...w,
          state: applied.state,
          entries: [
            ...w.entries,
            {
              event,
              result: applied.result,
              status: 'pending',
              error: '',
              requestKey: event.id,
              requestBody: fingerprint(request),
            },
          ],
          jobs: [...w.jobs, ...this.jobs(applied.state, applied.effect)],
        };
        this.data.workspaces[this.data.activeKey] = next;
        try {
          await this.save();
        } catch (error) {
          this.data.workspaces[this.data.activeKey] = w;
          throw failure(
            `Transaksi belum tersimpan di tablet. Jangan serahkan kembalian atau mencoba dengan transaksi baru. ${(error as Error).message}`,
            507,
          );
        }
        return { ...applied.result, syncPending: true, offlineAccepted: true };
      });
      this.message = '';
      this.publish();
      void this.sync().catch(() => {});
      void this.drainPrints().catch(() => {});
      return result;
    }
    // Support must remain reachable when an unresolved sync is what the user needs to report.
    const supportRequest = /^\/support\/tickets(?:[/?]|$)/.test(request.path);
    if (!supportRequest && workspace.entries.some((e) => e.status !== 'synced'))
      throw failure(
        'Selesaikan sinkronisasi sebelum mengubah data online.',
        503,
      );
    return this.remote(request);
  }
  private localRead(path: string): any {
    const w = this.workspace()!,
      state = w.state;
    if (path === '/catalog?sellable=true')
      return {
        ...state.snapshot.catalog,
        products: state.snapshot.catalog.products.filter(
          (p: OfflineRow) => p.active !== false && (
            p.recipe_id || p.temperature_variants ||
            hasBasicSales(state.snapshot.me.user.subscription?.package) ||
            (state.snapshot.me.user.subscription?.activeUntil && p.stock_quantity != null)
          ),
        ),
      };
    if (path === '/table-orders')
      return {
        orders: state.orders
          .filter((o) => o.status === 'open')
          .map((o) => ({
            ...offlineOrderView(o, state.snapshot.settings),
            sync_status: w.entries.some(
              (e) => e.status !== 'synced' && e.result.id === o.id,
            )
              ? 'pending'
              : 'synced',
          }))
          .filter((o) => o.payment_count === 0 || o.remaining_total > 0),
      };
    if (path === '/sales')
      return {
        printMode: state.snapshot.settings.productionPrintMode,
        orders: [...state.orders]
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((o) => ({
            ...offlineOrderView(o, state.snapshot.settings),
            sync_status: w.entries.some(
              (e) => e.status !== 'synced' && e.result.id === o.id,
            )
              ? 'pending'
              : 'synced',
            method:
              new Set(o.payments.map((p: OfflineRow) => p.method)).size > 1
                ? 'mixed'
                : (o.payments[0]?.method ?? null),
            items: o.items.map((i: OfflineRow) => ({
              ...i,
              name: i.product_name_snapshot,
            })),
          })),
      };
    if (path === '/shifts')
      return {
        shifts: state.shifts.map((s) => ({
          ...s,
          pending_tabs: state.orders.filter(
            (o) => o.shift_id === s.id && o.status === 'open',
          ).length,
        })),
      };
    const receipt =
      /^\/sales\/([\da-f-]{36})(?:\/receipt)?(?:\?paymentId=([\da-f-]{36}))?$/i.exec(
        path,
      );
    if (receipt && state.orders.some((o) => o.id === receipt[1]))
      return offlineReceipt(state, receipt[1]!, receipt[2]);
    const shift = /^\/shifts\/([\da-f-]{36})$/i.exec(path);
    if (shift) {
      const s = state.shifts.find((s) => s.id === shift[1]);
      if (!s) return undefined;
      return offlineShiftReport(state, s.id);
    }
    return undefined;
  }
  private jobs(state: OfflineState, effect: OfflineEffect): OfflineJob[] {
    if (!effect.order) return [];
    return effect.print.map((p) => ({
      id: this.d.uuid(),
      orderId: effect.order!.id,
      target: p.target,
      itemIds: p.itemIds,
      paymentId: p.paymentId,
      receipt: offlineReceipt(state, effect.order!.id, p.paymentId),
      state: 'pending',
      error: '',
    }));
  }
  async prepare(me: OfflineRow, reconnect = false) {
    const disabled = this.data.disabledOutlets?.includes(me.user.outletId);
    if (this.disconnecting || this.data.releasing || (disabled && !reconnect))
      return;
    if (this.preparing || !me.user.permissions.includes('sales.create')) return;
    this.preparing = true;
    try {
      await this.sync();
      const contextKey = `${me.user.sub}:${me.user.outletId}`,
        w = await this.serialized(() =>
          disabled ? undefined : this.data.workspaces[contextKey],
        );
      if (w?.entries.some((e) => e.status !== 'synced') || w?.remotePending)
        return;
      const latestOnlineKey = w?.onlineResults?.at(-1)?.key;
      const deviceId = await this.d.device(me.user.outletId);
      const body = {
        deviceId,
        ...(reconnect ? { reconnect: true } : {}),
        receiptOrderIds: [
          ...new Set(
            w?.jobs
              .filter((j) =>
                ['pending', 'sending', 'failed', 'unknown'].includes(j.state),
              )
              .map((j) => j.orderId) ?? [],
          ),
        ].slice(-100),
        ...(w
          ? {
              previousWorkspaceId: w.state.snapshot.id,
              previousLastEventId: w.state.lastEventId,
            }
          : {}),
      };
      // Keep this key on disk so a lost bootstrap response can be requested again.
      const pending = await this.serialized(async () => {
        const p = this.data.preparing;
        if (p && JSON.stringify(p.request) !== JSON.stringify(body))
          this.data.preparing = undefined;
        this.data.preparing ??= { key: this.d.uuid(), request: body };
        await this.save();
        return this.data.preparing;
      });
      const state = (await this.remote({
        path: '/offline/workspace',
        method: 'POST',
        body: pending.request,
        key: pending.key,
      })) as OfflineState;
      if (Math.abs(this.d.now() - Date.parse(state.snapshot.issuedAt)) > 300000)
        throw failure(
          'Tanggal dan waktu tablet berbeda dari server. Aktifkan waktu otomatis sebelum menyiapkan mode offline.',
          400,
        );
      await this.d.shell(state);
      await this.serialized(async () => {
        const current = this.data.workspaces[contextKey];
        if (
          !disabled && (
            current?.state.lastEventId !== w?.state.lastEventId ||
            current?.remotePending ||
            current?.onlineResults?.at(-1)?.key !== latestOnlineKey
          )
        ) {
          this.data.preparing = undefined;
          await this.save();
          return;
        }
        this.data.disabledOutlets = this.data.disabledOutlets?.filter(
          (id) => id !== me.user.outletId,
        );
        this.data.workspaces[contextKey] = {
          state,
          onlineResults: current?.onlineResults,
          entries:
            current?.entries.filter((e) => e.status === 'synced').slice(-200) ??
            [],
          jobs:
            current?.jobs
              .filter((j) =>
                ['pending', 'sending', 'failed', 'unknown'].includes(j.state),
              )
              .concat(
                current.jobs.filter((j) => j.state === 'sent').slice(-20),
              ) ?? [],
          preparedAt: this.d.now(),
        };
        this.data.preparing = undefined;
        await this.save();
      });
      this.message = '';
      this.publish();
    } finally {
      this.preparing = false;
    }
  }
  private async disconnectOffline() {
    if (this.disconnecting || this.preparing)
      throw failure('Tunggu penyiapan data selesai, lalu coba lagi.');
    this.disconnecting = true;
    try {
      const me = await this.remote({ path: '/auth/me', method: 'GET' });
      this.currentMe = me;
      if (!me.user.permissions.includes('settings.manage'))
        throw failure(
          'Hanya pengelola perangkat yang dapat melepas offline.',
          403,
        );
      const outletId = me.user.outletId;
      if (this.data.releasing && this.data.releasing.outletId !== outletId)
        throw failure('Selesaikan pelepasan dari outlet sebelumnya.');
      if (!this.data.releasing) {
        await this.sync();
        if (this.printWork) await this.printWork;
        const deviceId = await this.d.device(outletId);
        await this.serialized(async () => {
          if (this.data.preparing)
            throw failure(
              'Penyiapan data belum selesai. Coba sinkronkan dahulu.',
            );
          const workspaces = Object.values(this.data.workspaces).filter(
            (w) => w.state.snapshot.me.user.outletId === outletId,
          );
          if (!workspaces.length)
            throw failure('Perangkat ini belum terhubung ke mode offline.');
          if (
            workspaces.some(
              (w) =>
                w.state.snapshot.deviceId !== deviceId ||
                w.remotePending ||
                w.entries.some((e) => e.status !== 'synced') ||
                w.jobs.some((j) =>
                  ['pending', 'sending', 'failed', 'unknown'].includes(j.state),
                ),
            )
          )
            throw failure(
              'Masih ada transaksi atau cetakan yang perlu diselesaikan. Sinkronkan dan periksa semua akun di perangkat ini dahulu.',
            );
          const checkpoints = new Map<string, string | null>();
          for (const w of workspaces) {
            if (w.state.snapshot.parentWorkspaceId)
              checkpoints.set(
                w.state.snapshot.parentWorkspaceId,
                w.state.snapshot.parentLastEventId ?? null,
              );
            checkpoints.set(w.state.snapshot.id, w.state.lastEventId);
          }
          this.data.releasing = {
            key: this.d.uuid(),
            outletId,
            body: {
              deviceId,
              checkpoints: [...checkpoints].map(
                ([workspaceId, lastEventId]) => ({ workspaceId, lastEventId }),
              ),
            },
          };
          await this.save();
        });
      }
      const intent = this.data.releasing!;
      const response = await this.remote({
        path: '/offline/release',
        method: 'POST',
        body: intent.body,
        key: intent.key,
      });
      if (response.released !== true)
        throw failure(
          'Konfirmasi pelepasan belum diterima. Coba Lepaskan offline kembali.',
        );
      await this.serialized(async () => {
        this.data.disabledOutlets = [
          ...new Set([...(this.data.disabledOutlets ?? []), outletId]),
        ];
        this.data.releasing = undefined;
        await this.save();
      });
      this.message =
        'Offline sudah dilepas. Perangkat ini tetap dapat digunakan saat online.';
      return this.summary();
    } catch (error) {
      // Keep the durable intent until the server confirms release, even after restart.
      this.message = (error as Error).message;
      throw error;
    } finally {
      this.disconnecting = false;
      this.publish();
    }
  }
  private async onlineOrderChange(request: Request) {
    const { result, me, refresh } = await this.serialized(async () => {
      if (this.disconnecting || this.data.releasing)
        throw failure(
          'Pelepasan offline sedang diproses. Tunggu sampai selesai.',
        );
      const w = this.workspace();
      if (!w || w.entries.some((e) => e.status !== 'synced'))
        throw failure(
          'Sinkronkan transaksi lokal sebelum melanjutkan tindakan online.',
          503,
        );
      const me = w.state.snapshot.me;
      const requestBody = fingerprint(request);
      const completed = w.onlineResults?.find((entry) => entry.key === request.key);
      if (completed) {
        if (completed.requestBody !== requestBody)
          throw failure('Nomor permintaan telah dipakai untuk data berbeda.');
        return { result: completed.result, me, refresh: w.refreshRequired };
      }
      if (
        w.remotePending &&
        fingerprint(w.remotePending) !== requestBody
      )
        throw failure(
          'Periksa hasil transaksi sebelumnya sebelum melanjutkan.',
        );
      const pending = w.remotePending ?? {
        ...request,
        key: request.key ?? this.d.uuid(),
        requestedAt: new Date(this.d.now()).toISOString(),
      };
      w.remotePending = pending;
      if (this.storageFailed)
        throw failure('Buka ulang aplikasi untuk memeriksa penyimpanan.', 507);
      await this.save();
      let result: OfflineRow;
      try {
        result = await this.remote(pending);
      } catch (error) {
        if (
          [400, 403, 404, 409, 422].includes(Number((error as OfflineRow).status))
        ) {
          w.remotePending = undefined;
          await this.save();
        }
        this.publish();
        throw error;
      }
      w.remotePending = undefined;
      w.refreshRequired = true;
      if (pending.key) {
        w.onlineResults = [
          ...(w.onlineResults ?? []),
          { key: pending.key, requestBody, result },
        ].slice(-50);
      }
      this.message = 'Transaksi sudah tercatat. Data tablet sedang diperbarui.';
      try {
        await this.save();
      } catch {
        this.message = 'Transaksi sudah tercatat di server. Buka ulang aplikasi untuk memeriksa data tablet.';
      }
      return { result, me, refresh: !this.storageFailed };
    });
    if (refresh) {
      try {
        await this.prepare(me);
      } catch {
        this.message = 'Transaksi sudah tercatat. Pilih Coba sinkronkan untuk memperbarui data tablet.';
      }
    }
    this.publish();
    return result;
  }
  sync(retryReview = false): Promise<void> {
    if (!this.syncWork)
      this.syncWork = this.performSync(retryReview).finally(() => {
        this.syncWork = undefined;
      });
    return this.syncWork;
  }
  private async performSync(retryReview: boolean) {
    if (this.syncing || this.storageFailed) return;
    this.syncing = true;
    try {
      await this.load();
      while (true) {
        const pending = await this.serialized(() => {
          const w = this.workspace();
          const entry = w?.entries.find((e) => e.status !== 'synced');
          return w && entry && (entry.status === 'pending' || (retryReview && entry.status === 'review'))
            ? {
                key: this.data.activeKey,
                workspaceId: w.state.snapshot.id,
                entry,
              }
            : null;
        });
        if (!pending) break;
        try {
          const response = await this.remote({
            path: '/offline/replay',
            method: 'POST',
            body: {
              workspaceId: pending.workspaceId,
              event: pending.entry.event,
            },
            key: pending.entry.event.id,
          });
          if (response.eventId !== pending.entry.event.id)
            throw failure('Nomor konfirmasi sinkronisasi tidak sesuai.');
          await this.serialized(async () => {
              pending.entry.status = 'synced';
              pending.entry.error = '';
              if (response.cashReturned) {
                const workspace = this.data.workspaces[pending.key]!;
                workspace.refreshRequired = true;
                pending.entry.result.cashReturned = true;
                for (const job of workspace.jobs) {
                  if (job.paymentId === pending.entry.event.id && job.state !== 'sent') job.state = 'resolved';
                }
              }
            await this.save();
          });
          this.lastSync = new Date(this.d.now()).toISOString();
          this.message = '';
        } catch (error) {
          if ([400, 403, 404, 409, 422].includes(Number((error as OfflineRow).status)))
            await this.serialized(async () => {
              pending.entry.status = 'review';
              pending.entry.error = (error as Error).message;
              await this.save();
            });
          this.message = (error as Error).message;
          break;
        }
      }
    } finally {
      this.syncing = false;
      this.publish();
    }
  }
  private async manualPrint(orderId: string, body: OfflineRow, key: string) {
    const result = await this.serialized(async () => {
      if (this.disconnecting || this.data.releasing)
        throw failure(
          'Pelepasan offline sedang diproses. Tunggu sampai selesai.',
        );
      const w = this.workspace()!,
        target = body.target as PrintTarget;
      if (!w.state.snapshot.me.user.features.includes('receipts'))
        throw failure('Cetak struk belum diaktifkan.', 403);
      const order = w.state.orders.find((o) => o.id === orderId)!;
      if (
        !offlineOrderView(
          order,
          w.state.snapshot.settings,
        ).printTargets.includes(target)
      )
        throw failure('Tidak ada menu untuk tujuan cetak ini.', 400);
      if (w.jobs.some((j) => j.id === key))
        return { queued: true, reused: true };
      if (
        w.jobs.some(
          (j) =>
            j.orderId === orderId &&
            j.target === target &&
            ['pending', 'sending'].includes(j.state),
        )
      )
        return { queued: true, reused: true };
      if (
        w.jobs.some(
          (j) =>
            j.orderId === orderId &&
            j.target === target &&
            j.state === 'unknown',
        ) &&
        !body.confirmDuplicate
      )
        throw failure(
          'Hasil cetak sebelumnya belum pasti. Periksa kertas sebelum mencetak ulang.',
          409,
          'PRINT_RESULT_UNCERTAIN',
        );
      const items: string[] =
        target === 'customer'
          ? []
          : order.items
              .filter(
                (i: OfflineRow) =>
                  (!body.itemIds?.length || body.itemIds.includes(i.id)) &&
                  (target === 'staff' ||
                    w.state.snapshot.settings[`${target}CategoryIds`]?.includes(
                      i.category_id,
                    )),
              )
              .map((i: OfflineRow) => i.id);
      if (target !== 'customer' && !items.length)
        throw failure('Tidak ada menu untuk tiket ini.', 400);
      for (const prior of w.jobs)
        if (
          prior.orderId === orderId &&
          prior.target === target &&
          ['failed', 'unknown'].includes(prior.state)
        )
          prior.state = 'resolved';
      w.jobs.push({
        id: key,
        orderId,
        target,
        itemIds: items,
        paymentId: body.paymentId,
        receipt: offlineReceipt(w.state, orderId, body.paymentId),
        state: 'pending',
        error: '',
      });
      await this.save();
      return { queued: true };
    });
    void this.drainPrints().catch(() => {});
    this.publish();
    return result;
  }
  drainPrints(): Promise<void> {
    if (!this.printWork)
      this.printWork = this.performPrints().finally(() => {
        this.printWork = undefined;
      });
    return this.printWork;
  }
  private async performPrints() {
    if (this.printing || this.storageFailed) return;
    this.printing = true;
    try {
      await this.load();
      while (true) {
        const pending = await this.serialized(async () => {
          const w = this.workspace(),
            job = w?.jobs.find((j) => j.state === 'pending');
          if (!job || !w) return null;
          job.state = 'sending';
          await this.save();
          return { job, outletId: w.state.snapshot.me.user.outletId };
        });
        if (!pending) break;
        try {
          await this.d.print(pending.job, pending.outletId);
          await this.serialized(async () => {
            pending.job.state = 'sent';
            await this.save();
          });
        } catch (error) {
          await this.serialized(async () => {
            pending.job.state =
              (error as OfflineRow).deliveryState === 'unknown'
                ? 'unknown'
                : 'failed';
            pending.job.error = (error as Error).message;
            await this.save();
          });
        }
      }
    } finally {
      this.printing = false;
      this.publish();
    }
  }
  async tick() {
    await this.load();
    if (this.disconnecting || this.data.releasing) {
      this.publish();
      return;
    }
    await this.sync();
    void this.drainPrints().catch(() => {});
    const w = this.workspace();
    if (
      w &&
      !w.entries.some((e) => e.status !== 'synced') &&
      !w.remotePending &&
      (w.refreshRequired || this.d.now() - (w.checkedAt ?? w.preparedAt) > 60000)
    ) {
      try {
        const me = await this.remote({ path: '/auth/me', method: 'GET' });
        if (
          me.user.sub === w.state.snapshot.me.user.sub &&
          me.user.outletId === w.state.snapshot.me.user.outletId
        ) {
          if (w.refreshRequired || me.user.subscription?.activeUntil !== w.state.snapshot.me.user.subscription?.activeUntil) {
            await this.prepare(me);
            return;
          }
          const version = await this.remote({
            path: '/offline/version',
            method: 'GET',
          });
          if (version.revision !== w.state.snapshot.serverRevision)
            await this.prepare(me);
          else
            await this.serialized(async () => {
              w.checkedAt = this.d.now();
              await this.save();
            });
        }
      } catch {}
    }
    this.publish();
  }
  summary() {
    const w = this.workspace();
    const remotePending = w?.remotePending;
    return {
      ready: Boolean(w),
      offlineDeviceControls: true,
      released:
        this.data.disabledOutlets?.includes(
          this.data.activeKey.split(':')[1],
        ) ?? false,
      releasing: Boolean(this.data.releasing),
      canManageOffline: Boolean(
        this.currentMe?.user.permissions.includes('settings.manage'),
      ),
      canConfigurePrinter: canManagePrinterSettings(
        w?.state.snapshot.me ?? null,
      ),
      pending: [...(remotePending ? [{
        id: remotePending.key,
        at: remotePending.requestedAt ?? remotePending.body?.createdAt,
        path: remotePending.path,
        label: remotePending.path === '/sales' || remotePending.path.endsWith('/pay') || remotePending.path.endsWith('/confirm')
          ? 'Pembayaran online belum terkonfirmasi' : 'Perubahan online belum terkonfirmasi',
        status: 'pending',
        error: 'Pilih Coba sinkronkan untuk memastikan hasilnya.',
        total: undefined,
      }] : []), ...(w?.entries ?? [])
        .filter((e) => e.status !== 'synced')
        .map((e) => ({
          id: e.event.id,
          at: e.event.occurredAt,
          path: e.event.path,
          label:
            e.event.path === '/sales'
              ? e.event.body?.method === 'edc'
                ? 'Pembayaran EDC'
                : e.event.body?.method === 'qris_static'
                  ? 'Pembayaran QRIS'
                  : 'Pembayaran tunai'
              : e.event.path.endsWith('/pay')
                ? e.event.body?.method === 'qris_static'
                  ? 'Pembayaran tagihan QRIS'
                  : 'Pembayaran tagihan'
                : e.event.path === '/table-orders'
                  ? 'Pesanan baru'
                  : e.event.path.endsWith('/close')
                    ? 'Tutup shift'
                    : e.event.path.endsWith('/cash')
                      ? 'Kas masuk / keluar'
                      : e.event.path === '/shifts'
                        ? 'Buka shift'
                        : 'Perubahan tagihan',
          status: e.status,
          error: e.error,
          total: e.result.total ?? e.result.grand_total,
        }))],
      prints: (w?.jobs ?? [])
        .filter((j) => ['pending', 'failed', 'unknown'].includes(j.state))
        .map((j) => ({
          id: j.id,
          orderId: j.orderId,
          target: j.target,
          state: j.state,
          error: j.error,
        })),
      message: this.message,
    };
  }
}
