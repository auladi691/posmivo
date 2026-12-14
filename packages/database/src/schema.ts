import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
};

export const platformAdmins = pgTable('platform_admins', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  authenticator: text('authenticator').notNull(),
  lastStep: bigint('last_step', { mode: 'number' }).notNull().default(-1),
  backupCodes: text('backup_codes').array().notNull(),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  retryAfter: timestamp('retry_after', { withTimezone: true }),
  disabledAt: timestamp('disabled_at', { withTimezone: true }),
});

export const platformAdminSessions = pgTable('platform_admin_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  adminId: uuid('admin_id').notNull().references(() => platformAdmins.id),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (table) => [index('platform_admin_sessions_admin_idx').on(table.adminId)]);

export const platformAdminEvents = pgTable('platform_admin_events', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  adminId: uuid('admin_id').notNull().references(() => platformAdmins.id),
  action: text('action').notNull(),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const syncStatusEnum = pgEnum('sync_status', [
  'pending',
  'synced',
  'failed',
  'conflict',
]);
export const orderStatusEnum = pgEnum('order_status', [
  'draft',
  'open',
  'paid',
  'voided',
  'refunded',
]);
export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'paid',
  'failed',
  'refunded',
]);
export const inventoryMovementTypeEnum = pgEnum('inventory_movement_type', [
  'receiving',
  'sale',
  'waste',
  'adjustment',
  'count',
  'transfer_in',
  'transfer_out',
]);

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  settings: jsonb('settings')
    .$type<Record<string, unknown>>()
    .default({})
    .notNull(),
  ...timestamps,
});

export const outlets = pgTable(
  'outlets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    name: text('name').notNull(),
    code: text('code').notNull(),
    timezone: text('timezone').default('Asia/Jakarta').notNull(),
    active: boolean('active').default(true).notNull(),
    // Per-outlet copy of every organization setting (printers, receipt, tax, tables, payments, ...).
    settings: jsonb('settings').$type<Record<string, unknown>>().default({}).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('outlets_org_code_unique').on(table.organizationId, table.code),
  ],
);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  passwordHash: text('password_hash').notNull(),
  active: boolean('active').default(true).notNull(),
  ...timestamps,
});

export const ownerInvitations = pgTable('owner_invitations', {
  organizationId: uuid('organization_id').primaryKey().references(() => organizations.id),
  outletId: uuid('outlet_id').notNull().references(() => outlets.id),
  requestId: uuid('request_id').notNull().unique(),
  requestFingerprint: text('request_fingerprint').notNull(),
  email: text('email'),
  generation: uuid('generation').notNull().unique().defaultRandom(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
    .default(sql`clock_timestamp() + interval '24 hours'`),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  freePlan: boolean('free_plan').notNull().default(false),
}).enableRLS();

// Overlapping terms are rejected by the GiST exclusion constraint in migration 0042.
export const subscriptionContractTerms = pgTable('subscription_contract_terms', {
  id: uuid('id').defaultRandom().primaryKey(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id),
  reference: text('reference').notNull(),
  startsOn: date('starts_on').notNull(),
  endsOn: date('ends_on').notNull(),
  billingIntervalMonths: integer('billing_interval_months').notNull(),
  recurringAmount: bigint('recurring_amount', { mode: 'bigint' }).notNull(),
  oneTimeAmount: bigint('one_time_amount', { mode: 'bigint' }).notNull().default(0n),
}, (table) => [
  unique('subscription_contract_terms_organization_id_reference_key').on(table.organizationId, table.reference),
  check('subscription_contract_terms_reference_check', sql`length(trim(${table.reference})) between 1 and 120`),
  check('subscription_contract_terms_check', sql`${table.endsOn} > ${table.startsOn}`),
  check('subscription_contract_terms_billing_interval_months_check', sql`${table.billingIntervalMonths} in (1, 12)`),
  check('subscription_contract_terms_recurring_amount_check', sql`${table.recurringAmount} >= 0`),
  check('subscription_contract_terms_one_time_amount_check', sql`${table.oneTimeAmount} >= 0`),
]).enableRLS();

export const subscriptionPayments = pgTable('subscription_payments', {
  sequence: bigint('sequence', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  organizationId: uuid('organization_id').notNull().references(() => ownerInvitations.organizationId),
  requestId: uuid('request_id').notNull(),
  package: text('package', { enum: ['starter', 'bisnis', 'pro', 'custom'] }).notNull(),
  outletLimit: integer('outlet_limit').notNull(),
  amount: bigint('amount', { mode: 'number' }).notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }).notNull(),
  activeUntil: timestamp('active_until', { withTimezone: true }).notNull(),
}, (table) => [
  unique('subscription_payments_organization_id_request_id_key').on(table.organizationId, table.requestId),
  index('subscription_payments_latest_idx').on(table.organizationId, table.sequence.desc()),
  check('subscription_payments_package_check', sql`${table.package} in ('starter', 'bisnis', 'pro', 'custom')`),
  check('subscription_payments_check', sql`(${table.package} = 'starter' and ${table.outletLimit} = 1) or (${table.package} = 'bisnis' and ${table.outletLimit} > 0) or (${table.package} = 'pro' and ${table.outletLimit} between 1 and 3) or (${table.package} = 'custom' and ${table.outletLimit} > 0)`),
  check('subscription_payments_amount_check', sql`${table.amount} > 0`),
]).enableRLS();

export const roles = pgTable(
  'roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    key: text('key').notNull(),
    name: text('name').notNull(),
    system: boolean('system').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('roles_org_key_unique').on(table.organizationId, table.key),
  ],
);

export const permissions = pgTable('permissions', {
  key: text('key').primaryKey(),
  description: text('description').notNull(),
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionKey: text('permission_key')
      .notNull()
      .references(() => permissions.key, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionKey] })],
);

export const memberships = pgTable(
  'memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id').references(() => outlets.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id),
    active: boolean('active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('memberships_scope_unique').on(
      table.organizationId,
      table.outletId,
      table.userId,
    ),
    index('memberships_user_idx').on(table.userId),
  ],
);

export const devices = pgTable(
  'devices',
  {
    id: uuid('id').primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    name: text('name').notNull(),
    platform: text('platform').notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index('devices_outlet_idx').on(table.outletId)],
);

export const printAgents = pgTable(
  'print_agents',
  {
    deviceId: uuid('device_id')
      .primaryKey()
      .references(() => devices.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    appVersion: text('app_version').default('').notNull(),
    status: text('status').default('offline').notNull(),
    printerSummary: jsonb('printer_summary')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    lastError: text('last_error').default('').notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index('print_agents_outlet_idx').on(table.outletId)],
);

export const printJobs = pgTable(
  'print_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    orderId: uuid('order_id').references(() => orders.id, {
      onDelete: 'cascade',
    }),
    target: text('target').notNull(),
    kind: text('kind').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: text('status').default('queued').notNull(),
    deliveryState: varchar('delivery_state', { length: 16 })
      .default('not_sent')
      .notNull(),
    attempts: integer('attempts').default(0).notNull(),
    maxAttempts: integer('max_attempts').default(5).notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    claimedByDeviceId: uuid('claimed_by_device_id').references(
      () => devices.id,
      { onDelete: 'set null' },
    ),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    availableAt: timestamp('available_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    lastError: text('last_error').default('').notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('print_jobs_idempotency_unique').on(
      table.organizationId,
      table.idempotencyKey,
    ),
    index('print_jobs_claim_idx').on(
      table.outletId,
      table.status,
      table.availableAt,
    ),
    index('print_jobs_order_idx').on(table.orderId),
  ],
);

export const pinCredentials = pgTable(
  'pin_credentials',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pinHash: text('pin_hash').notNull(),
    pinLookup: text('pin_lookup').notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('pin_credentials_org_user_unique').on(
      table.organizationId,
      table.userId,
    ),
    uniqueIndex('pin_credentials_org_lookup_unique').on(
      table.organizationId,
      table.pinLookup,
    ),
  ],
).enableRLS();

export const pinTerminals = pgTable(
  'pin_terminals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    failedAttempts: integer('failed_attempts').default(0).notNull(),
    blockedUntil: timestamp('blocked_until', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true })
      .default(sql`'infinity'::timestamptz`)
      .notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index('pin_terminals_org_idx').on(table.organizationId)],
).enableRLS();

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').references(() => organizations.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id').references(() => devices.id),
    pinTerminalId: uuid('pin_terminal_id').references(() => pinTerminals.id),
    passwordVerifiedAt: timestamp('password_verified_at', {
      withTimezone: true,
    }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('sessions_user_idx').on(table.userId)],
);

export const featureFlags = pgTable(
  'feature_flags',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id').references(() => outlets.id),
    key: text('key').notNull(),
    enabled: boolean('enabled').default(false).notNull(),
    config: jsonb('config')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('feature_flags_scope_key_unique').on(
      table.organizationId,
      table.outletId,
      table.key,
    ),
  ],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id').references(() => outlets.id),
    actorUserId: uuid('actor_user_id').references(() => users.id),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    before: jsonb('before').$type<unknown>(),
    after: jsonb('after').$type<unknown>(),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('audit_logs_org_created_idx').on(
      table.organizationId,
      table.createdAt,
    ),
    index('audit_logs_entity_idx').on(table.entityType, table.entityId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    outletId: uuid('outlet_id').references(() => outlets.id, {
      onDelete: 'cascade',
    }),
    recipientUserId: uuid('recipient_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    message: text('message').default('').notNull(),
    route: text('route').default('').notNull(),
    priority: text('priority').default('normal').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('notifications_recipient_dedupe_unique').on(
      table.recipientUserId,
      table.dedupeKey,
    ),
    index('notifications_recipient_created_idx').on(
      table.recipientUserId,
      table.createdAt,
    ),
    index('notifications_outlet_category_idx').on(
      table.outletId,
      table.category,
    ),
  ],
).enableRLS();

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    name: text('name').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    active: boolean('active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [index('categories_org_idx').on(table.organizationId)],
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    categoryId: uuid('category_id').references(() => categories.id),
    sku: text('sku').notNull(),
    name: text('name').notNull(),
    imageUrl: text('image_url').default('').notNull(),
    price: numeric('price', { precision: 14, scale: 2 }).notNull(),
    temperatureVariants: jsonb('temperature_variants').$type<
      Record<string, unknown>
    >(),
    active: boolean('active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('products_org_sku_unique').on(table.organizationId, table.sku),
    index('products_category_idx').on(table.categoryId),
  ],
);

export const ingredients = pgTable(
  'ingredients',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    sku: text('sku').notNull(),
    name: text('name').notNull(),
    baseUnit: text('base_unit').notNull(),
    unitCost: numeric('unit_cost', { precision: 14, scale: 4 })
      .default('0')
      .notNull(),
    reorderPoint: numeric('reorder_point', { precision: 14, scale: 4 }),
    requiresExpiry: boolean('requires_expiry').default(false).notNull(),
    preparationArea: text('preparation_area').default('unassigned').notNull(),
    active: boolean('active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('ingredients_org_sku_unique').on(
      table.organizationId,
      table.sku,
    ),
  ],
);

export const inventoryBatches = pgTable(
  'inventory_batches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    ingredientId: uuid('ingredient_id')
      .notNull()
      .references(() => ingredients.id),
    lotCode: text('lot_code').default('').notNull(),
    initialQuantity: numeric('initial_quantity', {
      precision: 14,
      scale: 4,
    }).notNull(),
    remainingQuantity: numeric('remaining_quantity', {
      precision: 14,
      scale: 4,
    }).notNull(),
    expiresAt: date('expires_at').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    ...timestamps,
  },
  (table) => [
    index('inventory_batches_fefo_idx').on(
      table.outletId,
      table.ingredientId,
      table.expiresAt,
    ),
  ],
);

export const recipes = pgTable(
  'recipes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    version: integer('version').notNull(),
    yieldQuantity: numeric('yield_quantity', { precision: 14, scale: 4 })
      .default('1')
      .notNull(),
    active: boolean('active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('recipes_product_version_unique').on(
      table.productId,
      table.version,
    ),
  ],
);

export const recipeItems = pgTable(
  'recipe_items',
  {
    recipeId: uuid('recipe_id')
      .notNull()
      .references(() => recipes.id, { onDelete: 'cascade' }),
    ingredientId: uuid('ingredient_id')
      .notNull()
      .references(() => ingredients.id),
    quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
    takeawayOnly: boolean('takeaway_only').default(false).notNull(),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.ingredientId] })],
);

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    ingredientId: uuid('ingredient_id')
      .notNull()
      .references(() => ingredients.id),
    batchId: uuid('batch_id').references(() => inventoryBatches.id),
    type: inventoryMovementTypeEnum('type').notNull(),
    quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
    referenceType: text('reference_type'),
    referenceId: uuid('reference_id'),
    reason: text('reason'),
    actorUserId: uuid('actor_user_id').references(() => users.id),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    receivedOn: date('received_on'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('inventory_ledger_idx').on(
      table.outletId,
      table.ingredientId,
      table.occurredAt,
    ),
  ],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => devices.id),
    cashierUserId: uuid('cashier_user_id')
      .notNull()
      .references(() => users.id),
    orderNumber: text('order_number').notNull(),
    shiftId: uuid('shift_id').references(() => shifts.id),
    serviceTotal: numeric('service_total', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    costTotal: numeric('cost_total', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    orderType: text('order_type').default('takeaway').notNull(),
    tableNumber: text('table_number').default('').notNull(),
    guestCount: integer('guest_count').default(1).notNull(),
    customerName: text('customer_name').default('').notNull(),
    note: text('note').default('').notNull(),
    fulfillment: text('fulfillment').default('queued').notNull(),
    receiptSettings: jsonb('receipt_settings')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    status: orderStatusEnum('status').default('draft').notNull(),
    subtotal: numeric('subtotal', { precision: 14, scale: 2 }).notNull(),
    discountTotal: numeric('discount_total', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    discountLabel: text('discount_label').default('').notNull(),
    discountType: text('discount_type').default('').notNull(),
    discountValue: numeric('discount_value', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    taxTotal: numeric('tax_total', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    grandTotal: numeric('grand_total', { precision: 14, scale: 2 }).notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    syncStatus: syncStatusEnum('sync_status').default('synced').notNull(),
    clientCreatedAt: timestamp('client_created_at', {
      withTimezone: true,
    }).notNull(),
    serverReceivedAt: timestamp('server_received_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('orders_device_idempotency_unique').on(
      table.deviceId,
      table.idempotencyKey,
    ),
    uniqueIndex('orders_outlet_number_unique').on(
      table.outletId,
      table.orderNumber,
    ),
    uniqueIndex('orders_open_table_unique')
      .on(table.outletId, table.tableNumber)
      .where(sql`${table.status} = 'open' AND ${table.orderType} = 'dine_in'`),
    index('orders_outlet_created_idx').on(
      table.outletId,
      table.clientCreatedAt,
    ),
    index('orders_org_outlet_created_idx').on(
      table.organizationId,
      table.outletId,
      table.createdAt,
    ),
  ],
);

export const productStockMovements = pgTable('product_stock_movements', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  outletId: uuid('outlet_id').notNull().references(() => outlets.id),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').references(() => orders.id),
  quantity: bigint('quantity', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('product_stock_movements_balance_idx').on(table.outletId, table.productId),
  index('product_stock_movements_order_idx').on(table.orderId).where(sql`${table.orderId} is not null`),
]).enableRLS();

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    recipeId: uuid('recipe_id').references(() => recipes.id),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    note: text('note').default('').notNull(),
    quantity: numeric('quantity', { precision: 12, scale: 3 }).notNull(),
    paidQuantity: numeric('paid_quantity', { precision: 12, scale: 3 })
      .default('0')
      .notNull(),
    unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull(),
    lineTotal: numeric('line_total', { precision: 14, scale: 2 }).notNull(),
    modifiers: jsonb('modifiers').$type<unknown[]>().default([]).notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id),
    method: text('method').notNull(),
    status: paymentStatusEnum('status').default('pending').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    tendered: numeric('tendered', { precision: 14, scale: 2 })
      .default('0')
      .notNull(),
    externalReference: text('external_reference'),
    providerName: text('provider_name').default('').notNull(),
    splitMode: text('split_mode').default('full').notNull(),
    splitNote: text('split_note').default('').notNull(),
    splitItems: jsonb('split_items').$type<unknown[]>().default([]).notNull(),
    receiptSnapshot: jsonb('receipt_snapshot').default({}).notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('payments_order_idempotency_unique').on(
      table.orderId,
      table.idempotencyKey,
    ),
    index('payments_order_idx').on(table.orderId),
  ],
);

export const shifts = pgTable('shifts', {
  id: uuid('id').defaultRandom().primaryKey(),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => organizations.id),
  outletId: uuid('outlet_id')
    .notNull()
    .references(() => outlets.id),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  openingCash: numeric('opening_cash', { precision: 14, scale: 2 }).notNull(),
  expectedCash: numeric('expected_cash', { precision: 14, scale: 2 }),
  closingCash: numeric('closing_cash', { precision: 14, scale: 2 }),
  openedAt: timestamp('opened_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  note: text('note').default('').notNull(),
});

export const cashMovements = pgTable('cash_movements', {
  id: uuid('id').defaultRandom().primaryKey(),
  shiftId: uuid('shift_id')
    .notNull()
    .references(() => shifts.id),
  actorUserId: uuid('actor_user_id')
    .notNull()
    .references(() => users.id),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const productOptions = pgTable('product_options', {
  id: uuid('id').defaultRandom().primaryKey(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id),
  name: text('name').notNull(),
  price: numeric('price', { precision: 14, scale: 2 }).notNull(),
  ingredientId: uuid('ingredient_id').references(() => ingredients.id),
  quantity: numeric('quantity', { precision: 14, scale: 4 })
    .default('0')
    .notNull(),
  active: boolean('active').default(true).notNull(),
});

export const reversals = pgTable('reversals', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .unique()
    .references(() => orders.id),
  actorUserId: uuid('actor_user_id')
    .notNull()
    .references(() => users.id),
  type: text('type').notNull(),
  reason: text('reason').notNull(),
  restock: boolean('restock').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const idempotencyRecords = pgTable(
  'idempotency_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    key: text('key').notNull(),
    requestHash: text('request_hash').notNull(),
    statusCode: integer('status_code'),
    response: jsonb('response').$type<unknown>(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('idempotency_org_key_unique').on(
      table.organizationId,
      table.key,
    ),
  ],
);

// Immutable catalog snapshots plus the server-replayed state of one tablet.
// Candidate snapshots do not revoke their parent until their first mutation.
export const offlineWorkspaces = pgTable(
  'offline_workspaces',
  {
    id: uuid('id').primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id),
    outletId: uuid('outlet_id')
      .notNull()
      .references(() => outlets.id),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => devices.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    state: jsonb('state').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('offline_terminal_user_unique')
      .on(table.outletId, table.userId)
      .where(
        sql`${table.revokedAt} IS NULL AND ${table.activatedAt} IS NOT NULL`,
      ),
  ],
);
