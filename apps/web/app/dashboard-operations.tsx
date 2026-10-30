'use client';
import { date, rupiah, type Row } from './lib';
import { shiftOpenedOnEarlierDay } from './shift-status';
import styles from './dashboard.module.css';

function ConditionIcon({ kind }: { kind: 'shift' | 'stock' | 'menu' }) {
  return (
    <span className={styles.conditionIcon} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path
          d={
            kind === 'shift'
              ? 'M12 8v4l3 2 M21 12a9 9 0 11-18 0 9 9 0 0118 0'
              : kind === 'stock'
                ? 'M3 7l9-4 9 4v10l-9 4-9-4V7z M3 7l9 4 9-4 M12 11v10 M7 5l10 4'
                : 'M6 3h12v18H6z M9 7h6 M9 11h6 M9 15h4'
          }
        />
      </svg>
    </span>
  );
}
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
  const oldShift = shifts.some((shift) =>
    shiftOpenedOnEarlierDay(shift.opened_at),
  );
  const menuAttention =
    menu && (Number(menu.drafts) > 0 || Number(menu.active) === 0);
  const needsAttention =
    (has('shifts') && (!shifts.length || oldShift)) ||
    (has('inventory') && lowStock.length > 0) ||
    (has('catalog') && menuAttention);
  return (
    <aside
      className={styles.operationsPanel}
      aria-label="Kondisi kedai saat ini"
    >
      <div className={styles.operationHeading}>
        <div>
          <h2>Kondisi kedai</h2>
          <p>Saat ini</p>
        </div>
        <span
          className={`${styles.conditionStatus} ${needsAttention ? styles.attention : styles.positive}`}
        >
          {needsAttention && (
            <i className={styles.liveIndicator} aria-hidden="true" />
          )}
          {needsAttention ? 'Perlu perhatian' : 'Tidak ada peringatan'}
        </span>
      </div>
      {has('shifts') && (
        <section className={styles.conditionSection}>
          <div className={styles.conditionRow}>
            <ConditionIcon kind="shift" />
            <h3>
              {oldShift
                ? 'Shift perlu ditutup'
                : shifts.length
                  ? 'Shift aktif'
                  : 'Shift belum dibuka'}
            </h3>
            {can('sales.create') && (
              <button type="button" onClick={() => goTo('shifts')}>
                {shifts.length ? 'Lihat shift' : 'Buka shift'}
              </button>
            )}
          </div>
          {shifts.length ? (
            shifts.map((shift) => (
              <div key={shift.id} className={styles.conditionBody}>
                <p>
                  Dibuka {date(shift.opened_at)} oleh {shift.display_name}.
                </p>
                <p className={styles.expectedCash}>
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
                  <p className={styles.conditionWarning}>
                    Shift hari sebelumnya belum ditutup.
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className={styles.conditionBody}>
              Buka shift sebelum menerima pembayaran.
            </p>
          )}
        </section>
      )}
      {has('inventory') && (
        <section className={styles.conditionSection}>
          <div className={styles.conditionRow}>
            <ConditionIcon kind="stock" />
            <h3>
              {lowStock.length
                ? `${lowStock.length} bahan menipis`
                : 'Stok cukup'}
            </h3>
            {can('inventory.read') && (
              <button type="button" onClick={() => goTo('inventory')}>
                Lihat stok
              </button>
            )}
          </div>
          <p
            className={`${styles.conditionBody} ${lowStock.length ? styles.conditionWarning : ''}`}
          >
            {lowStock.length
              ? `${lowStock
                  .slice(0, 3)
                  .map((item) => item.name)
                  .join(
                    ', ',
                  )}${lowStock.length > 3 ? `, dan ${lowStock.length - 3} bahan lainnya.` : '.'}`
              : 'Tidak ada peringatan stok.'}
          </p>
        </section>
      )}
      {has('catalog') && menu && (
        <section className={styles.conditionSection}>
          <div className={styles.conditionRow}>
            <ConditionIcon kind="menu" />
            <h3>
              {Number(menu.drafts)
                ? `${menu.drafts} menu belum siap`
                : Number(menu.active) === 0
                  ? 'Belum ada menu aktif'
                  : 'Menu siap dijual'}
            </h3>
            {can('catalog.manage') && (
              <button type="button" onClick={() => goTo('catalog')}>
                Lihat menu
              </button>
            )}
          </div>
          <p className={styles.conditionBody}>
            {Number(menu.drafts)
              ? 'Lengkapi resep agar menu dapat dipesan di kasir.'
              : Number(menu.active) === 0
                ? 'Tambahkan menu dan resep untuk mulai menjual.'
                : `${menu.ready} menu memiliki resep aktif.`}
          </p>
        </section>
      )}
    </aside>
  );
}
