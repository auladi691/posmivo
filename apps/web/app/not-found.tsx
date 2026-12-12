import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="offlineFallbackPage receiptPage">
      <section className="offlineFallbackCard">
        <h1>Halaman tidak ditemukan</h1>
        <p>Periksa alamat halaman atau kembali ke aplikasi Posmivo.</p>
        <Link className="offlineHomeCta" href="/">Kembali ke aplikasi</Link>
      </section>
    </main>
  );
}
