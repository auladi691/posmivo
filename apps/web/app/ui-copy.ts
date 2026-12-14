import { orderTypeLabel as contractOrderTypeLabel } from '@pos/contracts';
import { idDictionary } from '../lib/design-system/i18n/locales/id';

export function orderTypeLabel(type: unknown) {
  return type === 'takeaway' ? idDictionary.ordering.takeAway : contractOrderTypeLabel(type);
}

export const roleLabels: Record<string, string> = {
  owner: 'Pemilik',
  manager: 'Manajer',
  cashier: 'Kasir',
  staff: 'Staf',
  waiter: 'Pelayan',
};
export const permissionLabels: Record<string, string> = {
  'organization.manage': 'Kelola kedai',
  'outlet.manage': 'Kelola outlet',
  'users.manage': 'Kelola anggota tim',
  'roles.manage': 'Atur izin peran',
  'catalog.read': 'Lihat menu dan pesanan',
  'catalog.manage': 'Kelola menu dan resep',
  'inventory.read': 'Lihat stok dan riwayat bahan',
  'inventory.manage': 'Kelola persediaan',
  'orders.create': 'Buat dan tambah pesanan meja',
  'sales.create': 'Catat pesanan dan pembayaran',
  'sales.discount': 'Berikan diskon',
  'sales.void': 'Batalkan transaksi',
  'sales.refund': 'Catat pengembalian uang',
  'reports.read': 'Lihat laporan',
  'settings.manage': 'Ubah pengaturan',
  'audit.read': 'Lihat jejak aktivitas',
};
export function requestFailure(status: number, message?: string) {
  if (status >= 500)
    return 'Permintaan belum bisa diproses. Coba lagi sebentar ya.';
  if (message) return message;
  if (status === 401) return 'Sesimu sudah habis. Masuk kembali, ya.';
  if (status === 403)
    return 'Akunmu belum punya izin. Hubungi pemilik kedai, ya.';
  return 'Permintaan belum berhasil. Periksa isian dan coba lagi ya.';
}

const fieldLabels: Record<string, string> = {
  email: 'Email',
  phone: 'Nomor WhatsApp',
  password: 'Kata sandi',
  name: 'Nama',
  displayName: 'Nama anggota',
  businessName: 'Nama kedai',
  outletName: 'Nama outlet',
  sku: 'SKU',
  price: 'Harga',
  quantity: 'Jumlah',
  initialQuantity: 'Stok awal atau tambahan',
  unitCost: 'Biaya per satuan',
  reorderPoint: 'Batas minimum stok',
  expiryDate: 'Tanggal kedaluwarsa',
  reason: 'Alasan',
  role: 'Peran',
  openingCash: 'Kas awal',
  closingCash: 'Kas aktual',
  amount: 'Nominal',
  taxPercent: 'Pajak',
  servicePercent: 'Biaya layanan',
  logoUrl: 'Logo kedai',
  imageUrl: 'Foto menu',
  qrisImageUrl: 'Gambar QRIS',
  qrisLabel: 'Nama QRIS utama',
  mapsUrl: 'Tautan lokasi',
  address: 'Alamat',
  accentColor: 'Warna identitas',
  receiptPaidTitle: 'Judul struk lunas',
  receiptBillTitle: 'Judul tagihan sementara',
  splitReceiptTitle: 'Judul struk pisah tagihan',
  receiptHeader: 'Sub-judul struk',
  receiptPhone: 'Kontak di struk',
  receiptFooter: 'Pesan akhir struk lunas',
  receiptUnpaidFooter: 'Pesan akhir tagihan sementara',
  staffTicketTitle: 'Judul tiket gabungan',
  kitchenTicketTitle: 'Judul tiket dapur',
  barTicketTitle: 'Judul tiket bar',
  ticketFooter: 'Catatan kaki tiket produksi',
};
export function validationDetail(path: string, message: string) {
  const field = fieldLabels[path] ?? 'Isian formulir';
  // Zod v4 issue messages (apps/api uses zod 4); custom Indonesian refine messages pass through.
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/string to have >=(\d+) characters/, (m) => `minimal ${m[1]} karakter.`],
    [/string to have <=(\d+) characters/, (m) => `maksimal ${m[1]} karakter.`],
    [/number to be >=?(-?[\d.]+)/, (m) => `isi angka minimal ${m[1]}.`],
    [/number to be <=?(-?[\d.]+)/, (m) => `isi angka maksimal ${m[1]}.`],
    [/expected int\b/, () => 'gunakan angka bulat tanpa koma.'],
    [/email/i, () => 'masukkan alamat email yang valid.'],
    [/must start with "https:\/\/"/, () => 'gunakan tautan yang diawali https://.'],
    [/Invalid URL/i, () => 'masukkan tautan lengkap, misalnya https://contoh.com.'],
    [/expected string, received undefined/, () => 'jangan lupa diisi.'],
    [/expected number/, () => 'isi dengan angka.'],
    [/Invalid option/, () => 'pilih salah satu opsi yang tersedia.'],
    [/must match pattern/, () => 'periksa lagi formatnya.'],
  ];
  for (const [pattern, text] of rules) {
    const match = message.match(pattern);
    if (match) return `${field}: ${text(match)}`;
  }
  if (/^Too (small|big)|^Invalid |^Unrecognized /i.test(message))
    return `${field}: periksa format dan batas nilai pada formulir.`;
  return `${field}: ${message}`;
}

export function fieldValidation(
  label: string,
  validity: Pick<
    ValidityState,
    'valueMissing' | 'typeMismatch' | 'rangeUnderflow' | 'rangeOverflow'
  > &
    Partial<Pick<ValidityState, 'tooShort'>>,
  min?: string,
  max?: string,
  minLength?: number,
) {
  if (validity.valueMissing)
    return label.endsWith('?')
      ? `Kolom “${label}” jangan lupa diisi, ya.`
      : `${label} jangan lupa diisi, ya.`;
  if (validity.tooShort && minLength && minLength > 0)
    return `${label} minimal ${minLength} karakter, ya.`;
  if (validity.typeMismatch) return `Periksa format ${label.toLowerCase()}, ya.`;
  if (validity.rangeUnderflow) return `${label} minimal ${min}, ya.`;
  if (validity.rangeOverflow) return `${label} maksimal ${max}, ya.`;
  return `Coba periksa lagi nilai ${label.toLowerCase()}, ya.`;
}
