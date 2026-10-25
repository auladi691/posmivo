import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  clearToken,
  loadSession,
  receiptHtml,
  request,
  Row,
  rupiah,
  saveBase,
  saveToken,
  uuid,
} from '../lib/api';
import { Button, Input, s } from '../lib/ui';
import {
  buildEscPosDocument,
  defaultPrinterSettings,
  directPrintingAvailable,
  loadPrinterSettings,
  pairedBluetoothPrinters,
  printerState,
  printDirect,
  savePrinterSettings,
  type PrinterSettings,
  type PrinterTarget,
} from '../lib/printer';
import { PrinterSettingsPanel } from '../lib/printer-settings';
import type { BondedPrinter } from 'expo-pos-printer';

export default function PosHome() {
  const { width } = useWindowDimensions();
  const [base, setBase] = useState('http://10.0.2.2:4000'),
    [token, setToken] = useState(''),
    [me, setMe] = useState<Row | null>(null);
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('menu'),
    [products, setProducts] = useState<Row[]>([]),
    [categories, setCategories] = useState<Row[]>([]),
    [search, setSearch] = useState(''),
    [cart, setCart] = useState<Row[]>([]);
  const [shift, setShift] = useState<Row | null>(null),
    [orders, setOrders] = useState<Row[]>([]),
    [tableOrders, setTableOrders] = useState<Row[]>([]),
    [modal, setModal] = useState('');
  const [quote, setQuote] = useState<Row | null>(null),
    [amount, setAmount] = useState(''),
    [reason, setReason] = useState('');
  const [method, setMethod] = useState('cash'),
    [confirmed, setConfirmed] = useState(false),
    [reference, setReference] = useState('');
  const [optionProduct, setOptionProduct] = useState<Row | null>(null),
    [optionIds, setOptionIds] = useState<string[]>([]);
  const [pending, setPending] = useState<Row | null>(null),
    [receipt, setReceipt] = useState<Row | null>(null),
    [lastSync, setLastSync] = useState('');
  const [orderType, setOrderType] = useState('takeaway'),
    [tableNumber, setTableNumber] = useState(''),
    [guestCount, setGuestCount] = useState('1'),
    [tablePayment, setTablePayment] = useState<Row | null>(null),
    [note, setNote] = useState('');
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>(
      defaultPrinterSettings,
    ),
    [pairedPrinters, setPairedPrinters] = useState<BondedPrinter[]>([]),
    [printerMessage, setPrinterMessage] = useState(''),
    [printerOnline, setPrinterOnline] = useState(false);
  const locked = useRef(false),
    hydrated = useRef(false),
    printWorker = useRef(false);
  const can = (key: string) => me?.user.permissions.includes(key),
    has = (key: string) => me?.user.features.includes(key);
  const scope = me ? me.user.sub + '-' + me.user.outletId : '';
  const api = (path: string, verb = 'GET', body?: unknown, key?: string) =>
    request(base, token, path, verb, body, key);
  async function refresh(useToken = token, useBase = base) {
    const context = await request(useBase, useToken, '/auth/me');
    const [catalog, shifts, sales, tables] = await Promise.all([
      context.user.features.includes('catalog')
        ? request(useBase, useToken, '/catalog?sellable=true')
        : Promise.resolve({ products: [] }),
      context.user.permissions.includes('sales.create')
        ? request(useBase, useToken, '/shifts')
        : Promise.resolve({ shifts: [] }),
      context.user.permissions.includes('catalog.read')
        ? request(useBase, useToken, '/sales')
        : Promise.resolve({ orders: [] }),
      context.user.permissions.includes('sales.create')
        ? request(useBase, useToken, '/table-orders')
        : Promise.resolve({ orders: [] }),
    ]);
    setMe(context);
    setProducts(catalog.products);
    setCategories(catalog.categories ?? []);
    setShift(
      shifts.shifts.find(
        (s: Row) => s.user_id === context.user.sub && !s.closed_at,
      ) ?? null,
    );
    setOrders(sales.orders);
    setTableOrders(tables.orders);
    setLastSync(new Date().toLocaleTimeString('id-ID'));
    return context;
  }
  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
      if ((e as Row).status === 401) {
        setMe(null);
        setToken('');
        setModal('');
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    loadSession()
      .then(async (session) => {
        setBase(session.base);
        setToken(session.token);
        if (session.token)
          try {
            await refresh(session.token, session.base);
          } catch {
            setToken('');
          }
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!scope) return;
    hydrated.current = false;
    Promise.all([
      AsyncStorage.getItem('cart-' + scope),
      AsyncStorage.getItem('pending-' + scope),
    ])
      .then(([c, p]) => {
        setCart(c ? JSON.parse(c) : []);
        setPending(p ? JSON.parse(p) : null);
        hydrated.current = true;
        if (p) setModal('pay');
      })
      .catch((e) => setError(e.message));
  }, [scope]);
  useEffect(() => {
    if (!me?.user.outletId) return;
    loadPrinterSettings(me.user.outletId)
      .then(setPrinterSettings)
      .catch((e) => setPrinterMessage((e as Error).message));
  }, [me?.user.outletId]);
  useEffect(() => {
    if (scope && hydrated.current)
      void AsyncStorage.setItem('cart-' + scope, JSON.stringify(cart));
  }, [cart, scope]);
  useEffect(() => {
    if (!me) return;
    const timer = setInterval(() => {
      if (!locked.current)
        refresh().catch((e) => {
          setLastSync('Terputus · hubungkan kembali');
          if (e.status === 401) {
            setMe(null);
            setToken('');
            setModal('');
          }
        });
    }, 15000);
    return () => clearInterval(timer);
  }, [token, scope, base]);
  function add(product: Row, ids: string[] = []) {
    const key = product.id + ':' + [...ids].sort().join(','),
      options = product.options.filter((o: Row) => ids.includes(o.id));
    setCart((c) =>
      c.some((x) => x.key === key)
        ? c.map((x) => (x.key === key ? { ...x, quantity: x.quantity + 1 } : x))
        : [...c, { key, product, options, quantity: 1 }],
    );
    setOptionProduct(null);
    setOptionIds([]);
    setModal('');
  }
  const items = cart.map((c) => ({
    productId: c.product.id,
    quantity: c.quantity,
    optionIds: c.options.map((o: Row) => o.id),
  }));
  async function registerDevice() {
    let deviceId = await AsyncStorage.getItem('device-' + me!.user.outletId);
    if (!deviceId) {
      deviceId = uuid();
      await AsyncStorage.setItem('device-' + me!.user.outletId, deviceId);
    }
    await api('/devices', 'POST', {
      id: deviceId,
      name: 'Tablet Android',
      platform: 'android',
    });
    return deviceId;
  }
  async function runPrintJob(job: Row, settings = printerSettings) {
    const target = job.target as PrinterTarget;
    const profile = settings[target];
    let receiptData =
      job.kind === 'test'
        ? undefined
        : await api(`/sales/${job.order_id}/receipt`);
    if (target === 'staff' && receiptData && profile.categoryIds.length > 0) {
      const allowed = new Set(profile.categoryIds);
      receiptData = {
        ...receiptData,
        items: receiptData.items.filter((item: Row) =>
          allowed.has(item.category_id),
        ),
      };
      if (!receiptData.items.length) return;
    }
    const bytes = buildEscPosDocument({
      target,
      paperWidth: profile.paperWidth,
      job,
      receipt: receiptData,
    });
    for (let copy = 0; copy < profile.copies; copy += 1)
      await printDirect(profile, bytes);
  }
  useEffect(() => {
    if (!me?.user.outletId || !token) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      if (cancelled || printWorker.current) return;
      printWorker.current = true;
      let job: Row | null = null;
      try {
        const deviceId = await registerDevice();
        const customer = printerState(printerSettings.customer);
        const staff = printerState(printerSettings.staff);
        const direct = directPrintingAvailable();
        const supportedTargets = (
          [
            ['customer', customer, printerSettings.customer],
            ['staff', staff, printerSettings.staff],
          ] as const
        )
          .filter(
            ([, state, profile]) =>
              direct &&
              state.configured &&
              profile.connection !== 'system' &&
              profile.enabled,
          )
          .map(([target]) => target);
        await api('/print-agent/heartbeat', 'POST', {
          deviceId,
          appVersion: '0.1.0',
          status:
            direct && supportedTargets.length === 2
              ? 'ready'
              : supportedTargets.length
                ? 'degraded'
                : 'offline',
          lastError: printerMessage,
          printers: { customer, staff },
        });
        setPrinterOnline(direct && supportedTargets.length > 0);
        if (!supportedTargets.length) return;
        const claimed = await api('/print-jobs/claim', 'POST', {
          deviceId,
          targets: supportedTargets,
        });
        job = claimed.job;
        if (!job) return;
        await runPrintJob(job, printerSettings);
        await api(`/print-jobs/${job.id}/complete`, 'POST', { deviceId });
        setPrinterMessage('');
      } catch (e) {
        const message = (e as Error).message;
        setPrinterMessage(message);
        setPrinterOnline(false);
        if (job)
          try {
            const deviceId = await AsyncStorage.getItem(
              'device-' + me.user.outletId,
            );
            if (deviceId)
              await api(`/print-jobs/${job.id}/fail`, 'POST', {
                deviceId,
                error: message,
              });
          } catch {
            // The server reclaims a processing job after the claim timeout.
          }
      } finally {
        printWorker.current = false;
        if (!cancelled) timer = setTimeout(poll, 3000);
      }
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [me?.user.outletId, token, base, printerSettings]);

  async function findBluetoothPrinters() {
    await run(async () => {
      setPairedPrinters(await pairedBluetoothPrinters());
    });
  }

  async function savePrinters() {
    await run(async () => {
      const customer = printerSettings.customer;
      const staff = printerSettings.staff;
      if (
        customer.enabled &&
        customer.connection === 'bluetooth' &&
        !customer.bluetoothAddress
      )
        throw new Error('Pilih printer Bluetooth untuk struk pelanggan.');
      if (staff.enabled && staff.connection === 'lan' && !staff.host.trim())
        throw new Error('Isi alamat IP TM-T82X untuk tiket staf.');
      const saved = await savePrinterSettings(
        me!.user.outletId,
        printerSettings,
      );
      setPrinterSettings(saved);
      setPrinterMessage('Pengaturan printer tersimpan di tablet ini.');
    });
  }

  async function testPrinter(target: PrinterTarget) {
    await run(async () => {
      const profile = printerSettings[target];
      const bytes = buildEscPosDocument({
        target,
        paperWidth: profile.paperWidth,
        job: {
          kind: 'test',
          payload: {
            message: 'Tes printer berhasil',
            createdAt: new Date().toISOString(),
          },
        },
      });
      await printDirect(profile, bytes);
      setPrinterMessage(`${profile.name} berhasil mencetak halaman tes.`);
    });
  }
  async function addToTable() {
    await run(async () => {
      if (!cart.length) throw new Error('Pilih menu untuk pesanan meja.');
      if (!tableNumber.trim())
        throw new Error('Isi nomor meja terlebih dahulu.');
      const deviceId = await registerDevice();
      await api('/table-orders', 'POST', {
        items,
        discount: 0,
        orderType: 'dine_in',
        tableNumber,
        guestCount: Number(guestCount) || 1,
        note,
        deviceId,
      });
      setCart([]);
      setNote('');
      await refresh();
    });
  }
  function chooseTablePayment(order: Row) {
    setTablePayment(order);
    setQuote({
      subtotal: Number(order.subtotal),
      discountTotal: Number(order.discount_total),
      serviceTotal: Number(order.service_total),
      taxTotal: Number(order.tax_total),
      grandTotal: Number(order.grand_total),
    });
    setAmount(String(order.grand_total));
    setMethod(has('payments.cash') ? 'cash' : 'qris_static');
    setConfirmed(false);
    setReference('');
    setModal('pay');
  }
  async function pay() {
    await run(async () => {
      if (tablePayment) {
        const deviceId = await registerDevice();
        const result = await api(
          `/table-orders/${tablePayment.id}/pay`,
          'POST',
          {
            deviceId,
            method,
            tendered: Number(amount),
            confirmed,
            reference,
            expectedTotal: quote!.grandTotal,
          },
        );
        setTablePayment(null);
        setQuote(null);
        setModal('');
        setReceipt(result);
        await refresh();
        return;
      }
      let p = pending;
      if (!p) {
        const deviceId = await registerDevice();
        p = {
          key: uuid(),
          body: {
            items,
            discount: 0,
            orderType,
            tableNumber,
            note,
            transactionId: uuid(),
            deviceId,
            createdAt: new Date().toISOString(),
            method,
            tendered: Number(amount),
            confirmed,
            reference,
            expectedTotal: quote!.grandTotal,
          },
        };
        await AsyncStorage.setItem('pending-' + scope, JSON.stringify(p));
        setPending(p);
      }
      try {
        const result = await api('/sales', 'POST', p.body, p.key);
        await AsyncStorage.removeItem('pending-' + scope);
        setPending(null);
        setCart([]);
        setTableNumber('');
        setNote('');
        setModal('');
        setReceipt(result);
        await refresh();
      } catch (e) {
        if ([400, 403, 404, 409, 422].includes((e as Row).status)) {
          await AsyncStorage.removeItem('pending-' + scope);
          setPending(null);
        }
        throw e;
      }
    });
  }
  async function print(orderId: string, pdf = false, ticket = false) {
    await run(async () => {
      const data = await api('/sales/' + orderId + '/receipt');
      const html = receiptHtml(data, ticket);
      if (pdf) {
        const file = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync())
          await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf' });
      } else await Print.printAsync({ html });
    });
  }
  if (!me)
    return (
      <SafeAreaView style={s.screen}>
        <ScrollView contentContainerStyle={s.login}>
          <Text style={s.brand}>K / Kedai</Text>
          <Text style={s.title}>Masuk ke kasir.</Text>
          <Text style={s.muted}>
            Siapkan kedai melalui backoffice, lalu gunakan akun kasir di tablet
            ini.
          </Text>
          <Input
            label="Alamat API"
            value={base}
            onChangeText={setBase}
            autoCapitalize="none"
            placeholder="https://api.kedai-anda.id"
          />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Input
            label="Kata sandi"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          {!!error && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          <Button
            primary
            disabled={busy}
            title={busy ? 'Menghubungkan…' : 'Masuk'}
            onPress={() =>
              void run(async () => {
                const result = await request(base, '', '/auth/login', 'POST', {
                  email,
                  password,
                });
                await saveToken(result.accessToken);
                await saveBase(base);
                setToken(result.accessToken);
                setPassword('');
                await refresh(result.accessToken);
              })
            }
          />
        </ScrollView>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.topbar}>
        <View>
          <Text style={s.brand}>{me.organization.name}</Text>
          <Text style={s.muted}>
            {me.outlets.find((o: Row) => o.id === me.user.outletId)?.name} ·{' '}
            {me.user.displayName}
          </Text>
        </View>
        <View style={s.row}>
          <Text style={s.small}>Sinkron {lastSync}</Text>
          <Button
            title="Muat ulang"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                await refresh();
              })
            }
          />
          <Button title="Outlet" onPress={() => setModal('outlet')} />
          <Button
            title={printerOnline ? 'Printer siap' : 'Atur printer'}
            onPress={() => {
              setModal('printer');
              if (printerSettings.customer.connection === 'bluetooth')
                void findBluetoothPrinters();
            }}
          />
          <Button
            title="Keluar"
            onPress={() =>
              void run(async () => {
                if (pending)
                  throw new Error(
                    'Selesaikan pembayaran tertunda sebelum keluar.',
                  );
                await api('/auth/logout', 'POST', {});
                await clearToken();
                setToken('');
                setMe(null);
              })
            }
          />
        </View>
      </View>
      <View style={s.tabs}>
        {[
          ['menu', 'Kasir'],
          ['orders', 'Pesanan'],
          ['shift', 'Shift & kas'],
        ]
          .filter(([key]) => key === 'orders' || can('sales.create'))
          .map(([key, label]) => (
            <Button
              key={key}
              title={label!}
              primary={tab === key}
              onPress={() => setTab(key!)}
            />
          ))}
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {!!printerMessage && modal !== 'printer' && (
        <Text accessibilityRole="alert" style={s.warning}>
          Printer: {printerMessage}
        </Text>
      )}
      {receipt && (
        <View style={s.success}>
          <Text style={s.bold}>
            {receipt.orderNumber} · Dibayar. Kembalian {rupiah(receipt.change)}
          </Text>
          {has('receipts') && (
            <View style={s.row}>
              <Button
                title="Cetak struk"
                onPress={() => void print(receipt.id)}
              />
              <Button
                title="PDF"
                onPress={() => void print(receipt.id, true)}
              />
            </View>
          )}
          <Button title="Tutup" onPress={() => setReceipt(null)} />
        </View>
      )}
      {tab === 'menu' ? (
        <View style={[s.pos, width < 800 && s.column]}>
          <ScrollView style={s.catalog} contentContainerStyle={{ padding: 24 }}>
            <Text style={s.title}>Pesanan baru.</Text>
            <Input label="Cari menu" value={search} onChangeText={setSearch} />
            <View style={s.grid}>
              {products
                .filter(
                  (p) =>
                    p.active &&
                    p.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((p) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={'Tambah ' + p.name}
                    disabled={!!pending}
                    style={s.product}
                    key={p.id}
                    onPress={() => {
                      if (p.options.length) {
                        setOptionProduct(p);
                        setOptionIds([]);
                        setModal('options');
                      } else add(p);
                    }}
                  >
                    {!!p.image_url && (
                      <Image
                        source={{ uri: p.image_url }}
                        style={s.productImage}
                      />
                    )}
                    <Text style={s.kicker}>{p.sku}</Text>
                    <Text style={s.productName}>{p.name}</Text>
                    <Text>{rupiah(p.price)}</Text>
                  </Pressable>
                ))}
            </View>
            {!products.length && (
              <Text style={s.muted}>
                Belum ada menu aktif. Tambahkan dari backoffice.
              </Text>
            )}
          </ScrollView>
          <ScrollView
            style={[s.cart, width < 800 && { width: '100%' }]}
            contentContainerStyle={{ padding: 24 }}
          >
            <Text style={s.subtitle}>Pesanan</Text>
            <View style={s.row}>
              <Button
                title="Bawa pulang"
                primary={orderType === 'takeaway'}
                disabled={!!pending}
                onPress={() => {
                  setOrderType('takeaway');
                  setTableNumber('');
                }}
              />
              <Button
                title="Di sini"
                primary={orderType === 'dine_in'}
                disabled={!!pending}
                onPress={() => setOrderType('dine_in')}
              />
            </View>
            {orderType === 'dine_in' && (
              <>
                <Input
                  label="Nomor meja"
                  value={tableNumber}
                  onChangeText={setTableNumber}
                  editable={!pending}
                  maxLength={24}
                  placeholder="Contoh: 12 atau Teras A"
                />
                <Input
                  label="Jumlah tamu"
                  value={guestCount}
                  onChangeText={setGuestCount}
                  editable={!pending}
                  keyboardType="numeric"
                  maxLength={2}
                />
              </>
            )}
            {cart.map((c) => (
              <View key={c.key} style={s.cartLine}>
                <Text style={s.bold}>{c.product.name}</Text>
                <Text style={s.small}>
                  {c.options.map((o: Row) => o.name).join(', ')}
                </Text>
                <View style={s.between}>
                  <View style={s.row}>
                    <Button
                      title="−"
                      disabled={!!pending}
                      onPress={() =>
                        setCart(
                          cart.flatMap((x) =>
                            x.key === c.key
                              ? x.quantity > 1
                                ? [{ ...x, quantity: x.quantity - 1 }]
                                : []
                              : [x],
                          ),
                        )
                      }
                    />
                    <Text>{c.quantity}</Text>
                    <Button
                      title="+"
                      disabled={!!pending}
                      onPress={() =>
                        setCart(
                          cart.map((x) =>
                            x.key === c.key
                              ? { ...x, quantity: x.quantity + 1 }
                              : x,
                          ),
                        )
                      }
                    />
                  </View>
                  <Text>
                    {rupiah(
                      (Number(c.product.price) +
                        c.options.reduce(
                          (total: number, o: Row) => total + Number(o.price),
                          0,
                        )) *
                        c.quantity,
                    )}
                  </Text>
                </View>
              </View>
            ))}
            {!cart.length && (
              <Text style={[s.muted, { marginVertical: 36 }]}>
                Pilih menu untuk memulai pesanan.
              </Text>
            )}
            <Input
              label="Catatan pesanan"
              value={note}
              onChangeText={setNote}
              editable={!pending}
            />
            <Button
              primary
              title={
                pending
                  ? 'Periksa pembayaran tertunda'
                  : orderType === 'dine_in'
                    ? 'Simpan ke tagihan meja'
                    : 'Periksa & bayar'
              }
              disabled={busy || (!cart.length && !pending)}
              onPress={() =>
                pending
                  ? setModal('pay')
                  : orderType === 'dine_in'
                    ? void addToTable()
                    : void run(async () => {
                        setTablePayment(null);
                        const q = await api('/sales/quote', 'POST', {
                          items,
                          discount: 0,
                          orderType,
                          tableNumber,
                          note,
                        });
                        setQuote(q);
                        setAmount(String(q.grandTotal));
                        setMethod(
                          has('payments.cash') ? 'cash' : 'qris_static',
                        );
                        setConfirmed(false);
                        setReference('');
                        setModal('pay');
                      })
              }
            />
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: '#ded8ce',
                marginTop: 24,
                paddingTop: 16,
              }}
            >
              <Text style={s.subtitle}>
                Tagihan meja aktif · {tableOrders.length}
              </Text>
              {!tableOrders.length && (
                <Text style={s.muted}>
                  Belum ada pesanan yang menunggu pembayaran.
                </Text>
              )}
              {tableOrders.map((order) => (
                <View style={s.order} key={order.id}>
                  <View>
                    <Text style={s.bold}>
                      Meja {order.table_number} · {rupiah(order.grand_total)}
                    </Text>
                    <Text style={s.muted}>
                      {order.guest_count} tamu · {order.item_count} item · belum
                      dibayar
                    </Text>
                  </View>
                  <View style={s.row}>
                    <Button
                      title="Tambah"
                      disabled={busy || !!pending}
                      onPress={() => {
                        setOrderType('dine_in');
                        setTableNumber(order.table_number);
                        setGuestCount(String(order.guest_count));
                      }}
                    />
                    <Button
                      primary
                      title="Bayar"
                      disabled={busy || !!pending}
                      onPress={() => chooseTablePayment(order)}
                    />
                  </View>
                </View>
              ))}
            </View>
            {has('shifts') && !shift && (
              <Text style={s.warning}>
                Buka shift sebelum menerima pembayaran.
              </Text>
            )}
          </ScrollView>
        </View>
      ) : tab === 'orders' ? (
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          <Text style={s.title}>Pesanan.</Text>
          {orders.map((o) => (
            <View style={s.order} key={o.id}>
              <View>
                <Text style={s.bold}>
                  {o.order_number} · {rupiah(o.grand_total)}
                </Text>
                <Text style={s.muted}>
                  {o.status} · {o.fulfillment} ·{' '}
                  {o.order_type === 'dine_in'
                    ? `Di sini · Meja ${o.table_number}`
                    : 'Bawa pulang'}
                </Text>
                <Text>{o.note}</Text>
              </View>
              <View style={s.row}>
                {has('receipts') && (
                  <>
                    <Button title="Struk" onPress={() => void print(o.id)} />
                    <Button
                      title="Tiket"
                      onPress={() => void print(o.id, false, true)}
                    />
                  </>
                )}
                {o.status === 'paid' && o.fulfillment !== 'served' && (
                  <Button
                    primary
                    title={
                      (
                        {
                          queued: 'Siapkan',
                          preparing: 'Tandai siap',
                          ready: 'Selesai',
                        } as Row
                      )[o.fulfillment]
                    }
                    onPress={() =>
                      void run(async () => {
                        await api('/sales/' + o.id + '/fulfillment', 'POST', {
                          status: (
                            {
                              queued: 'preparing',
                              preparing: 'ready',
                              ready: 'served',
                            } as Row
                          )[o.fulfillment],
                        });
                        await refresh();
                      })
                    }
                  />
                )}
              </View>
            </View>
          ))}
          {!orders.length && <Text style={s.muted}>Belum ada pesanan.</Text>}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 32, maxWidth: 700 }}>
          <Text style={s.title}>Shift & kas.</Text>
          {shift ? (
            <>
              <Text style={s.subtitle}>Shift sedang berjalan</Text>
              <Text style={s.muted}>
                Kas awal: {rupiah(shift.opening_cash)}
              </Text>
              <Text style={s.muted}>
                Penjualan tunai: {rupiah(shift.cash_sales)}
              </Text>
              <Text style={s.muted}>
                Pergerakan kas: {rupiah(shift.cash_movements)}
              </Text>
              <Text style={[s.subtitle, { marginVertical: 24 }]}>
                Kas seharusnya{' '}
                {rupiah(
                  Number(shift.opening_cash) +
                    Number(shift.cash_sales) +
                    Number(shift.cash_movements),
                )}
              </Text>
              <View style={s.row}>
                <Button
                  title="Kas masuk / keluar"
                  onPress={() => {
                    setAmount('');
                    setReason('');
                    setModal('cash');
                  }}
                />
                <Button
                  primary
                  title="Tutup shift"
                  onPress={() => {
                    setAmount('');
                    setReason('');
                    setModal('close');
                  }}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={s.muted}>
                Hitung saldo awal laci sebelum mulai berjualan.
              </Text>
              <Button
                primary
                title="Buka shift"
                disabled={!has('shifts')}
                onPress={() => {
                  setAmount('');
                  setModal('open');
                }}
              />
            </>
          )}
        </ScrollView>
      )}
      <Modal
        visible={!!modal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busy) {
            setModal('');
            setTablePayment(null);
          }
        }}
      >
        <View style={s.overlay}>
          <View style={s.dialog}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={s.between}>
                <Text style={s.subtitle}>
                  {modal === 'pay' && tablePayment
                    ? `Bayar Meja ${tablePayment.table_number}`
                    : (
                        {
                          pay: 'Terima pembayaran',
                          options: optionProduct?.name,
                          open: 'Buka shift',
                          close: 'Tutup shift',
                          cash: 'Pergerakan kas',
                          outlet: 'Pilih outlet',
                          printer: 'Pengaturan printer',
                        } as Row
                      )[modal]}
                </Text>
                <Button
                  title="Tutup"
                  disabled={busy}
                  onPress={() => {
                    setModal('');
                    setTablePayment(null);
                  }}
                />
              </View>
              {!!error && <Text style={s.error}>{error}</Text>}
              {modal === 'printer' && (
                <>
                  {!!printerMessage && (
                    <Text style={s.warning}>{printerMessage}</Text>
                  )}
                  <PrinterSettingsPanel
                    value={printerSettings}
                    paired={pairedPrinters}
                    categories={categories}
                    busy={busy}
                    onChange={setPrinterSettings}
                    onFindBluetooth={() => void findBluetoothPrinters()}
                    onSave={() => void savePrinters()}
                    onTest={(target) => void testPrinter(target)}
                  />
                </>
              )}
              {modal === 'outlet' &&
                me.outlets.map((o: Row) => (
                  <View key={o.id} style={{ marginTop: 12 }}>
                    <Button
                      title={o.name}
                      disabled={busy || !!pending}
                      primary={o.id === me.user.outletId}
                      onPress={() =>
                        void run(async () => {
                          const result = await api('/auth/switch', 'POST', {
                            outletId: o.id,
                          });
                          await saveToken(result.accessToken);
                          setToken(result.accessToken);
                          await refresh(result.accessToken);
                          setModal('');
                        })
                      }
                    />
                  </View>
                ))}
              {modal === 'options' && optionProduct && (
                <>
                  {optionProduct.options.map((o: Row) => (
                    <View style={s.option} key={o.id}>
                      <Switch
                        value={optionIds.includes(o.id)}
                        onValueChange={(on) =>
                          setOptionIds(
                            on
                              ? [...optionIds, o.id]
                              : optionIds.filter((id) => id !== o.id),
                          )
                        }
                      />
                      <Text>
                        {o.name} · +{rupiah(o.price)}
                      </Text>
                    </View>
                  ))}
                  <Button
                    primary
                    title="Tambah ke pesanan"
                    onPress={() => add(optionProduct, optionIds)}
                  />
                </>
              )}
              {modal === 'pay' &&
                (pending ? (
                  <>
                    <Text style={s.muted}>
                      Respons transaksi sebelumnya belum dipastikan. Kirim ulang
                      dengan identitas transaksi yang sama.
                    </Text>
                    <Text style={s.subtitle}>
                      {rupiah(pending.body.expectedTotal)}
                    </Text>
                    <Button
                      primary
                      disabled={busy}
                      title={busy ? 'Memastikan…' : 'Periksa / kirim ulang'}
                      onPress={() => void pay()}
                    />
                  </>
                ) : (
                  quote && (
                    <>
                      <View style={{ marginVertical: 20 }}>
                        <Text style={s.muted}>
                          Subtotal {rupiah(quote.subtotal)}
                        </Text>
                        <Text style={s.muted}>
                          Layanan {rupiah(quote.serviceTotal)} · Pajak{' '}
                          {rupiah(quote.taxTotal)}
                        </Text>
                        <Text style={s.title}>{rupiah(quote.grandTotal)}</Text>
                      </View>
                      <View style={s.row}>
                        {has('payments.cash') && (
                          <Button
                            title="Tunai"
                            primary={method === 'cash'}
                            onPress={() => setMethod('cash')}
                          />
                        )}
                        {has('payments.qris_static') && (
                          <Button
                            title="QRIS"
                            primary={method === 'qris_static'}
                            onPress={() => setMethod('qris_static')}
                          />
                        )}
                      </View>
                      {method === 'cash' ? (
                        <>
                          <Input
                            label="Uang diterima (Rp)"
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
                          />
                          <Text style={s.muted}>
                            Kembalian{' '}
                            {rupiah(
                              Math.max(0, Number(amount) - quote.grandTotal),
                            )}
                          </Text>
                        </>
                      ) : (
                        <>
                          {!!me.organization.settings.qrisImageUrl && (
                            <Image
                              source={{
                                uri: me.organization.settings.qrisImageUrl,
                              }}
                              style={{
                                width: 240,
                                height: 240,
                                alignSelf: 'center',
                                margin: 20,
                              }}
                              resizeMode="contain"
                            />
                          )}
                          <Input
                            label="Referensi pembayaran (opsional)"
                            value={reference}
                            onChangeText={setReference}
                          />
                          <View style={s.option}>
                            <Switch
                              value={confirmed}
                              onValueChange={setConfirmed}
                            />
                            <Text style={{ flex: 1 }}>
                              Dana sudah masuk di aplikasi merchant.
                            </Text>
                          </View>
                        </>
                      )}
                      <Button
                        primary
                        title={busy ? 'Mencatat…' : 'Konfirmasi pembayaran'}
                        disabled={
                          busy ||
                          (!has('payments.cash') &&
                            !has('payments.qris_static')) ||
                          (method === 'cash'
                            ? Number(amount) < quote.grandTotal
                            : !confirmed)
                        }
                        onPress={() => void pay()}
                      />
                    </>
                  )
                ))}
              {['open', 'close', 'cash'].includes(modal) && (
                <>
                  <Input
                    label={
                      modal === 'open'
                        ? 'Kas awal (Rp)'
                        : modal === 'close'
                          ? 'Kas aktual (Rp)'
                          : 'Nominal (+ masuk / − keluar)'
                    }
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="numbers-and-punctuation"
                  />
                  {modal !== 'open' && (
                    <Input
                      label="Catatan / alasan"
                      value={reason}
                      onChangeText={setReason}
                    />
                  )}
                  <Button
                    primary
                    title="Simpan"
                    disabled={busy || amount === ''}
                    onPress={() =>
                      void run(async () => {
                        await api(
                          modal === 'open'
                            ? '/shifts'
                            : '/shifts/' +
                                shift!.id +
                                '/' +
                                (modal === 'close' ? 'close' : 'cash'),
                          'POST',
                          modal === 'open'
                            ? { openingCash: Number(amount) }
                            : modal === 'close'
                              ? { closingCash: Number(amount), note: reason }
                              : { amount: Number(amount), reason },
                        );
                        setModal('');
                        await refresh();
                      })
                    }
                  />
                </>
              )}
            </ScrollView>
            {busy && (
              <ActivityIndicator color="#9d3f25" style={{ marginTop: 12 }} />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
