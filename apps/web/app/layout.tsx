import type { Metadata } from 'next';
import { FeedbackProvider } from './feedback';
import { ServiceWorkerRegistration } from './service-worker-registration';
import './styles.css';

export const metadata: Metadata = {
  title: 'Halmit | Coffee & Resto',
  description:
    'Ruang kerja Halmit untuk pesanan, persediaan, dan operasional coffee & resto.',
  icons: {
    icon: '/images/halmit-logo.png',
    apple: '/images/halmit-logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <FeedbackProvider>{children}</FeedbackProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
