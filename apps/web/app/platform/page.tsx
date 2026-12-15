import type { Metadata } from 'next';
import { BerandaContent } from './beranda-content';

export const metadata: Metadata = { title: 'Beranda Admin | Posmivo', robots: { index: false } };

export default function PlatformPage() {
  return <BerandaContent />;
}
