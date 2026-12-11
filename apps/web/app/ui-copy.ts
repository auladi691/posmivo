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
  accentColor: 'Warna identitas',
};
export function validationDetail(path: string, message: string) {
  const field = fieldLabels[path] ?? 'Isian formulir';
  const length = message.match(/string to have >=(\d+) characters/);
  if (length) return `${field}: minimal ${length[1]} karakter.`;
  if (/email/i.test(message))
    return `${field}: masukkan alamat email yang valid.`;
  if (/^Too (small|big)|^Invalid |^Unrecognized /i.test(message))
    return `${field}: periksa format dan batas nilai pada formulir.`;
  return `${field}: ${message}`;
}

export function fieldValidation(
  label: string,
  validity: Pick<
    ValidityState,
    'valueMissing' | 'typeMismatch' | 'rangeUnderflow' | 'rangeOverflow'
  >,
  min?: string,
  max?: string,
) {
  if (validity.valueMissing) return `${label} jangan lupa diisi, ya.`;
  if (validity.typeMismatch) return `Periksa format ${label.toLowerCase()}, ya.`;
  if (validity.rangeUnderflow) return `${label} minimal ${min}, ya.`;
  if (validity.rangeOverflow) return `${label} maksimal ${max}, ya.`;
  return `Coba periksa lagi nilai ${label.toLowerCase()}, ya.`;
}
