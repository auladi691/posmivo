import type { Metadata } from 'next';
import { Terms } from '../help';
import '../help.css';

// Naskah resmi belum disahkan: jangan diindeks dan keluarkan dari sitemap.
export const metadata: Metadata = {
  title: 'Syarat dan ketentuan',
  description: 'Baca ketentuan penggunaan akun, paket, dan layanan Posmivo.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <main id="utama"><Terms /></main>;
}
