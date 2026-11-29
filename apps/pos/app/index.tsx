import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Image,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Print from 'expo-print';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import {
  discoverLanPrinters,
  type BondedPrinter,
  type LanPrinter,
} from 'expo-pos-printer';
import { Button, s } from '../lib/ui';
import { PrinterSettingsPanel } from '../lib/printer-settings';
import { printTargetLabels } from '@pos/contracts';
import {
  defaultPrinterSettings,
  loadPrinterSettings,
  pairedBluetoothPrinters,
  savePrinterSettings,
  validatePrinterSettings,
  type PrinterSettings,
  type PrinterTarget,
} from '../lib/printer';
import {
  currentUser,
  initialAgentStatus,
  printDocument,
  readyTargets,
  startPrintAgent,
  webApi,
  type AgentStatus,
  type Row,
} from '../lib/print-agent';
import { OfflineTerminal } from '../lib/offline-terminal';
import { waitForStartupShell } from '../lib/shell-refresh';
import {
  readOfflineDocument,
  writeOfflineDocument,
  installOfflineShell,
  prepareOfflineShell,
} from 'expo-pos-printer';
import * as Crypto from 'expo-crypto';
import { registerDevice } from '../lib/print-agent';
import { canManagePrinterSettings } from '../lib/printer-access';
import {
  injectedAfterLoad,
  injectedBeforeLoad,
  parseBridgeMessage,
  WEB_URL,
  APP_VERSION,
  withBaseHref,
} from '../lib/web-bridge';

const WEB_ORIGIN = new URL(WEB_URL).origin;
const offlineStoreKey = Crypto.digestStringAsync(
  Crypto.CryptoDigestAlgorithm.SHA256,
  WEB_ORIGIN,
).then((hash) => `terminal-v1:${hash}`);
const toast = (message: string) =>
  ToastAndroid.show(message, ToastAndroid.LONG);
const launchSymbol = require('../../web/public/images/brand/posmivo-symbol-inverse-512.png');

function LaunchSplash() {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const isWide = width >= 640;
  const tileSize = isWide ? 82 : width < 360 ? 64 : 72;
  const signalProgress = useSharedValue(0.18);

  useEffect(() => {
    if (reduceMotion) {
      signalProgress.value = 1;
      return;
    }
    signalProgress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
        withTiming(0.28, { duration: 600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [reduceMotion, signalProgress]);

  const signalBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: signalProgress.value }],
  }));

  return (
    <Animated.View
      accessibilityLabel="Memuat HalmitPOS"
      accessibilityRole="progressbar"
      accessible
      pointerEvents="none"
      exiting={reduceMotion ? undefined : FadeOut.duration(220)}
      style={splashStyles.screen}
    >
      <View style={[splashStyles.lockup, isWide && splashStyles.lockupWide]}>
        <Animated.View
          entering={
            reduceMotion
              ? undefined
              : ZoomIn.duration(420).springify().damping(16).stiffness(190)
          }
          style={[
            splashStyles.emblemTile,
            {
              width: tileSize,
              height: tileSize,
              borderRadius: Math.round(tileSize * 0.29),
            },
          ]}
        >
          <Image
            source={launchSymbol}
            resizeMode="contain"
            style={{ width: tileSize * 0.66, height: tileSize * 0.66 }}
            accessible={false}
          />
        </Animated.View>
        <Animated.View
          entering={
            reduceMotion
              ? undefined
              : FadeInDown.delay(180).duration(380).easing(Easing.out(Easing.cubic))
          }
          style={[
            splashStyles.wordmarkGroup,
            isWide && splashStyles.wordmarkGroupWide,
          ]}
        >
          <Text
            style={[
              splashStyles.wordmark,
              { fontSize: isWide ? 46 : width < 360 ? 28 : 34 },
            ]}
          >
            HalmitPOS
          </Text>
          <Text style={splashStyles.tagline}>SMART POS</Text>
        </Animated.View>
      </View>
      <Animated.View
        entering={reduceMotion ? undefined : FadeIn.delay(240).duration(280)}
        style={[splashStyles.signalTrack, { width: isWide ? 124 : 96 }]}
      >
        <Animated.View style={[splashStyles.signalFill, signalBarStyle]} />
      </Animated.View>
    </Animated.View>
  );
}

const splashStyles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    backgroundColor: '#ececee',
    paddingHorizontal: 24,
  },
  lockup: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  lockupWide: {
    flexDirection: 'row',
    gap: 20,
  },
  emblemTile: {
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  wordmarkGroup: {
    alignItems: 'center',
    gap: 4,
  },
  wordmarkGroupWide: {
    alignItems: 'flex-start',
    gap: 5,
  },
  wordmark: {
    fontWeight: '600',
    letterSpacing: -1.4,
    color: '#111111',
    lineHeight: 50,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2.2,
    color: '#55585f',
  },
  signalTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 17, 17, 0.09)',
    overflow: 'hidden',
  },
  signalFill: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#9dbf3a',
  },
});

export default function PosmivoWebApp() {
  const { fontScale } = useWindowDimensions();
  const web = useRef<WebView>(null);
  const [shellInstalled, setShellInstalled] = useState(false);
  const [launchPending, setLaunchPending] = useState(true);
  const [shellUpdateAvailable, setShellUpdateAvailable] = useState(false);
  const shellLoaded = useRef(false);
  const shellRefresh = useRef<Promise<void> | null>(null);
  const refreshShell = useCallback(() => {
    if (shellRefresh.current) return shellRefresh.current;
    const work = prepareOfflineShell(WEB_ORIGIN, [])
      .then((result) => {
        if (result.changed && shellLoaded.current)
          setShellUpdateAvailable(true);
      })
      .catch(() => {})
      .finally(() => {
        shellRefresh.current = null;
      });
    shellRefresh.current = work;
    return work;
  }, []);
  const latestOfflineStatus = useRef<object>({
    supported: true,
    ready: false,
    online: true,
    pending: 0,
    review: 0,
    printIssues: 0,
    lastSync: '',
    message: '',
  });
  const terminal = useRef<OfflineTerminal | null>(null);
  if (!terminal.current)
    terminal.current = new OfflineTerminal({
      read: async () => readOfflineDocument(await offlineStoreKey),
      write: async (revision, value) =>
        writeOfflineDocument(await offlineStoreKey, revision, value),
      remote: (path, method, body, key) =>
        webApi(path, method, body, key, 5000),
      device: registerDevice,
      shell: (state) =>
        prepareOfflineShell(WEB_ORIGIN, [
          '/images/posmivo-logo.png',
          '/images/menu-placeholder.svg',
          '/images/velodrome/hero-pos.webp',
          '/images/posmivo-symbol-ink.svg',
          '/images/brand/posmivo-symbol.svg',
          '/images/brand/posmivo-symbol-inverse.svg',
          ...state.snapshot.catalog.products
            .map((p: Row) => p.image_url)
            .filter(
              (url: unknown): url is string =>
                typeof url === 'string' && url.startsWith('/images/'),
            ),
        ]).then((result) => {
          if (result.changed && shellLoaded.current)
            setShellUpdateAvailable(true);
          return result;
        }),
      print: async (job, outletId) => {
        const profiles = await loadPrinterSettings(outletId);
        if (!readyTargets(profiles).includes(job.target))
          throw new Error(
            'Printer belum terhubung. Atur printer tablet lalu cetak ulang dari Pesanan.',
          );
        return printDocument(
          profiles,
          job.target,
          {
            order_id: job.orderId,
            kind: 'receipt',
            payload: { itemIds: job.itemIds, paymentId: job.paymentId },
          },
          job.receipt,
        );
      },
      uuid: Crypto.randomUUID,
      now: Date.now,
      status: (status) => {
        latestOfflineStatus.current = status;
        web.current?.injectJavaScript(
          `window.__posmivoOfflineStatus=${JSON.stringify(status)};window.dispatchEvent(new Event('posmivo:offline-status'));true;`,
        );
      },
    });
  useEffect(() => {
    let stopped = false;
    const startupRefresh = refreshShell();
    const install = async () => {
      try {
        if (await installOfflineShell(WEB_ORIGIN)) {
          await waitForStartupShell(startupRefresh);
          if (!stopped) {
            shellLoaded.current = true;
            setShellInstalled(true);
          }
          return;
        }
      } catch {}
      if (!stopped) setTimeout(() => void install(), 200);
    };
    void install();
    const interval = setInterval(
      () => void terminal.current?.tick().catch(() => {}),
      15000,
    );
    const shellInterval = setInterval(() => void refreshShell(), 300000);
    return () => {
      stopped = true;
      clearInterval(interval);
      clearInterval(shellInterval);
    };
  }, [refreshShell]);
  const canGoBack = useRef(false);
  const agent = useRef<ReturnType<typeof startPrintAgent> | null>(null);
  const [agentStatus, setAgentStatus] =
    useState<AgentStatus>(initialAgentStatus);
  const [loadError, setLoadError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsOutletId, setSettingsOutletId] = useState('');
  const [settings, setSettings] = useState<PrinterSettings>(
    defaultPrinterSettings,
  );
  const [lanPrinters, setLanPrinters] = useState<LanPrinter[]>([]);
  const [paired, setPaired] = useState<BondedPrinter[]>([]);
  const [savedSettings, setSavedSettings] = useState<PrinterSettings>(
    defaultPrinterSettings,
  );
  const [busyAction, setBusyAction] = useState('');
  const [noticeTone, setNoticeTone] = useState<'success' | 'error' | 'info'>(
    'info',
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const backRequest = useRef<{
    id: number;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const exitPromptOpen = useRef(false);

  const finishBack = useCallback(() => {
    if (canGoBack.current) {
      web.current?.goBack();
      return;
    }
    if (exitPromptOpen.current) return;
    exitPromptOpen.current = true;
    const dismissed = () => {
      exitPromptOpen.current = false;
    };
    Alert.alert(
      'Keluar dari aplikasi?',
      'Cetak otomatis berjalan selama HalmitPOS terbuka. Draft pesanan tetap disimpan di tablet.',
      [
        { text: 'Batal', style: 'cancel', onPress: dismissed },
        {
          text: 'Keluar',
          onPress: () => {
            dismissed();
            BackHandler.exitApp();
          },
        },
      ],
      { cancelable: true, onDismiss: dismissed },
    );
  }, []);

  useEffect(() => {
    agent.current = startPrintAgent(setAgentStatus);
    return () => agent.current?.stop();
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (settingsOpen) {
          setSettingsOpen(false);
          return true;
        }
        if (backRequest.current) return true;
        const id = Date.now();
        const timer = setTimeout(() => {
          backRequest.current = null;
          finishBack();
        }, 1500);
        backRequest.current = { id, timer };
        web.current?.injectJavaScript(
          `window.__posmivoHandleBack && window.__posmivoHandleBack(${id}); true;`,
        );
        return true;
      },
    );
    return () => {
      subscription.remove();
      if (backRequest.current) clearTimeout(backRequest.current.timer);
      backRequest.current = null;
    };
  }, [settingsOpen, finishBack]);

  const finishWebPrint = () =>
    web.current?.injectJavaScript(
      'window.__posmivoPrintDone && window.__posmivoPrintDone(); true;',
    );

  const openSettings = useCallback(async () => {
    try {
      const me = await terminal.current!.request({
        path: '/auth/me',
        method: 'GET',
      });
      if (!canManagePrinterSettings(me)) {
        toast(
          'Pengaturan printer hanya dapat dibuka oleh Pemilik atau Manager.',
        );
        return;
      }
      const outletId = String(me!.user.outletId);
      setSettingsOutletId(outletId);
      setNotice('');
      const stored = await loadPrinterSettings(outletId);
      setSettings(stored);
      setSavedSettings(stored);
      setSettingsOpen(true);
      pairedBluetoothPrinters()
        .then(setPaired)
        .catch(() => undefined);
    } catch {
      toast(
        'Pengaturan printer belum dapat dibuka. Periksa koneksi lalu coba lagi.',
      );
    }
  }, []);

  async function withBusy(action: () => Promise<void>, actionName: string) {
    if (busy) return;
    setBusy(true);
    setBusyAction(actionName);
    setNoticeTone('info');
    setNotice('');
    try {
      await action();
    } catch (error) {
      setNoticeTone('error');
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
      setBusyAction('');
    }
  }

  const findBluetooth = () =>
    withBusy(
      async () => setPaired(await pairedBluetoothPrinters()),
      'bluetooth',
    );

  const findLan = () =>
    withBusy(async () => {
      const devices = await discoverLanPrinters();
      setLanPrinters(devices);
      setNotice(
        devices.length
          ? `${devices.length} perangkat ditemukan. Pilih lalu lakukan tes cetak.`
          : 'Belum ditemukan. Pastikan tablet dan printer pada jaringan yang sama, atau isi IP manual.',
      );
    }, 'lan');

  const saveSettings = () =>
    withBusy(async () => {
      validatePrinterSettings(settings);
      const outletId = settingsOutletId;
      if (!outletId)
        throw new Error(
          'Buka ulang pengaturan printer untuk outlet yang aktif.',
        );
      const stored = await savePrinterSettings(outletId, settings);
      setSettings(stored);
      setSavedSettings(stored);
      setNoticeTone('success');
      agent.current?.refresh();
      setNotice('Pengaturan printer tersimpan di tablet ini.');
    }, 'save');

  const testPrinter = (target: PrinterTarget) =>
    withBusy(async () => {
      validatePrinterSettings(settings);
      await printDocument(settings, target, {
        kind: 'test',
        payload: {
          message: 'Tes printer berhasil',
          createdAt: new Date().toISOString(),
        },
      });
      setNotice('Data tes terkirim. Periksa hasil kertas pada printer.');
    }, 'test');

  async function systemPrint(html: string) {
    await Print.printAsync({ html: withBaseHref(html) });
  }

  async function onMessage(raw: string) {
    const message = parseBridgeMessage(raw);
    if (!message) return;
    if (message.type === 'offlineRequest') {
      try {
        const data = await terminal.current!.request({
          path: message.path,
          method: message.method,
          body: message.body,
          key: message.key,
        });
        web.current?.injectJavaScript(
          `window.__posmivoOfflineResult(${JSON.stringify(message.requestId)},${JSON.stringify({ status: 200, data, offline: !(latestOfflineStatus.current as Row).online })});true;`,
        );
      } catch (cause) {
        const error = cause as Row;
        const response = {
          status: error.status ?? (error.name === 'ZodError' ? 400 : 500),
          data: {
            message:
              error.name === 'ZodError'
                ? 'Periksa kembali angka, pilihan menu, dan data pesanan.'
                : (error.message ?? 'Permintaan belum berhasil.'),
            code: error.code,
          },
        };
        web.current?.injectJavaScript(
          `window.__posmivoOfflineResult(${JSON.stringify(message.requestId)},${JSON.stringify(response)});true;`,
        );
      }
      return;
    }
    if (message.type === 'backResult') {
      const pendingBack = backRequest.current;
      if (!pendingBack || pendingBack.id !== message.requestId) return;
      clearTimeout(pendingBack.timer);
      backRequest.current = null;
      if (!message.handled) finishBack();
      return;
    }
    if (message.type === 'openPrinterSettings') {
      await openSettings();
      return;
    }
    try {
      if (message.type === 'printHtml') {
        await systemPrint(message.html);
        return;
      }
      const body = {
        target: message.target,
        itemIds: message.itemIds ?? [],
        paymentId: message.paymentId,
      };
      const printKey = Crypto.randomUUID();
      try {
        await terminal.current!.request({
          path: `/sales/${encodeURIComponent(message.orderId)}/print`,
          method: 'POST',
          body,
          key: printKey,
        });
        toast(`${printTargetLabels[message.target]} masuk antrean cetak.`);
      } catch (cause) {
        if ((cause as Row).code !== 'PRINT_RESULT_UNCERTAIN') throw cause;
        Alert.alert(
          'Periksa hasil cetak sebelumnya',
          'Sebagian atau seluruh struk mungkin sudah keluar. Cetak ulang hanya jika hasil kertas belum lengkap.',
          [
            { text: 'Batal', style: 'cancel' },
            {
              text: 'Cetak ulang',
              onPress: () => {
                void terminal
                  .current!.request({
                    path: `/sales/${encodeURIComponent(message.orderId)}/print`,
                    method: 'POST',
                    body: { ...body, confirmDuplicate: true },
                    key: printKey,
                  })
                  .then(() => toast('Permintaan cetak ulang masuk antrean.'))
                  .catch((error) => toast((error as Error).message));
              },
            },
          ],
        );
      }
    } catch (error) {
      toast(`Gagal mencetak: ${(error as Error).message}`);
    } finally {
      finishWebPrint();
    }
  }

  function onNavigation(state: WebViewNavigation) {
    canGoBack.current = state.canGoBack;
    if (!state.loading) {
      agent.current?.refresh();
      web.current?.injectJavaScript(
        `window.__posmivoOfflineStatus=${JSON.stringify(latestOfflineStatus.current)};window.dispatchEvent(new Event('posmivo:offline-status'));true;`,
      );
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <StatusBar style="dark" />
      {shellUpdateAvailable && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 6,
            backgroundColor: '#edf3ee',
          }}
        >
          <Text style={{ color: '#28583f' }}>Tampilan baru tersedia</Text>
          <Button
            title="Muat ulang"
            onPress={() =>
              Alert.alert(
                'Muat ulang tampilan?',
                'Selesaikan proses pembayaran sebelum melanjutkan. Data transaksi dan pengaturan printer tetap disimpan.',
                [
                  { text: 'Nanti', style: 'cancel' },
                  {
                    text: 'Muat ulang',
                    onPress: () => {
                      setShellUpdateAvailable(false);
                      web.current?.reload();
                    },
                  },
                ],
              )
            }
          />
        </View>
      )}
      {loadError ? (
        <View style={[s.screen, { justifyContent: 'center', padding: 32 }]}>
          <View style={[s.loginCard, { maxWidth: 460, alignSelf: 'center' }]}>
            <Text style={s.loginTitle}>HalmitPOS belum dapat dimuat</Text>
            <Text style={s.loginIntro}>
              Periksa koneksi internet tablet, lalu coba lagi. ({loadError})
            </Text>
            <Button
              primary
              title="Coba lagi"
              onPress={() => {
                setLoadError('');
                web.current?.reload();
              }}
            />
          </View>
        </View>
      ) : null}
      <WebView
        ref={web}
        style={{ flex: 1, display: loadError ? 'none' : 'flex' }}
        source={{ uri: shellInstalled ? WEB_URL : 'about:blank' }}
        originWhitelist={[
          'https://*',
          'http://*',
          'about:*',
          'blob:*',
          'data:*',
        ]}
        injectedJavaScriptBeforeContentLoaded={injectedBeforeLoad}
        injectedJavaScript={injectedAfterLoad}
        onMessage={(event) => {
          try {
            if (new URL(event.nativeEvent.url).origin !== WEB_ORIGIN) return;
          } catch {
            return;
          }
          void onMessage(event.nativeEvent.data);
        }}
        onNavigationStateChange={onNavigation}
        onShouldStartLoadWithRequest={(request) => {
          const url = request.url;
          if (/^(about|blob|data):/.test(url)) return true;
          try {
            if (new URL(url).origin === WEB_ORIGIN) return true;
          } catch {
            return false;
          }
          if (!request.isTopFrame) return true;
          void Linking.openURL(url).catch(() => undefined);
          return false;
        }}
        onLoadEnd={(event) => {
          if (shellInstalled && event.nativeEvent.url !== 'about:blank')
            setLaunchPending(false);
        }}
        onError={(event) => setLoadError(event.nativeEvent.description)}
        onHttpError={(event) => {
          if (
            event.nativeEvent.statusCode >= 500 &&
            event.nativeEvent.url === `${WEB_URL}/`
          )
            setLoadError(`HTTP ${event.nativeEvent.statusCode}`);
        }}
        onRenderProcessGone={() => web.current?.reload()}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        cacheEnabled
        allowFileAccess
        allowsBackForwardNavigationGestures
        setSupportMultipleWindows={false}
        mediaPlaybackRequiresUserAction={false}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        textZoom={Math.round(fontScale * 100)}
        overScrollMode="never"
        pullToRefreshEnabled={false}
        mixedContentMode="never"
        applicationNameForUserAgent={`PosmivoPOS/${APP_VERSION} PosmivoNativeSplash`}
      />
      {launchPending && !loadError && <LaunchSplash />}
      <Modal
        visible={settingsOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={s.overlay}>
          <View
            style={[s.dialog, { height: '92%', width: '100%', maxWidth: 1080 }]}
          >
            <View style={s.printerDialogHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.printerDialogTitle}>Printer tablet</Text>
                <Text style={s.printerDialogSubtitle}>
                  Atur tujuan cetak untuk tablet ini.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup pengaturan printer"
                onPress={() => setSettingsOpen(false)}
                style={({ pressed }) => [
                  s.printerCloseButton,
                  pressed && s.pressed,
                ]}
              >
                <Text style={s.buttonText}>Tutup</Text>
              </Pressable>
            </View>
            {!!(notice || agentStatus.message) && (
              <Text
                accessibilityRole="alert"
                style={[
                  notice
                    ? noticeTone === 'success'
                      ? s.success
                      : noticeTone === 'error'
                        ? s.error
                        : s.printerInfo
                    : s.error,
                  s.printerNotice,
                ]}
              >
                {notice || agentStatus.message}
              </Text>
            )}
            <PrinterSettingsPanel
              value={settings}
              paired={paired}
              lanPrinters={lanPrinters}
              onFindLan={() => void findLan()}
              busyAction={busyAction}
              dirty={JSON.stringify(settings) !== JSON.stringify(savedSettings)}
              busy={busy}
              onChange={setSettings}
              onFindBluetooth={() => void findBluetooth()}
              onSave={() => void saveSettings()}
              onTest={(target) => void testPrinter(target)}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
