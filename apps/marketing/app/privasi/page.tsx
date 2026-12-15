import type { Metadata } from 'next';
import { Privacy } from '../help';
import '../help.css';

// Naskah resmi belum disahkan: jangan diindeks dan keluarkan dari sitemap.
export const metadata: Metadata = {
  title: 'Kebijakan privasi',
  description: 'Pelajari bagaimana data kamu digunakan saat mengunjungi website dan memakai Posmivo.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <main id="utama"><Privacy /></main>;
}
