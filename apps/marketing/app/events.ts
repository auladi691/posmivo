// Adapter analitik lokal: belum ada integrasi atau persetujuan resmi, jadi tidak ada transmisi keluar.
// Hubungkan: ganti isi `track` dengan pemanggil penyedia setelah mekanisme persetujuan tersedia.
// Jangan kirim kontak, isi formulir, nama usaha, atau isi pesan.
export type MarketingEvent =
  | 'signup_free_click'
  | 'signup_pro_click'
  | 'demo_start'
  | 'demo_complete'
  | 'pricing_calculate'
  | 'recommendation_complete'
  | 'custom_contact_click';

export type EventRecord = { name: MarketingEvent; category?: string; at: number };

declare global {
  interface Window {
    posmivoEvents?: EventRecord[];
  }
}

export function track(name: MarketingEvent, category?: string) {
  if (typeof window === 'undefined') return;
  const record: EventRecord = { name, category, at: Date.now() };
  (window.posmivoEvents ??= []).push(record);
  window.dispatchEvent(new CustomEvent('posmivo:event', { detail: record }));
}

/** Klik tautan pendaftaran dicatat sebagai klik, bukan konversi; konversi aktual terjadi di aplikasi kasir. */
export function eventForHref(href: string, custom = false): MarketingEvent | null {
  if (href.endsWith('/?daftar=free')) return 'signup_free_click';
  if (href.endsWith('/?daftar=pro')) return 'signup_pro_click';
  if (custom && href.startsWith('https://wa.me/')) return 'custom_contact_click';
  return null;
}
