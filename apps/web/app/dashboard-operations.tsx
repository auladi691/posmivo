'use client';
import { AlertCircle, ChevronRight, Store } from 'lucide-react';
import { Button, StatusBadge } from '../components/design-system';
import { date, number, rupiah, type Row } from './lib';
import { shiftOpenedOnEarlierDay } from './shift-status';
import styles from './dashboard.module.css';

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
  const primaryShift = shifts[0];
  const lowStock: Row[] = data.lowStock ?? [];
  const menu = data.menuReadiness;
  const oldShift = shifts.some((shift) =>
    shiftOpenedOnEarlierDay(shift.opened_at),
  );
  const shiftAttention = oldShift || !shifts.length;
  const tracksRecipes = has('inventory') && has('recipes');
  const menuDrafts = tracksRecipes ? Number(menu?.drafts ?? 0) : 0;
  const menuAttention =
    menu && (menuDrafts > 0 || Number(menu.active) === 0);
  const needsAttention =
    (has('shifts') && shiftAttention) ||
    (has('inventory') && lowStock.length > 0) ||
    (has('catalog') && menuAttention);
  const primaryExpectedCash = primaryShift
    ? Number(primaryShift.opening_cash) +
      Number(primaryShift.cash_sales) +
      Number(primaryShift.cash_movements)
    : 0;
  return (
    <aside
      className={styles.operationsPanel}
      aria-label="Kondisi kedai saat ini"
    >
      <header className={styles.pkCardHead}>
        <span className={styles.pkChip} aria-hidden="true">
          <Store size={15} strokeWidth={2} />
        </span>
        <h2 className={styles.pkLabel}>Kondisi kedai</h2>
        <span
          className={`${styles.conditionStatus} ${needsAttention ? styles.attention : styles.positive}`}
        >
          {needsAttention && (
            <AlertCircle size={13} strokeWidth={2.2} aria-hidden="true" />
          )}
          {needsAttention ? 'Perlu perhatian' : 'Tidak ada peringatan'}
        </span>
      </header>
      <div className={styles.operationsGrid}>
        {has('shifts') && (
          <section className={`shiftSummary ${styles.conditionShift}`}>
            <div className="shiftSummaryHead">
              <StatusBadge tone={shiftAttention ? 'warning' : 'success'}>
                {oldShift
                  ? 'Shift perlu ditutup'
                  : shifts.length
                    ? 'Shift aktif'
                    : 'Shift belum dibuka'}
              </StatusBadge>
              {can('sales.create') && (
                <Button
                  size="sm"
                  variant={shiftAttention ? 'primary' : 'secondary'}
                  onClick={() => goTo('shifts')}
                >
                  {shifts.length ? 'Lihat shift' : 'Buka shift'}
                </Button>
              )}
            </div>
            {primaryShift ? (
              <>
                <div className="shiftSummaryMetric isHighlight">
                  <small>Kas seharusnya di laci</small>
                  <strong>{rupiah(primaryExpectedCash)}</strong>
                </div>
                <div>
                  <p className="shiftSummaryMeta">
                    Dibuka {date(primaryShift.opened_at)} oleh{' '}
                    {primaryShift.display_name}.
                  </p>
                  {oldShift && (
                    <p className="shiftSummaryMeta">
                      Shift hari sebelumnya belum ditutup.
                    </p>
                  )}
                  {shifts.length > 1 && (
                    <p className="shiftSummaryMeta">
                      +{shifts.length - 1} shift aktif lainnya
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="shiftSummaryMetric isHighlight">
                <strong>Belum aktif</strong>
                <span>Buka shift sebelum menerima pembayaran.</span>
              </div>
            )}
          </section>
        )}
        {has('inventory') && (
          <section
            className={styles.conditionSection}
            data-tone={lowStock.length ? 'warning' : 'ok'}
          >
            <div className={styles.conditionTileHead}>
              <span className={styles.conditionTileLabel}>
                <i aria-hidden="true" />
                Persediaan
              </span>
              {can('inventory.read') && (
                <button
                  type="button"
                  className={styles.conditionTileBtn}
                  onClick={() => goTo('inventory')}
                >
                  Lihat stok
                  <ChevronRight size={13} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className={styles.conditionTileFigure}>
              <strong>
                {lowStock.length ? number(lowStock.length) : 'Aman'}
              </strong>
              <h3>{lowStock.length ? 'bahan menipis' : 'Stok cukup'}</h3>
            </div>
            {lowStock.length ? <ul className="m-0 list-none divide-y divide-[var(--color-border-subtle)] p-0">
              {lowStock.map(item => <li key={item.id ?? item.name} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words">{item.name}</span>
                <strong className="v8-tabular">{number(item.balance)} {item.base_unit}</strong>
              </li>)}
            </ul> : <p className={styles.conditionBody}>Tidak ada peringatan stok.</p>}
          </section>
        )}
        {has('catalog') && menu && (
          <section
            className={styles.conditionSection}
            data-tone={menuAttention ? 'warning' : 'ok'}
          >
            <div className={styles.conditionTileHead}>
              <span className={styles.conditionTileLabel}>
                <i aria-hidden="true" />
                Kesiapan menu
              </span>
              {can('catalog.manage') && (
                <button
                  type="button"
                  className={styles.conditionTileBtn}
                  onClick={() => goTo('catalog')}
                >
                  Lihat menu
                  <ChevronRight size={13} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className={styles.conditionTileFigure}>
              <strong>
                {menuDrafts
                  ? number(menuDrafts)
                  : Number(menu.active) === 0
                    ? '0'
                    : number(tracksRecipes ? menu.ready : menu.active)}
              </strong>
              <h3>
                {menuDrafts
                  ? 'menu belum siap'
                  : Number(menu.active) === 0
                    ? 'menu aktif'
                    : 'menu siap dijual'}
              </h3>
            </div>
            <p className={styles.conditionBody}>
              {menuDrafts
                ? 'Lengkapi resep agar menu dapat dipesan di kasir.'
                : Number(menu.active) === 0
                  ? tracksRecipes
                    ? 'Tambahkan menu dan resep untuk mulai berjualan.'
                    : 'Tambahkan menu aktif untuk mulai berjualan.'
                  : tracksRecipes
                    ? 'Semua menu aktif sudah memiliki resep.'
                    : 'Semua menu aktif siap dipesan di kasir.'}
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}
