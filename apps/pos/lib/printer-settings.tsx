import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import type { BondedPrinter } from 'expo-pos-printer';
import type { Row } from './api';
import { Button, Input, s } from './ui';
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
};

function targetStatus(profile: PrinterProfile) {
  if (!profile.enabled) return { label: 'Nonaktif', ready: false };
  if (printerState(profile).configured)
    return { label: 'Siap digunakan', ready: true };
  return { label: 'Perlu diatur', ready: false };
}

export function PrinterSettingsPanel({
  value,
  paired,
  categories,
  busy,
  onChange,
  onFindBluetooth,
  onSave,
  onTest,
}: {
  value: PrinterSettings;
  paired: BondedPrinter[];
  categories: Row[];
  busy: boolean;
  onChange: (value: PrinterSettings) => void;
  onFindBluetooth: () => void;
  onSave: () => void;
  onTest: (target: PrinterTarget) => void;
}) {
  const [target, setTarget] = useState<PrinterTarget>('customer');
  const profile = value[target];
  const status = targetStatus(profile);
  const update = (patch: Partial<PrinterProfile>) =>
    onChange({ ...value, [target]: { ...profile, ...patch } });

  return (
    <View style={s.printerPanel}>
      <View style={s.printerTabs}>
        {(['customer', 'staff'] as PrinterTarget[]).map((item) => {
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
                ['lan', 'Jaringan LAN'],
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
                    Daftar perangkat dari pengaturan Bluetooth Android.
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
                  onChangeText={(port) => update({ port: Number(port) || 0 })}
                  keyboardType="number-pad"
                  maxLength={5}
                />
              </View>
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
                        update({ paperWidth: paperWidth as 58 | 80 })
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
                'Cari alamat IP printer dan tetapkan agar tidak berubah.',
                'Masukkan IP dan port 9100, simpan, lalu lakukan tes cetak.',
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
              Mencetak satu lembar contoh ke printer ini.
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
          title={busy ? 'Menyimpan…' : 'Simpan perubahan'}
          disabled={busy}
          onPress={onSave}
        />
      </View>
    </View>
  );
}
