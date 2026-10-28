import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Modal,
  Pressable,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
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
const toast = (message: string) =>
  ToastAndroid.show(message, ToastAndroid.LONG);

export default function HalmitWebApp() {
  const { fontScale } = useWindowDimensions();
  const web = useRef<WebView>(null);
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
      'Cetak otomatis berjalan selama Halmit terbuka. Draft pesanan tetap disimpan di tablet.',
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
          `window.__halmitHandleBack && window.__halmitHandleBack(${id}); true;`,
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
      'window.__halmitPrintDone && window.__halmitPrintDone(); true;',
    );

  const openSettings = useCallback(async () => {
    try {
      const me = await currentUser();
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
      const body = { target: message.target, itemIds: message.itemIds ?? [] };
      try {
        await webApi(
          `/sales/${encodeURIComponent(message.orderId)}/print`,
          'POST',
          body,
        );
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
                void webApi(
                  `/sales/${encodeURIComponent(message.orderId)}/print`,
                  'POST',
                  { ...body, confirmDuplicate: true },
                )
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
    if (!state.loading) agent.current?.refresh();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <StatusBar style="dark" />
      {loadError ? (
        <View style={[s.screen, { justifyContent: 'center', padding: 32 }]}>
          <View style={[s.loginCard, { maxWidth: 460, alignSelf: 'center' }]}>
            <Text style={s.loginTitle}>Halmit belum dapat dimuat</Text>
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
        source={{ uri: WEB_URL }}
        originWhitelist={[
          'https://*',
          'http://*',
          'about:*',
          'blob:*',
          'data:*',
        ]}
        injectedJavaScriptBeforeContentLoaded={injectedBeforeLoad}
        injectedJavaScript={injectedAfterLoad}
        onMessage={(event) => void onMessage(event.nativeEvent.data)}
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
        onError={(event) => setLoadError(event.nativeEvent.description)}
        onHttpError={(event) => {
          if (
            event.nativeEvent.statusCode >= 500 &&
            event.nativeEvent.url === `${WEB_URL}/`
          )
            setLoadError(`HTTP ${event.nativeEvent.statusCode}`);
        }}
        onRenderProcessGone={() => web.current?.reload()}
        startInLoadingState
        renderLoading={() => (
          <View
            style={{
              ...({ position: 'absolute', inset: 0 } as object),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#ffffff',
            }}
          >
            <ActivityIndicator size="large" color="#28583f" />
          </View>
        )}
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
        applicationNameForUserAgent={`HalmitPOS/${APP_VERSION}`}
      />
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
