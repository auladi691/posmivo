-- Kasir boleh void/refund; API tetap mewajibkan alasan dan mencatat audit.
INSERT INTO "role_permissions" ("role_id", "permission_key")
SELECT "id", p."key"
FROM "roles"
CROSS JOIN (VALUES ('sales.void'), ('sales.refund')) AS p("key")
WHERE "roles"."key" = 'cashier' AND "roles"."system"
ON CONFLICT ("role_id", "permission_key") DO NOTHING;
