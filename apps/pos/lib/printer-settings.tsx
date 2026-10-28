import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import type { BondedPrinter, LanPrinter } from 'expo-pos-printer';
import type { Row } from './api';
import { Button, Input, s } from './ui';
import { printerStations } from '@pos/contracts';
import {
  printerState,
  type PrinterConnection,
  type PrinterProfile,
  type PrinterSettings,
  type PrinterTarget,
} from './printer';

const labels: Record<
  PrinterTarget,
  { title: string; detail: string; short: string }
> = {
  customer: {
    title: 'Struk pelanggan',
    detail: 'Diberikan kepada pelanggan setelah pembayaran berhasil',
    short: 'Pelanggan',
  },
  staff: {
    title: 'Tiket staf',
    detail: 'Dikirim ke area kerja setelah pesanan tersimpan',
    short: 'Staf',
  },
  bar: {
    title: 'Tiket bar',
    detail:
      'Hanya kategori minuman yang dipilih. Boleh memakai printer Bluetooth yang sama dengan pelanggan.',
    short: 'Bar',
  },
  kitchen: {
    title: 'Tiket dapur',
    detail: 'Hanya kategori makanan dan snack yang dipilih di pengaturan kedai',
    short: 'Dapur',
  },
};

function targetStatus(profile: PrinterProfile) {
  if (!profile.enabled) return { label: 'Nonaktif', ready: false };
  if (printerState(profile).configured)
    return { label: 'Profil tersimpan', ready: true };
  return { label: 'Perlu diatur', ready: false };
}

export function PrinterSettingsPanel({
  value,
  paired,
  lanPrinters,
  onFindLan,
  categories,
  busy,
  onChange,
  onFindBluetooth,
  onSave,
  onTest,
}: {
  value: PrinterSettings;
  paired: BondedPrinter[];
  lanPrinters: LanPrinter[];
  onFindLan: () => void;
  categories: Row[];
  busy: boolean;
  onChange: (value: PrinterSettings) => void;
  onFindBluetooth: () => void;
  onSave: () => void;
  onTest: (target: PrinterTarget) => void;
}) {
  const [target, setTarget] = useState<PrinterTarget>('customer');
  const [manualIp, setManualIp] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const profile = value[target];
  const status = targetStatus(profile);
  const update = (patch: Partial<PrinterProfile>) =>
    onChange({ ...value, [target]: { ...profile, ...patch } });

  return (
    <View style={s.printerPanel}>
      <View style={s.printerTabs}>
        {printerStations.map((item) => {
          const itemStatus = targetStatus(value[item]);
          const selected = item === target;
          return (
            <Pressable
              key={item}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`Atur printer ${labels[item].short}`}
              onPress={() => setTarget(item)}
              style={({ pressed }) => [
                s.printerTab,
                selected && s.printerTabActive,
                pressed && s.pressed,
              ]}
            >
              <View style={s.printerTabTopline}>
                <Text
                  style={[
                    s.printerTabTitle,
                    selected && s.printerTabTitleActive,
                  ]}
                >
                  {labels[item].title}
                </Text>
                <View
                  style={[s.statusDot, itemStatus.ready && s.statusDotReady]}
                />
              </View>
              <Text style={s.printerTabMeta}>{itemStatus.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={s.printerScroll}
        contentContainerStyle={s.printerScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        <View style={s.printerSectionHeader}>
          <View style={{ flex: 1 }}>
            <View style={s.printerTitleRow}>
              <Text style={s.printerSectionTitle}>{labels[target].title}</Text>
              <View style={[s.statusBadge, status.ready && s.statusBadgeReady]}>
                <Text
                  style={[
                    s.statusBadgeText,
                    status.ready && s.statusBadgeTextReady,
                  ]}
                >
                  {status.label}
                </Text>
              </View>
            </View>
            <Text style={s.printerDescription}>{labels[target].detail}</Text>
          </View>
          <Switch
            accessibilityLabel={`Aktifkan ${labels[target].title}`}
            value={profile.enabled}
            onValueChange={(enabled) => update({ enabled })}
            trackColor={{ false: '#d9ddd7', true: '#8aa796' }}
            thumbColor={profile.enabled ? '#294b38' : '#ffffff'}
          />
        </View>

        <View style={s.printerSection}>
          <Text style={s.printerSectionLabel}>Koneksi</Text>
          <View style={s.segmented}>
            {(
              [
                ['bluetooth', 'Bluetooth'],
                ['lan', 'LAN / Wi-Fi'],
              ] as [PrinterConnection, string][]
            ).map(([connection, label]) => {
              const active = profile.connection === connection;
              return (
                <Pressable
                  key={connection}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => update({ connection })}
                  style={({ pressed }) => [
                    s.segment,
                    active && s.segmentActive,
                    pressed && s.pressed,
                  ]}
                >
                  <Text style={[s.segmentText, active && s.segmentTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {profile.connection === 'bluetooth' ? (
            <View style={s.printerFieldGroup}>
              <View style={s.printerFieldHeading}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Printer yang dipasangkan</Text>
                  <Text style={s.fieldHelp}>
                    Daftar perangkat dari pengaturan Bluetooth Android. Pilih
                    perangkat yang sama pada Pelanggan dan Bar jika keduanya
                    memakai satu printer; dokumen dicetak bergantian.
                  </Text>
                </View>
                <Button
                  title="Muat ulang"
                  accessibilityLabel="Muat ulang daftar printer Bluetooth"
                  onPress={onFindBluetooth}
                />
              </View>
              {!paired.length ? (
                <View style={s.emptyPrinterState}>
                  <Text style={s.emptyPrinterTitle}>
                    Belum ada printer Bluetooth
                  </Text>
                  <Text style={s.fieldHelp}>
                    Pasangkan RPP02N melalui pengaturan Android, lalu muat ulang
                    daftar ini.
                  </Text>
                </View>
              ) : (
                <View style={s.printerChoices}>
                  {paired.map((device) => {
                    const checked = profile.bluetoothAddress === device.address;
                    return (
                      <Pressable
                        key={device.address}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        onPress={() =>
                          update({
                            bluetoothAddress: device.address,
                            name:
                              profile.name ||
                              `${device.name} · ${labels[target].title}`,
                          })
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
                </View>
              )}
            </View>
          ) : (
            <View style={s.printerFieldGroup}>
              <View style={s.printerFieldHeading}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Printer di jaringan tablet</Text>
                  <Text style={s.fieldHelp}>
                    Hubungkan ke Wi-Fi yang sama. Pencarian tidak mencetak apa
                    pun.
                  </Text>
                </View>
                <Button
                  title="Cari printer LAN"
                  disabled={busy}
                  onPress={onFindLan}
                />
              </View>
              {profile.host ? (
                <Text style={s.fieldHelp}>
                  Dipilih: {profile.host}:{profile.port}
                </Text>
              ) : null}
              {lanPrinters.map((device) => {
                const checked =
                  profile.host === device.host && profile.port === device.port;
                return (
                  <Pressable
                    key={`${device.host}:${device.port}`}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    onPress={() =>
                      update({ host: device.host, port: device.port })
                    }
                    style={({ pressed }) => [
                      s.printerChoice,
                      checked && s.printerChoiceActive,
                      pressed && s.pressed,
                    ]}
                  >
                    <View style={[s.radioMark, checked && s.radioMarkActive]}>
                      {checked ? <View style={s.radioMarkInner} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.printerChoiceTitle}>{device.name}</Text>
                      <Text style={s.fieldHelp}>
                        {device.host}:{device.port} ·{' '}
                        {device.source === 'mdns'
                          ? 'Nama dari perangkat'
                          : 'Port cetak terbuka'}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
              <Text style={s.fieldHelp}>
                Lakukan tes cetak untuk memastikan perangkat yang dipilih benar.
              </Text>
              <Button
                title={manualIp ? 'Tutup input IP' : 'Isi IP manual'}
                onPress={() => setManualIp(!manualIp)}
              />
              {manualIp ? (
                <View style={s.printerLanRow}>
                  <View style={{ flex: 1, minWidth: 220 }}>
                    <Input
                      label="Alamat IP printer"
                      value={profile.host}
                      onChangeText={(host) => update({ host })}
                      keyboardType="numbers-and-punctuation"
                      placeholder="192.168.1.50"
                      autoCapitalize="none"
                    />
                  </View>
                  <View style={{ width: 120 }}>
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
            </View>
          )}
        </View>

        <View style={s.printerSection}>
          <Text style={s.printerSectionLabel}>Hasil cetak</Text>
          <Input
            label="Nama printer"
            value={profile.name}
            onChangeText={(name) => update({ name })}
            maxLength={100}
          />
          <View style={s.printerOutputRow}>
            <View style={{ flex: 1, minWidth: 220 }}>
              <Text style={s.label}>Lebar kertas</Text>
              <View style={s.compactOptions}>
                {[58, 80].map((paperWidth) => {
                  const active = profile.paperWidth === paperWidth;
                  return (
                    <Pressable
                      key={paperWidth}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      onPress={() =>
                        update({
                          paperWidth: paperWidth as 58 | 80,
                          charactersPerLine: paperWidth === 80 ? 42 : 30,
                          feedLines: paperWidth === 80 ? 3 : 7,
                        })
                      }
                      style={({ pressed }) => [
                        s.compactOption,
                        active && s.compactOptionActive,
                        pressed && s.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          s.compactOptionText,
                          active && s.compactOptionTextActive,
                        ]}
                      >
                        {paperWidth} mm
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={s.copyControlWrap}>
              <Text style={s.label}>Jumlah salinan</Text>
              <View style={s.copyControl}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kurangi jumlah salinan"
                  onPress={() =>
                    update({ copies: Math.max(1, profile.copies - 1) })
                  }
                  style={({ pressed }) => [s.copyButton, pressed && s.pressed]}
                >
                  <Text style={s.copyButtonText}>−</Text>
                </Pressable>
                <Text style={s.copyValue}>{profile.copies}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tambah jumlah salinan"
                  onPress={() =>
                    update({ copies: Math.min(3, profile.copies + 1) })
                  }
                  style={({ pressed }) => [s.copyButton, pressed && s.pressed]}
                >
                  <Text style={s.copyButtonText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <View style={s.printerSection}>
          <Button
            title={
              advanced ? 'Tutup penyesuaian kertas' : 'Sesuaikan hasil cetak'
            }
            onPress={() => setAdvanced(!advanced)}
          />
          {advanced ? (
            <View style={s.printerFieldGroup}>
              <Text style={s.fieldHelp}>
                Ubah hanya jika teks melewati tepi atau bagian akhir struk
                terlalu dekat dengan sobekan. Uji pada printer sebelum
                digunakan.
              </Text>
              <View style={s.printerLanRow}>
                <View style={{ flex: 1 }}>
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
                </View>
                <View style={{ flex: 1 }}>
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
              </View>
            </View>
          ) : null}
        </View>

        {target !== 'customer' ? (
          <View style={s.printerSection}>
            <Text style={s.printerSectionLabel}>Kategori menu</Text>
            <Text style={s.fieldHelp}>
              Pilih kategori bar dan dapur di Pengaturan kedai → Cetak tiga
              tujuan. Tiket mengikuti kategori yang tersimpan di server,
              termasuk pesanan dari tablet lain.
            </Text>
          </View>
        ) : null}
        {target === 'staff' && categories.length > 0 ? (
          <View style={s.printerSection}>
            <Text style={s.printerSectionLabel}>Menu yang dicetak</Text>
            <Text style={s.fieldHelp}>
              Jika tidak ada pilihan, semua kategori dikirim ke printer staf.
            </Text>
            <View style={s.categoryOptions}>
              {categories.map((category) => {
                const active = profile.categoryIds.includes(category.id);
                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    onPress={() =>
                      update({
                        categoryIds: active
                          ? profile.categoryIds.filter(
                              (categoryId) => categoryId !== category.id,
                            )
                          : [...profile.categoryIds, category.id],
                      })
                    }
                    style={({ pressed }) => [
                      s.categoryOption,
                      active && s.categoryOptionActive,
                      pressed && s.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        s.categoryOptionText,
                        active && s.categoryOptionTextActive,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={s.connectionGuide}>
          <Text style={s.printerSectionLabel}>
            {profile.connection === 'bluetooth'
              ? 'Cara menghubungkan Bluetooth'
              : 'Cara menghubungkan LAN'}
          </Text>
          {(profile.connection === 'bluetooth'
            ? [
                'Nyalakan RPP02N dan buka pengaturan Bluetooth Android.',
                'Pasangkan printer, lalu kembali dan pilih Muat ulang.',
                'Pilih printer di atas, simpan, lalu lakukan tes cetak.',
              ]
            : [
                'Hubungkan TM-T82X dan tablet ke router yang sama.',
                'Pilih Cari printer LAN, lalu pilih perangkat yang ditemukan.',
                'Simpan dan tes cetak. Jika tidak ditemukan, isi IP manual.',
              ]
          ).map((step, index) => (
            <View key={step} style={s.guideStep}>
              <View style={s.guideNumber}>
                <Text style={s.guideNumberText}>{index + 1}</Text>
              </View>
              <Text style={s.guideText}>{step}</Text>
            </View>
          ))}
        </View>

        <View style={s.testRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.printerSectionLabel}>Tes sebelum digunakan</Text>
            <Text style={s.fieldHelp}>
              Mengirim satu contoh, lalu periksa hasilnya pada kertas.
            </Text>
          </View>
          <Button
            title="Tes cetak"
            disabled={busy || !profile.enabled || !status.ready}
            onPress={() => onTest(target)}
          />
        </View>
      </ScrollView>

      <View style={s.printerFooter}>
        <Text style={s.printerFooterNote}>
          Pengaturan disimpan khusus untuk tablet ini.
        </Text>
        <Button
          primary
          title={busy ? 'Tunggu…' : 'Simpan perubahan'}
          disabled={busy}
          onPress={onSave}
        />
      </View>
    </View>
  );
}
