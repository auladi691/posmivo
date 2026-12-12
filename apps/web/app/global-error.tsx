'use client';

import './globals.css';

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="id" data-theme="light" style={{ colorScheme: 'light' }}>
      <head><title>Aplikasi belum bisa dibuka · Posmivo</title></head>
      <body>
        <main className="offlineFallbackPage receiptPage">
          <section className="offlineFallbackCard">
            <h1>Aplikasi belum bisa dibuka</h1>
            <p>Coba muat kembali halaman ini.</p>
            <button className="offlineHomeCta" type="button" onClick={retry}>Coba lagi</button>
          </section>
        </main>
      </body>
    </html>
  );
}
