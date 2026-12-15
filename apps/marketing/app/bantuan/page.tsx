import { pageMetadata } from '../access';
import { Help } from '../help';
import '../help.css';

export const metadata = pageMetadata('/bantuan/', {
  title: 'Pusat bantuan Posmivo',
  description: 'Cari panduan untuk menyiapkan outlet, menerima pesanan, atau mengecek hasil jualan di Posmivo.',
});

export default function Page() {
  return <main id="utama"><Help /></main>;
}
