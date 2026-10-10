# PRD — Coffee Shop Operating System

## Tujuan

Menyatukan transaksi kasir, menu dan resep, stok, pembayaran, operasional outlet, serta laporan dalam satu sistem yang dapat dipakai di tablet Android dan dipantau melalui dashboard web.

## Prinsip produk

- Online-first untuk MVP, offline-ready pada model data dan kontrak API.
- Semua perubahan stok dapat ditelusuri; saldo tidak diedit tanpa ledger.
- Tindakan sensitif mengikuti role, permission, approval, dan audit log.
- Feature flag bekerja end-to-end, bukan hanya menyembunyikan UI.
- Multi-outlet dan multi-device disiapkan sejak schema awal.
- UI padat, tenang, operasional, dan menghindari pola visual generik/berlebihan.

## Pengguna

- Owner: konfigurasi bisnis, seluruh laporan, role, dan audit.
- Manager: operasional outlet, stok, shift, void/refund sesuai izin.
- Cashier: order, pembayaran, receipt, dan shift.
- Barista/Staff: antrean produksi dan aktivitas stok yang diberikan.

## Tahap produk

### Fase 1 — Online-first

POS Android, dashboard web, realtime activity, menu/modifier, resep, inventory ledger, cash dan QRIS, receipt printing, brand settings, role/permission, feature flags, audit, date-range reporting, dan export.

### Fase 1.5 — Critical offline capability

Cache menu/harga/resep/sesi, transaksi cash dan static QRIS, antrean transaksi lokal, idempotent sync, serta local receipt printing.

### Fase 2 — Full offline-first

Background sync, conflict policy lintas perangkat, stock reconciliation, offline shift, refund/void yang aman, dan recovery multi-device.

## Modul inti

1. Identity & access: organisasi, outlet, user, membership, role, permission, session.
2. Catalog: kategori, produk, varian, modifier, harga outlet.
3. Recipe: bahan, unit, recipe version, yield, dan konsumsi bahan.
4. Inventory: movement ledger, receiving, waste, adjustment, stock count, transfer.
5. Sales: cart, order, order line, discount, tax/service, payment, refund/void.
6. Shift: opening cash, cash movement, closing/reconciliation.
7. Platform: feature flags, brand settings, devices, audit log, export jobs.
8. Reporting: sales, payment, product mix, COGS, waste, stock variance, dan shift.

## Ketentuan transaksi dan sinkronisasi

Setiap transaksi memiliki `transaction_id`, `device_id`, `outlet_id`, `created_at`, `server_received_at`, `idempotency_key`, dan `sync_status`. API mutasi menerima idempotency key unik per aksi; pengiriman ulang harus mengembalikan hasil yang sama dan tidak menggandakan transaksi atau pergerakan stok.

## Definition of done foundation

- Monorepo dapat di-install, typecheck, test, dan build.
- PostgreSQL schema mencakup tenant/outlet, identity, akses, flags, audit, catalog, recipe, inventory, dan fondasi transaksi.
- API memiliki health check, login, current-user context, permission guard, feature guard, dan audit service.
- Web dan POS memiliki shell awal serta pembacaan status API.
- Boundary tenant/outlet hadir di schema dan kontrak.
- Keputusan arsitektur dan setup lokal terdokumentasi.
