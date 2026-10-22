import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { FeedbackProvider } from './feedback';
import './styles.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-ui',
});

export const metadata: Metadata = {
  title: 'Halmit | Coffee & Resto',
  description:
    'Ruang kerja Halmit untuk pesanan, persediaan, dan operasional coffee & resto.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={inter.variable}>
      <body>
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
