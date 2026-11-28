import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { BondedPrinter, LanPrinter } from 'expo-pos-printer';
import { printerStations } from '@pos/contracts';
import { Button, Input, s } from './ui';
import {
  printerState,
  type PrinterConnection,
  type PrinterProfile,
  type PrinterSettings,
  type PrinterTarget,
} from './printer';

const labels = {
  customer: {
    title: 'Pelanggan',
    detail: 'Struk setiap pembayaran, termasuk split bill.',
  },
  bar: { title: 'Bar', detail: 'Tiket minuman sesuai kategori menu.' },
  kitchen: {
    title: 'Dapur',
    detail: 'Tiket makanan dan snack sesuai kategori menu.',
  },
  staff: { title: 'Staf', detail: 'Tiket produksi versi lama.' },
};
function status(profile: PrinterProfile) {
  return !profile.enabled
    ? 'Nonaktif'
    : printerState(profile).configured
      ? 'Printer dipilih'
      : 'Belum dipilih';
}
export function PrinterSettingsPanel({
  value,
  paired,
  lanPrinters,
  busy,
  busyAction,
  dirty,
  onChange,
  onFindBluetooth,
  onFindLan,
  onSave,
  onTest,
}: {
  value: PrinterSettings;
  paired: BondedPrinter[];
  lanPrinters: LanPrinter[];
  busy: boolean;
  busyAction: string;
  dirty: boolean;
  onChange: (value: PrinterSettings) => void;
  onFindBluetooth: () => void;
  onFindLan: () => void;
  onSave: () => void;
  onTest: (target: PrinterTarget) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 1000 && fontScale <= 1.2;
  const [target, setTarget] = useState<PrinterTarget>('customer');
  const [manualIp, setManualIp] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [help, setHelp] = useState(false);
  const profile = value[target];
  const configured = profile.enabled && printerState(profile).configured;
  const update = (patch: Partial<PrinterProfile>) =>
    onChange({ ...value, [target]: { ...profile, ...patch } });
  const deviceName = paired.find(
    (item) =>
      item.address.toUpperCase() === profile.bluetoothAddress.toUpperCase(),
  )?.name;
  return (
    <View style={s.printerPanel}>
      <View style={s.printerTabs} accessibilityRole="tablist">
        {printerStations.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityLabel={`Atur printer ${labels[item].title}`}
            accessibilityState={{ selected: target === item }}
            disabled={busy}
            onPress={() => {
              setTarget(item);
              setManualIp(false);
              setAdvanced(false);
              setHelp(false);
            }}
            style={({ pressed }) => [
              s.printerTab,
              target === item && s.printerTabActive,
              pressed && s.pressed,
            ]}
          >
            <Text
              style={[
                s.printerTabTitle,
                target === item && s.printerTabTitleActive,
              ]}
            >
              {labels[item].title}
            </Text>
            <Text style={s.printerTabMeta}>{status(value[item])}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        style={s.printerScroll}
        contentContainerStyle={s.printerScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        <View style={s.printerPurposeRow}>
          <Text style={[s.printerDescription, { flex: 1 }]}>
            {labels[target].detail}
          </Text>
          <View style={s.printerEnabledRow}>
            <Text style={s.fieldHelp}>Aktif</Text>
            <Switch
              accessibilityLabel={`Aktifkan printer ${labels[target].title}`}
              value={profile.enabled}
              disabled={busy}
              onValueChange={(enabled) => update({ enabled })}
              trackColor={{ false: '#d9ddd7', true: '#8aa796' }}
              thumbColor={profile.enabled ? '#294b38' : '#ffffff'}
            />
          </View>
        </View>
        <View
          style={[
            s.printerWorkspace,
            { flexDirection: wide ? 'row' : 'column' },
          ]}
        >
          <View
            style={[
              s.printerSection,
              { flex: wide ? 1.55 : undefined, minWidth: 0 },
            ]}
          >
            <Text style={s.printerSectionLabel}>Hubungkan printer</Text>
            <View style={[s.segmented, { marginTop: 14 }]}>
              {(
                [
                  ['bluetooth', 'Bluetooth'],
                  ['lan', 'LAN / Wi-Fi'],
                ] as [PrinterConnection, string][]
              ).map(([connection, label]) => (
                <Pressable
                  key={connection}
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked: profile.connection === connection,
                  }}
                  disabled={busy}
                  onPress={() => update({ connection })}
                  style={({ pressed }) => [
                    s.segment,
                    profile.connection === connection && s.segmentActive,
                    pressed && s.pressed,
                  ]}
                >
                  <Text
                    style={[
                      s.segmentText,
                      profile.connection === connection && s.segmentTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={s.printerFieldGroup}>
              {profile.connection === 'bluetooth' ? (
                <>
                  <Text style={s.fieldHelp}>
                    Pasangkan printer di pengaturan Bluetooth Android, lalu
                    pilih perangkat di sini.
                  </Text>
                  <Button
                    title={
                      busyAction === 'bluetooth'
                        ? 'Memuat…'
                        : 'Muat perangkat Bluetooth'
                    }
                    disabled={busy}
                    onPress={onFindBluetooth}
                  />
                  {profile.bluetoothAddress ? (
                    <View style={s.printerSelectedDevice}>
                      <Text style={s.printerChoiceTitle}>
                        {deviceName || 'Printer Bluetooth dipilih'}
                      </Text>
                      <Text style={s.fieldHelp}>
                        {profile.bluetoothAddress}
                      </Text>
                    </View>
                  ) : null}
                  {!paired.length && !profile.bluetoothAddress ? (
                    <Text style={s.printerEmptyHint}>
                      Belum ada perangkat. Pastikan printer sudah dipasangkan.
                    </Text>
                  ) : null}
                  {paired.map((device) => {
                    const checked =
                      profile.bluetoothAddress.toUpperCase() ===
                      device.address.toUpperCase();
                    return (
                      <Pressable
                        key={device.address}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        disabled={busy}
                        onPress={() =>
                          update({ bluetoothAddress: device.address })
                        }
                        style={({ pressed }) => [
                          s.printerChoice,
                          checked && s.printerChoiceActive,
                          pressed && s.pressed,
                        ]}
                      >
                        <View
                          style={[s.radioMark, checked && s.radioMarkActive]}
                        >
                          {checked ? <View style={s.radioMarkInner} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.printerChoiceTitle}>
                            {device.name}
                          </Text>
                          <Text style={s.fieldHelp}>{device.address}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                  {target === 'bar' ? (
                    <Text style={s.fieldHelp}>
                      Boleh pilih perangkat yang sama dengan Pelanggan. Kedua
                      struk dicetak bergantian.
                    </Text>
                  ) : null}
                </>
              ) : (
                <>
                  <Text style={s.fieldHelp}>
                    Tablet dan printer harus terhubung ke jaringan yang sama.
                  </Text>
                  <Button
                    title={
                      busyAction === 'lan'
                        ? 'Mencari printer…'
                        : 'Cari printer LAN'
                    }
                    disabled={busy}
                    onPress={onFindLan}
                  />
                  {profile.host ? (
                    <View style={s.printerSelectedDevice}>
                      <Text style={s.printerChoiceTitle}>
                        Alamat printer dipilih
                      </Text>
                      <Text style={s.fieldHelp}>
                        {profile.host}:{profile.port}
                      </Text>
                    </View>
                  ) : null}
                  {lanPrinters.map((device) => {
                    const checked =
                      profile.host === device.host &&
                      profile.port === device.port;
                    return (
                      <Pressable
                        key={`${device.host}:${device.port}`}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        disabled={busy}
                        onPress={() =>
                          update({ host: device.host, port: device.port })
                        }
                        style={({ pressed }) => [
                          s.printerChoice,
                          checked && s.printerChoiceActive,
                          pressed && s.pressed,
                        ]}
                      >
                        <View
                          style={[s.radioMark, checked && s.radioMarkActive]}
                        >
                          {checked ? <View style={s.radioMarkInner} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.printerChoiceTitle}>
                            {device.name}
                          </Text>
                          <Text style={s.fieldHelp}>
                            {device.host}:{device.port}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: manualIp }}
                    onPress={() => setManualIp(!manualIp)}
                    style={s.printerDisclosure}
                  >
                    <Text style={s.printerDisclosureText}>
                      {manualIp
                        ? 'Tutup alamat manual'
                        : 'Tidak ditemukan? Isi IP manual'}
                    </Text>
                    <Text style={s.fieldHelp}>{manualIp ? '−' : '+'}</Text>
                  </Pressable>
                  {manualIp ? (
                    <View style={[s.printerLanRow, { flexWrap: 'wrap' }]}>
                      <View style={{ flex: 1, minWidth: 160 }}>
                        <Input
                          label="Alamat IP"
                          value={profile.host}
                          onChangeText={(host) => update({ host })}
                          keyboardType="numbers-and-punctuation"
                          placeholder="192.168.1.50"
                          autoCapitalize="none"
                        />
                      </View>
                      <View style={{ width: 92 }}>
                        <Input
                          label="Port"
                          value={String(profile.port)}
                          onChangeText={(port) =>
                            update({ port: Number(port) || 0 })
                          }
                          keyboardType="number-pad"
                          maxLength={5}
                        />
                      </View>
                    </View>
                  ) : null}
                </>
              )}
            </View>
          </View>
          <View
            style={[
              s.printerSection,
              { flex: wide ? 1 : undefined, minWidth: 0 },
            ]}
          >
            <Text style={s.printerSectionLabel}>Kertas & salinan</Text>
            <View style={s.printerFieldGroup}>
              <Text style={s.label}>Lebar kertas</Text>
              <View style={s.compactOptions}>
                {([58, 80] as const).map((paperWidth) => (
                  <Pressable
                    key={paperWidth}
                    accessibilityRole="radio"
                    accessibilityLabel={`Kertas ${paperWidth} mm`}
                    accessibilityState={{
                      checked: profile.paperWidth === paperWidth,
                    }}
                    onPress={() =>
                      update({
                        paperWidth,
                        charactersPerLine: paperWidth === 80 ? 42 : 30,
                        feedLines: paperWidth === 80 ? 3 : 7,
                      })
                    }
                    style={({ pressed }) => [
                      s.compactOption,
                      profile.paperWidth === paperWidth &&
                        s.compactOptionActive,
                      pressed && s.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        s.compactOptionText,
                        profile.paperWidth === paperWidth &&
                          s.compactOptionTextActive,
                      ]}
                    >
                      {paperWidth} mm
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={s.fieldHelp}>Default 58 mm untuk semua tujuan.</Text>
              <Text style={s.label}>Jumlah salinan</Text>
              <View style={[s.copyControl, { maxWidth: 176 }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kurangi jumlah salinan"
                  disabled={profile.copies <= 1}
                  accessibilityState={{ disabled: profile.copies <= 1 }}
                  onPress={() =>
                    update({ copies: Math.max(1, profile.copies - 1) })
                  }
                  style={({ pressed }) => [
                    s.copyButton,
                    profile.copies <= 1 && s.disabled,
                    pressed && s.pressed,
                  ]}
                >
                  <Text style={s.copyButtonText}>−</Text>
                </Pressable>
                <Text style={s.copyValue}>{profile.copies}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tambah jumlah salinan"
                  disabled={profile.copies >= 3}
                  accessibilityState={{ disabled: profile.copies >= 3 }}
                  onPress={() =>
                    update({ copies: Math.min(3, profile.copies + 1) })
                  }
                  style={({ pressed }) => [
                    s.copyButton,
                    profile.copies >= 3 && s.disabled,
                    pressed && s.pressed,
                  ]}
                >
                  <Text style={s.copyButtonText}>+</Text>
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: advanced }}
                onPress={() => setAdvanced(!advanced)}
                style={s.printerDisclosure}
              >
                <Text style={s.printerDisclosureText}>Pengaturan lanjutan</Text>
                <Text style={s.fieldHelp}>{advanced ? '−' : '+'}</Text>
              </Pressable>
              {advanced ? (
                <View style={{ gap: 14 }}>
                  <Input
                    label="Label di aplikasi (opsional)"
                    value={profile.name}
                    onChangeText={(name) => update({ name })}
                    maxLength={100}
                  />
                  <Text style={s.fieldHelp}>
                    Hanya untuk mengenali printer di HalmitPOS. Tidak mengubah nama
                    perangkat atau hasil pencarian.
                  </Text>
                  <Input
                    label={`Karakter per baris (24–${profile.paperWidth === 80 ? 48 : 32})`}
                    keyboardType="number-pad"
                    maxLength={2}
                    value={String(
                      profile.charactersPerLine ??
                        (profile.paperWidth === 80 ? 42 : 30),
                    )}
                    onChangeText={(text) =>
                      update({ charactersPerLine: Number(text) })
                    }
                  />
                  <Input
                    label="Jarak akhir (3–10 baris)"
                    keyboardType="number-pad"
                    maxLength={2}
                    value={String(
                      profile.feedLines ?? (profile.paperWidth === 80 ? 3 : 7),
                    )}
                    onChangeText={(text) => update({ feedLines: Number(text) })}
                  />
                </View>
              ) : null}
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: help }}
          onPress={() => setHelp(!help)}
          style={s.printerDisclosure}
        >
          <Text style={s.printerDisclosureText}>
            Panduan koneksi & kategori
          </Text>
          <Text style={s.fieldHelp}>{help ? '−' : '+'}</Text>
        </Pressable>
        {help ? (
          <View style={s.printerHelp}>
            <Text style={s.fieldHelp}>
              Bluetooth: pasangkan di Android, pilih perangkat, simpan lalu tes
              cetak. Pelanggan dan Bar dapat memakai satu perangkat.
            </Text>
            <Text style={s.fieldHelp}>
              LAN: cari pada Wi-Fi yang sama. Jika tidak ditemukan, isi alamat
              IP dan port dari printer. Pencarian tidak mencetak apa pun.
            </Text>
            <Text style={s.fieldHelp}>
              Kategori Bar/Dapur mengikuti Pengaturan kedai. Setelah tes,
              periksa hasil kertas; data terkirim belum menjamin kertas
              tercetak.
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <View style={[s.printerFooter, { flexWrap: wide ? 'nowrap' : 'wrap' }]}>
        <Text style={s.printerFooterNote}>
          {dirty ? 'Ada perubahan belum disimpan' : 'Tidak ada perubahan'}
        </Text>
        <View style={s.printerFooterActions}>
          <Button
            title={busyAction === 'test' ? 'Mengirim tes…' : 'Tes cetak'}
            disabled={busy || !configured}
            onPress={() => onTest(target)}
          />
          <Button
            primary
            title={busyAction === 'save' ? 'Menyimpan…' : 'Simpan perubahan'}
            disabled={busy || !dirty}
            onPress={onSave}
          />
        </View>
      </View>
    </View>
  );
}
