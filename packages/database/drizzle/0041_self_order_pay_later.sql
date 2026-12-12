-- Bayar nanti: beberapa pesanan mandiri dari meja yang sama masuk ke satu tagihan meja aktif.
ALTER TABLE "self_orders" DROP CONSTRAINT IF EXISTS "self_orders_confirmed_order_id_key";
CREATE INDEX IF NOT EXISTS "self_orders_confirmed_order_id_idx" ON "self_orders" ("confirmed_order_id");
