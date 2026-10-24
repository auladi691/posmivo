INSERT INTO "permissions" ("key", "description")
VALUES ('sales.discount', 'sales.discount')
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "role_permissions" ("role_id", "permission_key")
SELECT "id", 'sales.discount'
FROM "roles"
WHERE "key" IN ('owner', 'manager', 'cashier')
ON CONFLICT ("role_id", "permission_key") DO NOTHING;
