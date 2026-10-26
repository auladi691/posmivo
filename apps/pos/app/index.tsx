import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Print from 'expo-print';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import type { BondedPrinter } from 'expo-pos-printer';
import { Button, s } from '../lib/ui';
import { PrinterSettingsPanel } from '../lib/printer-settings';
import {
  defaultPrinterSettings,
  loadPrinterSettings,
  pairedBluetoothPrinters,
  savePrinterSettings,
  type PrinterSettings,
  type PrinterTarget,
} from '../lib/printer';
import {
  initialAgentStatus,
  printDocument,
  readyTargets,
  startPrintAgent,
  webApi,
  type AgentStatus,
  type Row,
} from '../lib/print-agent';
import {
  injectedAfterLoad,
  injectedBeforeLoad,
  parseBridgeMessage,
  WEB_URL,
  withBaseHref,
} from '../lib/web-bridge';

const WEB_ORIGIN = new URL(WEB_URL).origin;
const toast = (message: string) =>
  ToastAndroid.show(message, ToastAndroid.LONG);

export default function HalmitWebApp() {
  const web = useRef<WebView>(null);
  const canGoBack = useRef(false);
  const agent = useRef<ReturnType<typeof startPrintAgent> | null>(null);
  const [agentStatus, setAgentStatus] =
    useState<AgentStatus>(initialAgentStatus);
  const [loadError, setLoadError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<PrinterSettings>(
    defaultPrinterSettings,
  );
  const [paired, setPaired] = useState<BondedPrinter[]>([]);
  const [categories, setCategories] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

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
        if (canGoBack.current) {
          web.current?.goBack();
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [settingsOpen]);

  const finishWebPrint = () =>
    web.current?.injectJavaScript(
      'window.__halmitPrintDone && window.__halmitPrintDone(); true;',
    );

  const openSettings = useCallback(async () => {
    const outletId = agentStatus.outletId || 'default';
    setNotice('');
    setSettings(await loadPrinterSettings(outletId));
    setSettingsOpen(true);
    if (agentStatus.outletId) {
      webApi('/catalog')
        .then((catalog) => setCategories(catalog.categories ?? []))
        .catch(() => setCategories([]));
    }
    pairedBluetoothPrinters()
      .then(setPaired)
      .catch(() => undefined);
  }, [agentStatus.outletId]);

  async function withBusy(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      await action();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const findBluetooth = () =>
    withBusy(async () => setPaired(await pairedBluetoothPrinters()));

  const saveSettings = () =>
    withBusy(async () => {
      const { customer, staff } = settings;
      for (const [label, profile] of [
        ['struk pelanggan', customer],
        ['tiket staf', staff],
      ] as const) {
        if (!profile.enabled) continue;
        if (profile.connection === 'bluetooth' && !profile.bluetoothAddress)
          throw new Error(`Pilih printer Bluetooth untuk ${label}.`);
        if (profile.connection === 'lan' && !profile.host.trim())
          throw new Error(`Isi alamat IP printer untuk ${label}.`);
      }
      const outletId = agentStatus.outletId || 'default';
      setSettings(await savePrinterSettings(outletId, settings));
      agent.current?.refresh();
      setNotice('Pengaturan printer tersimpan di tablet ini.');
    });

  const testPrinter = (target: PrinterTarget) =>
    withBusy(async () => {
      await printDocument(settings, target, {
        kind: 'test',
        payload: {
          message: 'Tes printer berhasil',
          createdAt: new Date().toISOString(),
        },
      });
      setNotice(`${settings[target].name} berhasil mencetak halaman tes.`);
    });

  async function systemPrint(html: string) {
    await Print.printAsync({ html: withBaseHref(html) });
  }

  async function onMessage(raw: string) {
    const message = parseBridgeMessage(raw);
    if (!message) return;
    if (message.type === 'openPrinterSettings') {
      await openSettings();
      return;
    }
    try {
      if (message.type === 'printHtml') {
        await systemPrint(message.html);
        return;
      }
      const outletId = agentStatus.outletId;
      const current = outletId
        ? await loadPrinterSettings(outletId)
        : defaultPrinterSettings;
      if (readyTargets(current).includes(message.target)) {
        await printDocument(current, message.target, {
          kind: message.target === 'staff' ? 'ticket' : 'receipt',
          order_id: message.orderId,
          payload: { itemIds: message.itemIds },
        });
        toast(
          `${message.target === 'staff' ? 'Tiket staf' : 'Struk'} dikirim ke ${current[message.target].name}.`,
        );
      } else await systemPrint(message.html);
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
        textZoom={100}
        overScrollMode="never"
        pullToRefreshEnabled={false}
        mixedContentMode="never"
        applicationNameForUserAgent="HalmitPOS/0.2.0"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pengaturan dan tes printer"
        onPress={() => void openSettings()}
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
          backgroundColor: '#28583f',
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 24,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
          elevation: 6,
          zIndex: 99,
        }}
      >
        <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '700' }}>
          🖨️ Tes Printer
        </Text>
      </Pressable>
      <Modal
        visible={settingsOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={s.overlay}>
          <View
            style={[
              s.dialog,
              { maxHeight: '94%', width: '100%', maxWidth: 720 },
            ]}
          >
            <View style={s.between}>
              <View style={{ flex: 1 }}>
                <Text style={s.subtitle}>Printer tablet ini</Text>
                <Text style={s.small}>
                  {agentStatus.online
                    ? `Layanan cetak aktif · ${agentStatus.targets
                        .map((target) =>
                          target === 'customer'
                            ? 'struk pelanggan'
                            : 'tiket staf',
                        )
                        .join(' & ')}`
                    : agentStatus.canPrint
                      ? 'Layanan cetak menunggu printer dikonfigurasi.'
                      : 'Layanan cetak belum aktif untuk pengguna ini.'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup pengaturan printer"
                onPress={() => setSettingsOpen(false)}
                style={s.button}
              >
                <Text style={s.buttonText}>Tutup</Text>
              </Pressable>
            </View>
            {!!(notice || agentStatus.message) && (
              <Text
                style={
                  notice.includes('berhasil') || notice.includes('tersimpan')
                    ? s.success
                    : s.error
                }
              >
                {notice || agentStatus.message}
              </Text>
            )}
            <ScrollView keyboardShouldPersistTaps="handled">
              <PrinterSettingsPanel
                value={settings}
                paired={paired}
                categories={categories}
                busy={busy}
                onChange={setSettings}
                onFindBluetooth={() => void findBluetooth()}
                onSave={() => void saveSettings()}
                onTest={(target) => void testPrinter(target)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
