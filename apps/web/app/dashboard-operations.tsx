'use client';
import { AlertCircle, Boxes, ClipboardList, Clock } from 'lucide-react';
import { date, rupiah, type Row } from './lib';
import { shiftOpenedOnEarlierDay } from './shift-status';
import styles from './dashboard.module.css';

const conditionIcons = {
  shift: Clock,
  stock: Boxes,
  menu: ClipboardList,
} as const;

function ConditionIcon({ kind }: { kind: 'shift' | 'stock' | 'menu' }) {
  const Icon = conditionIcons[kind];
  return (
    <span className={styles.conditionIcon} aria-hidden="true">
      <Icon strokeWidth={1.75} />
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
            <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
          )}
          {needsAttention ? 'Perlu perhatian' : 'Tidak ada peringatan'}
        </span>
      </div>
      <div className={styles.operationsGrid}>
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
                ? 'Tambahkan menu dan resep untuk mulai berjualan.'
                : `${menu.ready} menu siap dengan resep aktif.`}
          </p>
        </section>
      )}
      </div>
    </aside>
  );
}
