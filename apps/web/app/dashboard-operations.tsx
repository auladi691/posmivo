'use client';
import { date, rupiah, type Row } from './lib';
import { shiftOpenedOnEarlierDay } from './shift-status';

export function DashboardOperations({
  data,
  can,
  has,
  goTo,
}: {
  data: Row;
  can: (permission: string) => boolean;
  has: (feature: string) => boolean;
  goTo: (tab: string) => void;
}) {
  const shifts: Row[] = data.openShifts ?? [];
  const lowStock: Row[] = data.lowStock ?? [];
  const menu = data.menuReadiness;
  return (
    <aside className="dashboardOperations" aria-label="Kondisi kedai saat ini">
      <div className="sectionTitle">
        <h2>Kondisi kedai</h2>
        <span className="muted">Saat ini</span>
      </div>
      {has('shifts') && (
        <section>
          <div className="dashboardOperationRow">
            <h3>
              {shifts.length ? 'Shift outlet aktif' : 'Shift belum dibuka'}
            </h3>
            {can('sales.create') && (
              <button onClick={() => goTo('shifts')}>
                {shifts.length ? 'Lihat shift' : 'Buka shift'}
              </button>
            )}
          </div>
          {shifts.length ? (
            shifts.map((shift) => (
              <div key={shift.id}>
                <p className="muted">
                  Dibuka {date(shift.opened_at)} oleh {shift.display_name}.
                </p>
                <p>
                  Kas seharusnya{' '}
                  <strong>
                    {rupiah(
                      Number(shift.opening_cash) +
                        Number(shift.cash_sales) +
                        Number(shift.cash_movements),
                    )}
                  </strong>
                </p>
                {shiftOpenedOnEarlierDay(shift.opened_at) && (
                  <p className="warningText">
                    Shift hari sebelumnya belum ditutup.
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="muted">Buka shift sebelum menerima pembayaran.</p>
          )}
        </section>
      )}
      {has('inventory') && (
        <section>
          <div className="dashboardOperationRow">
            <h3>
              {lowStock.length
                ? `${lowStock.length} bahan perlu diperiksa`
                : 'Stok cukup'}
            </h3>
            {can('inventory.read') && (
              <button onClick={() => goTo('inventory')}>Lihat stok</button>
            )}
          </div>
          {lowStock.length > 0 && (
            <p className="warningText">
              {lowStock
                .slice(0, 3)
                .map((item) => item.name)
                .join(', ')}
              {lowStock.length > 3
                ? `, dan ${lowStock.length - 3} bahan lainnya.`
                : '.'}
            </p>
          )}
        </section>
      )}
      {has('catalog') && menu && (
        <details
          className="dashboardMenuStatus"
          open={Number(menu.drafts) > 0 || Number(menu.active) === 0}
        >
          <summary>
            {Number(menu.drafts)
              ? `${menu.drafts} menu belum siap dijual`
              : Number(menu.active) === 0
                ? 'Belum ada menu aktif'
                : `${menu.ready} menu memiliki resep aktif`}
          </summary>
          <p className="muted">
            {Number(menu.drafts)
              ? 'Lengkapi resep agar menu dapat dipesan di kasir.'
              : Number(menu.active) === 0
                ? 'Tambahkan menu dan resep untuk mulai menjual.'
                : 'Ketersediaan menu mengikuti stok bahan yang bisa dipakai.'}
          </p>
          {can('catalog.manage') && (
            <button onClick={() => goTo('catalog')}>
              Periksa menu & resep
            </button>
          )}
        </details>
      )}
    </aside>
  );
}
