import type { Metadata } from 'next';
import { PlatformClients } from './platform-clients';

export const metadata: Metadata = { title: 'Admin Platform | Posmivo', robots: { index: false } };

export default function PlatformPage() {
  return <PlatformClients />;
}
