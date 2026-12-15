import { access, pageMetadata } from '../../access';
import { SolutionPage } from '../../solutions';
import '../../pages.css';

export const metadata = pageMetadata('/solusi/kedai-kopi/', {
  title: 'Kasir untuk kedai kopi: varian, catatan, dan resep',
  description: 'Pilih panas atau dingin, tulis permintaan tiap gelas, dan cek pemakaian bahan sesuai resep dengan Pro.',
});

export default function Page() {
  return <main id="utama"><SolutionPage slug="kedai-kopi" access={{ free: access.free, pro: access.pro }} /></main>;
}
