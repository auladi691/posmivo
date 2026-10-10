import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = {
  title: 'POS Kedai',
  description: 'Kelola pesanan, persediaan, dan operasional kedai.',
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
