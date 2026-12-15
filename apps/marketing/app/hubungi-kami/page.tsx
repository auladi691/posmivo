import { pageMetadata } from '../access';
import { Contact } from '../help';
import '../help.css';

export const metadata = pageMetadata('/hubungi-kami/', {
  title: 'Hubungi Posmivo',
  description: 'Pilih topik bantuan penggunaan atau konsultasi paket Custom. Siapkan pesan dan lanjutkan ke WhatsApp saat kamu siap.',
});

export default function Page() {
  return <main id="utama"><Contact /></main>;
}
