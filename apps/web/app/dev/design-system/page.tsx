import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShowcaseClient } from './showcase-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'posmivo V8 Design System Showcase',
  robots: { index: false, follow: false },
};

export default function DesignSystemShowcasePage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <ShowcaseClient />;
}
