import type { Metadata } from 'next';
import { OwnerInvitation } from './owner-invitation';

export const metadata: Metadata = {
  title: 'Undangan pemilik | Posmivo',
  robots: { index: false },
  referrer: 'no-referrer',
};

export default function OwnerInvitationPage() {
  return <OwnerInvitation />;
}
