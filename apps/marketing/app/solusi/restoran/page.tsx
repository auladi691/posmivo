import { access, pageMetadata } from '../../access';
import { SolutionPage } from '../../solutions';
import '../../pages.css';

export const metadata = pageMetadata('/solusi/restoran/', {
  title: 'Kasir restoran: tagihan meja dan pesanan tambahan',
  description: 'Catat pesanan pertama, tambahkan menu berikutnya ke tagihan meja yang sama, lalu selesaikan dalam satu pembayaran.',
});

export default function Page() {
  return <main id="utama"><SolutionPage slug="restoran" access={{ free: access.free, pro: access.pro }} /></main>;
}
