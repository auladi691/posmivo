import { access, pageMetadata } from '../../access';
import { SolutionPage } from '../../solutions';
import '../../pages.css';

export const metadata = pageMetadata('/solusi/cepat-saji/', {
  title: 'Kasir gerai cepat saji: makan di sini atau take away',
  description: 'Tentukan jenis pesanan sejak awal, cek isi pesanan, lalu catat pembayaran tunai atau QRIS statis.',
});

export default function Page() {
  return <main id="utama"><SolutionPage slug="cepat-saji" access={{ free: access.free, pro: access.pro }} /></main>;
}
