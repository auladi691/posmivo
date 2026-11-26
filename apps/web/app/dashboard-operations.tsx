'use client';
import { AlertCircle, ChevronRight, Store } from 'lucide-react';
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
  const menuAttention =
    menu && (Number(menu.drafts) > 0 || Number(menu.active) === 0);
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
          <section
            className={`${styles.conditionSection} ${styles.conditionDark}`}
            data-tone={shiftAttention ? 'warning' : 'ok'}
          >
            <div className={styles.conditionDarkHead}>
              <span className={styles.conditionDarkBadge}>
                <i aria-hidden="true" />
                {oldShift
                  ? 'Shift perlu ditutup'
                  : shifts.length
                    ? 'Shift aktif'
                    : 'Shift belum dibuka'}
              </span>
              {can('sales.create') && (
                <button
                  type="button"
                  className={
                    shiftAttention
                      ? styles.conditionDarkCtaLime
                      : styles.conditionDarkCtaGlass
                  }
                  onClick={() => goTo('shifts')}
                >
                  {shifts.length ? 'Lihat shift' : 'Buka shift'}
                </button>
              )}
            </div>
            {primaryShift ? (
              <>
                <div className={styles.conditionDarkMetric}>
                  <span className={styles.conditionDarkMetricLabel}>
                    Kas seharusnya
                  </span>
                  <strong className={styles.conditionDarkValue}>
                    {rupiah(primaryExpectedCash)}
                  </strong>
                </div>
                <div className={styles.conditionDarkFoot}>
                  <p className={styles.conditionSub}>
                    Dibuka {date(primaryShift.opened_at)} oleh{' '}
                    {primaryShift.display_name}.
                  </p>
                  {oldShift && (
                    <p className={styles.conditionWarning}>
                      Shift hari sebelumnya belum ditutup.
                    </p>
                  )}
                  {shifts.length > 1 && (
                    <p className={styles.conditionSub}>
                      +{shifts.length - 1} shift aktif lainnya
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className={styles.conditionDarkMetric}>
                <strong className={styles.conditionDarkValue}>Belum aktif</strong>
                <p className={styles.conditionSub}>
                  Buka shift sebelum menerima pembayaran.
                </p>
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
            <p className={styles.conditionBody}>
              {lowStock.length
                ? `${lowStock
                    .slice(0, 3)
                    .map((item) => item.name)
                    .join(
                      ', ',
                    )}${lowStock.length > 3 ? `, dan ${lowStock.length - 3} lainnya.` : '.'}`
                : 'Tidak ada peringatan stok.'}
            </p>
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
                {Number(menu.drafts)
                  ? number(menu.drafts)
                  : Number(menu.active) === 0
                    ? '0'
                    : number(menu.ready)}
              </strong>
              <h3>
                {Number(menu.drafts)
                  ? 'menu belum siap'
                  : Number(menu.active) === 0
                    ? 'menu aktif'
                    : 'menu siap dijual'}
              </h3>
            </div>
            <p className={styles.conditionBody}>
              {Number(menu.drafts)
                ? 'Lengkapi resep agar menu dapat dipesan di kasir.'
                : Number(menu.active) === 0
                  ? 'Tambahkan menu dan resep untuk mulai berjualan.'
                  : 'Semua menu aktif sudah memiliki resep.'}
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}
