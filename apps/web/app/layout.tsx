import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = {
  title: 'Halmit | Coffee & Resto',
  description:
    'Ruang kerja Halmit untuk pesanan, persediaan, dan operasional coffee & resto.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
