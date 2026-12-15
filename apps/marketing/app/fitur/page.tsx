import { pageMetadata } from '../access';
import { Features } from '../features';
import '../features.css';

export const metadata = pageMetadata('/fitur/', {
  title: 'Fitur aplikasi kasir Posmivo',
  description: 'Kasir, pesanan, meja, self order, stok, karyawan, shift dan kas, serta laporan dalam satu aplikasi kasir untuk kedai dan restoran.',
});

export default function Page() {
  return <main id="utama"><Features /></main>;
}
