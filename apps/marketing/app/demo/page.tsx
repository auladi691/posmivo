import { access, pageMetadata } from '../access';
import { DemoClient } from './demo-client';
import '../pages.css';

export const metadata = pageMetadata('/demo/', {
  title: 'Coba satu shift kasir tanpa daftar',
  description: 'Layani satu Americano take away dari buka sampai tutup shift di browser. Semua angka hanya contoh, tanpa akun atau transaksi nyata.',
});

export default function Demo() {
  return (
    <main id="utama" className="pageHero demoPage">
      <div className="wrap">
        <div className="intro">
          <h1>Satu Americano untuk dibawa pulang</h1>
          <p className="lead">Coba layani satu pelanggan sampai tutup shift. Semua angka di sini hanya contoh.</p>
        </div>
        <DemoClient free={access.free} />
      </div>
    </main>
  );
}
