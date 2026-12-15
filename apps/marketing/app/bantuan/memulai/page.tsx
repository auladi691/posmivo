import { access, pageMetadata } from '../../access';
import { Guide } from '../../help';
import '../../help.css';

export const metadata = pageMetadata('/bantuan/memulai/', {
  title: 'Panduan memulai: siapkan outlet pertamamu',
  description: 'Lima langkah menyiapkan outlet di Posmivo: cek outlet, siapkan menu, siapkan tim, coba alur pesanan, dan catat kas awal.',
});

export default function Page() {
  return <main id="utama"><Guide login={access.login} /></main>;
}
