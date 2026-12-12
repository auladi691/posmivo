'use client';

import { useState } from 'react';
import {
  Button,
  DataTable,
  Dialog,
  SurfaceCard,
} from '@/components/design-system';
import { SummaryCarousel } from '@/components/design-system/summary-carousel';
import { rupiah } from './lib';

type Outlet = { id: string; name: string; revenue: string; profit: string };

export function DashboardOutlets({
  summary,
  context,
}: {
  summary: { outlets: Outlet[]; revenue: number; profit: number };
  context: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const outlets = summary.outlets;
  const card = (o: Outlet) => (
    <>
      <h3 className="break-words text-base font-semibold">{o.name}</h3>
      <dl className="mt-3 grid gap-2 text-sm">
        <div>
          <dt>Penjualan</dt>
          <dd className="v8-tabular font-semibold">
            {rupiah(Number(o.revenue))}
          </dd>
        </div>
        <div>
          <dt>Laba kotor</dt>
          <dd className="v8-tabular">{rupiah(Number(o.profit))}</dd>
        </div>
      </dl>
    </>
  );
  return (
    <SurfaceCard
      title="Ringkasan outlet"
      subtitle="Mengikuti periode yang dipilih."
      headerAction={
        outlets.length > 1 && (
          <Button variant="tertiary" onClick={() => setShowAll(true)}>
            Lihat semua outlet
          </Button>
        )
      }
    >
      <p className="mb-3 text-sm">
        Penjualan gabungan: <strong>{rupiah(summary.revenue)}</strong> · Laba
        kotor: <strong>{rupiah(summary.profit)}</strong>
      </p>
      {outlets.length > 1 ? (
        <SummaryCarousel
          label="Ringkasan outlet"
          context={context}
          items={outlets}
          render={card}
        />
      ) : outlets[0] ? (
        card(outlets[0])
      ) : (
        <p>Belum ada outlet dengan laporan aktif.</p>
      )}
      <Dialog
        open={showAll && outlets.length > 1}
        onClose={() => setShowAll(false)}
        title="Semua outlet"
      >
        <DataTable
          rows={outlets}
          rowKey={(o) => o.id}
          regionLabel="Penjualan dan laba per outlet"
          mobileLayout="compare"
          columns={[
            { label: 'Outlet', render: (o) => o.name },
            {
              label: 'Penjualan',
              tabular: true,
              render: (o) => rupiah(Number(o.revenue)),
            },
            {
              label: 'Laba kotor',
              tabular: true,
              render: (o) => rupiah(Number(o.profit)),
            },
          ]}
        />
      </Dialog>
    </SurfaceCard>
  );
}
