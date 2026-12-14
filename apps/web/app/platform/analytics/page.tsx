import type { Metadata } from 'next';
import { RevenueAnalytics } from './revenue-analytics';

export const metadata: Metadata = { title: 'Analitik langganan | Posmivo', robots: { index: false } };

export default function AnalyticsPage() {
  return <RevenueAnalytics />;
}
