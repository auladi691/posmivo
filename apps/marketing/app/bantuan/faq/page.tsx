import { pageMetadata } from '../../access';
import { FAQ } from '../../help';
import '../../help.css';

export const metadata = pageMetadata('/bantuan/faq/', {
  title: 'Pertanyaan umum tentang Posmivo',
  description: 'Jawaban tentang paket Free, QR meja, pembayaran QRIS statis, akses tim, dan biaya Pro per outlet.',
});

export default function Page() {
  return <main id="utama"><FAQ /></main>;
}
