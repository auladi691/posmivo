# Arsitektur awal

## Boundary

`organization_id` adalah batas tenant. Data operasional selalu memiliki `outlet_id` bila konteksnya outlet. Akses user ke organisasi/outlet diberikan lewat membership; role tidak ditanam langsung pada user.

## Aliran request

Client mengirim bearer token dan, untuk mutasi yang bisa diulang, `Idempotency-Key`. API memvalidasi sesi, membership, permission, dan feature flag. Service menulis perubahan domain dan audit event dalam transaksi database yang sama.

## Inventory

Sumber kebenaran adalah movement ledger immutable. Saldo dihitung dari movement atau materialized balance yang dapat direkonsiliasi dari ledger. Penjualan menghasilkan consumption movement berdasarkan recipe version yang tersimpan pada order.

## Offline readiness

ID dibuat di client menggunakan UUID. Waktu client dan waktu server disimpan terpisah. Status sync eksplisit (`pending`, `synced`, `failed`, `conflict`). Idempotency key mencegah duplikasi ketika antrean lokal mencoba ulang.

## Realtime

Fase awal menggunakan event setelah commit yang dapat dikirim melalui WebSocket/SSE. Untuk reliabilitas lanjutan, event domain dipersistenkan melalui outbox sebelum dipublikasikan.

## Security

Password di-hash dengan Argon2id. Token akses berumur pendek. Refresh/session token disimpan dalam bentuk hash dan dapat dicabut per device. Secrets tidak masuk repository. Semua aksi sensitif dicatat dengan actor, outlet, target, metadata, IP, dan user agent.
