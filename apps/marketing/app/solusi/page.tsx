import { pageMetadata } from '../access';
import { SolutionsIndex } from '../solutions';
import '../pages.css';
import '../home.css';

export const metadata = pageMetadata('/solusi/', {
  title: 'Solusi kasir untuk kedai kopi, restoran, dan gerai cepat saji',
  description: 'Pilih situasi yang paling sering kamu temui: banyak pilihan minuman, pelanggan sering tambah pesanan, atau antrean take away.',
});

export default function Page() {
  return <main id="utama"><SolutionsIndex /></main>;
}
