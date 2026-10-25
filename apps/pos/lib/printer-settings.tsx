import { Pressable, Switch, Text, View } from 'react-native';
import type { BondedPrinter } from 'expo-pos-printer';
import type { Row } from './api';
import { Button, Input, s } from './ui';
import type {
  PrinterConnection,
  PrinterProfile,
  PrinterSettings,
  PrinterTarget,
} from './printer';

const labels: Record<PrinterTarget, { title: string; detail: string }> = {
  customer: {
    title: 'Struk pelanggan',
    detail: 'RPP02N · Bluetooth · kertas 58 mm',
  },
  staff: {
    title: 'Tiket staf',
    detail: 'TM-T82X · jaringan lokal · kertas 80 mm',
  },
};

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
  const update = (target: PrinterTarget, patch: Partial<PrinterProfile>) =>
    onChange({ ...value, [target]: { ...value[target], ...patch } });
  return (
    <View style={{ gap: 16, paddingBottom: 20 }}>
      <Text style={s.subtitle}>Printer otomatis</Text>
      <Text style={s.muted}>
        Pengaturan tersimpan di tablet ini. Struk pelanggan dan tiket staf
        berjalan terpisah agar salah satu printer tidak menghambat yang lain.
      </Text>
      {(['customer', 'staff'] as PrinterTarget[]).map((target) => {
        const profile = value[target];
        return (
          <View key={target} style={s.printerCard}>
            <View style={s.between}>
              <View style={{ flex: 1 }}>
                <Text style={s.bold}>{labels[target].title}</Text>
                <Text style={s.small}>{labels[target].detail}</Text>
              </View>
              <Switch
                accessibilityLabel={`Aktifkan ${labels[target].title}`}
                value={profile.enabled}
                onValueChange={(enabled) => update(target, { enabled })}
              />
            </View>
            <Input
              label="Nama printer"
              value={profile.name}
              onChangeText={(name) => update(target, { name })}
              maxLength={100}
            />
            <Text style={s.label}>Koneksi</Text>
            <View style={s.segmented}>
              {(
                [
                  ['bluetooth', 'Bluetooth'],
                  ['lan', 'Jaringan LAN'],
                ] as [PrinterConnection, string][]
              ).map(([connection, label]) => (
                <Pressable
                  key={connection}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: profile.connection === connection,
                  }}
                  style={[
                    s.segment,
                    profile.connection === connection && s.segmentActive,
                  ]}
                  onPress={() => update(target, { connection })}
                >
                  <Text
                    style={[
                      s.buttonText,
                      profile.connection === connection && { color: '#fff' },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {profile.connection === 'bluetooth' ? (
              <>
                <View style={[s.between, { marginTop: 12 }]}>
                  <Text style={s.label}>Perangkat yang dipasangkan</Text>
                  <Button title="Cari ulang" onPress={onFindBluetooth} />
                </View>
                {!paired.length && (
                  <Text style={s.muted}>
                    Pasangkan RPP02N dari Pengaturan Bluetooth Android, lalu
                    pilih Cari ulang.
                  </Text>
                )}
                {paired.map((device) => (
                  <Pressable
                    key={device.address}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked: profile.bluetoothAddress === device.address,
                    }}
                    style={[
                      s.printerChoice,
                      profile.bluetoothAddress === device.address &&
                        s.printerChoiceActive,
                    ]}
                    onPress={() =>
                      update(target, {
                        bluetoothAddress: device.address,
                        name:
                          profile.name ||
                          `${device.name} · ${labels[target].title}`,
                      })
                    }
                  >
                    <Text style={s.bold}>{device.name}</Text>
                    <Text style={s.small}>{device.address}</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <View style={s.row}>
                <View style={{ flex: 1, minWidth: 190 }}>
                  <Input
                    label="Alamat IP printer"
                    value={profile.host}
                    onChangeText={(host) => update(target, { host })}
                    keyboardType="numbers-and-punctuation"
                    placeholder="Contoh: 192.168.1.50"
                    autoCapitalize="none"
                  />
                </View>
                <View style={{ width: 110 }}>
                  <Input
                    label="Port"
                    value={String(profile.port)}
                    onChangeText={(port) =>
                      update(target, { port: Number(port) || 0 })
                    }
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </View>
              </View>
            )}
            <Text style={s.label}>Lebar kertas</Text>
            <View style={s.row}>
              {[58, 80].map((paperWidth) => (
                <Button
                  key={paperWidth}
                  title={`${paperWidth} mm`}
                  primary={profile.paperWidth === paperWidth}
                  onPress={() =>
                    update(target, { paperWidth: paperWidth as 58 | 80 })
                  }
                />
              ))}
            </View>
            <View style={[s.between, { marginTop: 12 }]}>
              <View>
                <Text style={s.label}>Jumlah salinan</Text>
                <Text style={s.muted}>Maksimal 3 salinan per tugas.</Text>
              </View>
              <View style={s.row}>
                <Button
                  title="−"
                  onPress={() =>
                    update(target, { copies: Math.max(1, profile.copies - 1) })
                  }
                />
                <Text style={s.bold}>{profile.copies}</Text>
                <Button
                  title="+"
                  onPress={() =>
                    update(target, { copies: Math.min(3, profile.copies + 1) })
                  }
                />
              </View>
            </View>
            {target === 'staff' && categories.length > 0 && (
              <View style={{ gap: 8, marginTop: 8 }}>
                <Text style={s.label}>Kategori yang mencetak tiket</Text>
                <Text style={s.muted}>
                  Tanpa pilihan berarti semua kategori dikirim ke printer staf.
                </Text>
                <View style={s.row}>
                  {categories.map((category) => {
                    const active = profile.categoryIds.includes(category.id);
                    return (
                      <Button
                        key={category.id}
                        title={category.name}
                        primary={active}
                        onPress={() =>
                          update(target, {
                            categoryIds: active
                              ? profile.categoryIds.filter(
                                  (categoryId) => categoryId !== category.id,
                                )
                              : [...profile.categoryIds, category.id],
                          })
                        }
                      />
                    );
                  })}
                </View>
              </View>
            )}
            <Button
              title={`Tes ${labels[target].title.toLowerCase()}`}
              disabled={busy || !profile.enabled}
              onPress={() => onTest(target)}
            />
          </View>
        );
      })}
      <View style={s.noteBox}>
        <Text style={s.bold}>Cara koneksi</Text>
        <Text style={s.muted}>
          RPP02N: pasangkan sekali lewat Bluetooth Android. TM-T82X: hubungkan
          printer dengan kabel LAN ke router yang sama, lalu masukkan IP tetap
          dan port 9100. Setelah tersimpan, tablet mencoba ulang otomatis saat
          koneksi terputus.
        </Text>
      </View>
      <Button
        primary
        title={busy ? 'Menyimpan…' : 'Simpan pengaturan printer'}
        disabled={busy}
        onPress={onSave}
      />
    </View>
  );
}
