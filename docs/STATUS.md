# Status implementasi

Tanggal pemeriksaan: 6 Oktober 2026 (Asia/Jakarta).

## Selesai dan diverifikasi

| Area                              | Status                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------- |
| Monorepo dan dependency           | Selesai; install/build memakai pnpm workspace + Turbo                         |
| PostgreSQL schema/migration       | Selesai; migration 0000–0002 diterapkan pada database lokal                   |
| Auth, session, RBAC, feature flag | Selesai dan diuji tanpa login ulang setelah flag berubah                      |
| Tenant/outlet isolation           | Selesai dan diuji dengan outlet serta organisasi berbeda                      |
| Catalog, recipe version, modifier | Selesai; recipe lama tetap tersimpan                                          |
| Inventory ledger                  | Selesai; movement immutable, saldo dihitung dari ledger                       |
| Kasir web                         | Selesai untuk cash/static QRIS, modifier, discount berizin, order dan receipt |
| Kasir Android                     | Source flow selesai; export Metro berhasil                                    |
| Shift dan rekonsiliasi kas        | Selesai                                                                       |
| Reports/CSV/XLSX/dashboard        | Selesai dan diuji                                                             |
| Pending payment/idempotency       | Selesai; retry memakai key dan body yang sama                                 |
| Quality gate                      | 13 integration tests lulus, typecheck lulus, build web/API/native lulus       |

## Batas yang sengaja belum diklaim selesai

1. Dynamic QRIS belum dapat dipasang tanpa credential merchant/provider.
2. Printer fisik belum dapat diverifikasi tanpa Android device/printer target; web memakai print dialog/PDF, Android memakai Expo Print/Sharing.
3. Refund lintas shift, partial/split payment, dan offline conflict resolution belum diaktifkan.
4. Full offline-first membutuhkan sync worker, conflict policy, reconciliation UI, dan pengujian multi-device.
5. Production deployment membutuhkan HTTPS, secret manager, backup, observability, rate-limit tuning, dan migrasi CI/CD.

Batas ini bukan placeholder tersembunyi: endpoint menolak operasi yang belum memiliki aturan aman, dan UI menyampaikan alasannya kepada operator.
