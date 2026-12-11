import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
  availablePrintTargets,
  type FulfillmentStatus,
  orderTypeSchema,
  isDeliveryOrder,
  hasBasicSales,
} from '@pos/contracts';
import { z } from 'zod';
import {
  ensureSplitBillColumns,
  paymentFields,
  preparePayments,
  savePayments,
} from '../payment.js';
import { enqueueAutomaticPrintJobs } from './printing.js';
import { ensureTakeawayOnlyColumn } from './catalog.js';
import { scopePaymentReceipt } from '../payment-receipt.js';
import { consumeProductStock } from '../product-stock.js';
import {
  outletSettingsRow,
  audit,
  evaluateDiscountPreset,
  fail,
  feature,
  id,
  money,
  mutate,
  permission,
  permissionAny,
  requireNewSales,
  routeId,
  selectAutomaticDiscountPreset,
  settingsSchema,
} from '../core.js';

const cartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: id,
        quantity: z.number().int().min(1).max(999),
        optionIds: z.array(id).max(20).default([]),
        temperature: z.enum(['hot', 'ice']).optional(),
        note: z.string().trim().max(300).default(''),
      }),
    )
    .min(1)
    .max(100),
  discount: money.default(0),
  discountPresetId: id.optional(),
  autoDiscount: z.boolean().optional(),
  discountLabel: z.string().trim().max(80).default(''),
  discountType: z.enum(['', 'fixed', 'percent']).default(''),
  discountValue: z.number().min(0).max(100_000_000).default(0),
  orderType: orderTypeSchema.default('takeaway'),
  tableNumber: z.string().trim().max(24).default(''),
  customerName: z.string().trim().max(120).default(''),
  note: z.string().max(500).default(''),
});
const checkoutSchema = cartSchema.extend({
  transactionId: id,
  deviceId: id,
  createdAt: z.string().datetime(),
  ...paymentFields,
  expectedTotal: money,
  offlineShiftId: id.nullable().optional(),
});
const tableOrderSchema = cartSchema.extend({
  deviceId: id,
  // Adds to this open bill (used for takeaway, which has no table to match on).
  orderId: id.optional(),
  tableNumber: z.string().trim().max(24).default(''),
  guestCount: z.coerce.number().int().min(1).max(99).default(1),
});
const splitItemInput = z.object({
  orderItemId: id,
  quantity: z.number().int().min(1).max(999),
});
const tablePaymentSchema = z.object({
  deviceId: id,
  ...paymentFields,
  expectedTotal: money,
  splitMode: z.enum(['full', 'item', 'equal', 'amount']).default('full'),
  splitAmount: money.optional(),
  splitCount: z.number().int().min(2).max(50).optional(),
  splitNote: z.string().trim().max(160).default(''),
  splitItems: z.array(splitItemInput).max(100).optional(),
});

async function quote(
  sql: Sql,
  req: FastifyRequest,
  data: z.infer<typeof cartSchema>,
) {
  permissionAny(req, ['sales.create', 'orders.create']);
  feature(req, 'catalog');
  const starter = hasBasicSales(req.user.subscription?.package);
  if (starter && (isDeliveryOrder(data.orderType) || data.tableNumber))
    fail(403, 'Nomor meja dan pesanan mitra tidak termasuk paket saat ini.');
  const org =
    await outletSettingsRow(sql, req.user.organizationId, req.user.outletId);
  const settings = settingsSchema.parse({ name: org!.name, ...org!.settings });
  if (!starter && data.orderType === 'dine_in' && !data.tableNumber)
    fail(400, 'Isi nomor meja untuk pesanan makan di sini.');
  const lines = [];
  const usage = new Map<
    string,
    { quantity: number; cost: number; name: string }
  >();
  let subtotal = 0;
  const consume = (
    ingredientId: string,
    quantity: number,
    cost: number,
    name: string,
  ) => {
    const old = usage.get(ingredientId);
    usage.set(ingredientId, {
      quantity: (old?.quantity ?? 0) + quantity,
      cost,
      name,
    });
  };
  for (const item of data.items) {
    const [product] =
      await sql`select p.*,r.id as recipe_id,r.yield_quantity from products p left join recipes r on r.product_id=p.id and r.active where p.id=${item.productId} and p.organization_id=${req.user.organizationId} and p.active`;
    if (!product)
      fail(409, 'Salah satu produk tidak tersedia. Muat ulang katalog.');
    if (starter) {
      product.recipe_id = null;
    } else if (product.temperature_variants) {
      if (!item.temperature)
        fail(400, `Pilih Hot atau Ice untuk ${product.name}.`);
      const variant = product.temperature_variants[item.temperature];
      const [recipe] = variant?.recipeId
        ? await sql`select id,yield_quantity from recipes where id=${variant.recipeId} and product_id=${product.id}`
        : [];
      if (!recipe)
        fail(409, `Resep ${product.name} belum siap. Muat ulang katalog.`);
      product.recipe_id = recipe.id;
      product.yield_quantity = recipe.yield_quantity;
      product.price = variant.price;
      product.name = `${product.name} · ${item.temperature === 'hot' ? 'Hot' : 'Ice'}`;
    } else if (item.temperature) {
      fail(
        409,
        `Pilihan Hot / Ice untuk ${product.name} sudah berubah. Pilih ulang menu.`,
      );
    }
    const finishedGoods = !product.recipe_id && (req.user.subscription?.activeUntil || req.user.subscription?.package === 'free') &&
      (await sql`select 1 from product_stock_movements where outlet_id=${req.user.outletId} and product_id=${product.id} limit 1`).length > 0;
    const usesRecipe = !starter && !finishedGoods;
    if (usesRecipe && !product.recipe_id)
      fail(409, `Menu ${product.name} belum memiliki resep aktif.`);
    if (usesRecipe && Number(product.yield_quantity) <= 0)
      fail(409, `Resep ${product.name} tidak memiliki hasil yang valid.`);
    if (new Set(item.optionIds).size !== item.optionIds.length)
      fail(400, 'Modifier tidak boleh berulang.');
    const options = [];
    let price = Number(product.price);
    for (const optionId of item.optionIds) {
      const [option] =
        await sql`select po.*,i.unit_cost,i.active as ingredient_active from product_options po left join ingredients i on i.id=po.ingredient_id where po.id=${optionId} and po.product_id=${product.id} and po.active`;
      if (!option) fail(409, 'Modifier tidak tersedia.');
      price += Number(option.price);
      options.push({
        id: option.id,
        name: option.name,
        price: Number(option.price),
        ...(option.ingredient_id
          ? {
              ingredientId: option.ingredient_id,
              ingredientQuantity: Number(option.quantity),
            }
          : {}),
      });
      if (option.ingredient_id) {
        feature(req, 'inventory');
        if (!option.ingredient_active) fail(409, 'Bahan modifier tidak aktif.');
        consume(
          option.ingredient_id,
          Number(option.quantity) * item.quantity,
          Number(option.unit_cost),
          option.name,
        );
      }
    }
    if (usesRecipe) {
      feature(req, 'recipes');
      await ensureTakeawayOnlyColumn(sql);
    }
    const isTakeaway = data.orderType !== 'dine_in';
    const ingredients = !usesRecipe ? [] :
      await sql`select ri.*,i.name,i.unit_cost,i.active from recipe_items ri join ingredients i on i.id=ri.ingredient_id where ri.recipe_id=${product.recipe_id}`;
    if (usesRecipe && !ingredients.length)
      fail(409, `Resep ${product.name} belum memiliki bahan.`);
    for (const ingredient of ingredients) {
      if (!ingredient.active)
        fail(409, `Bahan ${ingredient.name} tidak aktif.`);
      if (ingredient.takeaway_only && !isTakeaway) continue;
      consume(
        ingredient.ingredient_id,
        (Number(ingredient.quantity) / Number(product.yield_quantity)) *
          item.quantity,
        Number(ingredient.unit_cost),
        ingredient.name,
      );
    }
    const lineTotal = price * item.quantity;
    subtotal += lineTotal;
    lines.push({
      productId: product.id,
      categoryId: (product.category_id as string | null) ?? null,
      recipeId: product.recipe_id ?? null,
      name: product.name,
      quantity: item.quantity,
      note: item.note,
      unitPrice: price,
      lineTotal,
      options,
    });
  }
  const [outletClock] = await sql`
    select to_char(
      (now() at time zone coalesce(
        (select timezone from outlets where id=${req.user.outletId}),
        'Asia/Jakarta'
      ))::date,
      'YYYY-MM-DD'
    ) as today
  `;
  const today = String(
    outletClock?.today ?? new Date().toISOString().slice(0, 10),
  );
  let discountTotal = data.discount;
  let discountLabel = data.discountLabel;
  let discountType = data.discountType;
  let discountValue = data.discountValue;
  let discountPresetId: string | null = null;
  let eligibleDiscountSubtotal = subtotal;

  if (data.discountPresetId) {
    const preset = settings.discountPresets.find(
      (item) => item.id === data.discountPresetId,
    );
    if (!preset)
      fail(
        409,
        'Preset diskon tidak ditemukan atau sudah diubah. Muat ulang kasir.',
      );
    const evaluated = evaluateDiscountPreset(preset, lines, today);
    if (!evaluated.applicable)
      fail(
        409,
        'Preset diskon tidak berlaku untuk kategori menu di keranjang saat ini.',
      );
    discountTotal = evaluated.discountTotal;
    discountLabel = preset.label;
    discountType = preset.type;
    discountValue = preset.value;
    discountPresetId = preset.id;
    eligibleDiscountSubtotal = evaluated.eligibleSubtotal;
  } else if (data.autoDiscount) {
    const auto = selectAutomaticDiscountPreset(
      settings.discountPresets,
      lines,
      today,
    );
    if (auto) {
      discountTotal = auto.discountTotal;
      discountLabel = auto.preset.label;
      discountType = auto.preset.type;
      discountValue = auto.preset.value;
      discountPresetId = auto.preset.id;
      eligibleDiscountSubtotal = auto.eligibleSubtotal;
    } else {
      discountTotal = 0;
      discountLabel = '';
      discountType = '';
      discountValue = 0;
    }
  }

  if (discountTotal > subtotal) fail(400, 'Diskon melebihi subtotal.');
  if (discountTotal > 0) permission(req, 'sales.discount');
  const net = subtotal - discountTotal,
    serviceTotal = Math.round((net * settings.servicePercent) / 100),
    taxTotal = Math.round(((net + serviceTotal) * settings.taxPercent) / 100);
  const grandTotal = net + serviceTotal + taxTotal;
  if (grandTotal > 100_000_000) fail(400, 'Total pesanan melebihi batas.');
  const costTotal = Math.round(
    [...usage.values()].reduce((sum, u) => sum + u.quantity * u.cost, 0),
  );
  return {
    lines,
    subtotal,
    eligibleDiscountSubtotal,
    discountTotal,
    discountLabel,
    discountType,
    discountValue,
    discountPresetId,
    serviceTotal,
    taxTotal,
    grandTotal,
    costTotal,
    settings,
    usage,
  };
}

async function orderItemPaidQuantityAvailable(sql: Sql) {
  const [column] = await sql`
    select exists (
      select 1
      from information_schema.columns
      where table_schema = current_schema()
        and table_name = 'order_items'
        and column_name = 'paid_quantity'
    ) as available
  `;
  return Boolean(column?.available);
}

async function orderItemNotesAvailable(sql: Sql) {
  const [column] = await sql`
    select exists (
      select 1
      from information_schema.columns
      where table_schema = current_schema()
        and table_name = 'order_items'
        and column_name = 'note'
    ) as available
  `;
  return Boolean(column?.available);
}

async function insertOrderItems(
  sql: Sql,
  orderId: string,
  lines: Awaited<ReturnType<typeof quote>>['lines'],
) {
  const includeNote = await orderItemNotesAvailable(sql);
  const itemIds: string[] = [];
  for (const line of lines) {
    const itemId = randomUUID();
    itemIds.push(itemId);
    if (includeNote) {
      await sql`insert into order_items (id,order_id,product_id,recipe_id,product_name_snapshot,quantity,unit_price,line_total,modifiers,note) values (${itemId},${orderId},${line.productId},${line.recipeId},${line.name},${line.quantity},${line.unitPrice},${line.lineTotal},${sql.json(line.options)},${line.note})`;
    } else {
      await sql`insert into order_items (id,order_id,product_id,recipe_id,product_name_snapshot,quantity,unit_price,line_total,modifiers) values (${itemId},${orderId},${line.productId},${line.recipeId},${line.name},${line.quantity},${line.unitPrice},${line.lineTotal},${sql.json(line.options)})`;
    }
  }
  return itemIds;
}

async function usageForOpenTable(sql: Sql, orderId: string, allowFinishedGoods: boolean) {
  await ensureTakeawayOnlyColumn(sql);
  const [orderRow] =
    await sql`select order_type from orders where id=${orderId}`;
  const isTakeaway = orderRow?.order_type !== 'dine_in';
  const lines =
    await sql`select recipe_id,quantity,modifiers from order_items where order_id=${orderId}`;
  const usage = new Map<
    string,
    { quantity: number; cost: number; name: string }
  >();
  const consume = (
    ingredientId: string,
    quantity: number,
    cost: number,
    name: string,
  ) => {
    const old = usage.get(ingredientId);
    usage.set(ingredientId, {
      quantity: (old?.quantity ?? 0) + quantity,
      cost,
      name,
    });
  };
  for (const line of lines) {
    if (!line.recipe_id && !allowFinishedGoods)
      fail(409, 'Salah satu item meja tidak memiliki resep.');
    if (line.recipe_id) {
      const [recipe] =
        await sql`select yield_quantity from recipes where id=${line.recipe_id}`;
      if (!recipe || Number(recipe.yield_quantity) <= 0)
        fail(409, 'Resep salah satu item meja tidak lagi valid.');
      const ingredients =
        await sql`select ri.*,i.name,i.unit_cost,i.active from recipe_items ri join ingredients i on i.id=ri.ingredient_id where ri.recipe_id=${line.recipe_id}`;
      if (!ingredients.length) fail(409, 'Resep salah satu item meja kosong.');
      for (const ingredient of ingredients) {
        if (!ingredient.active) fail(409, `Bahan ${ingredient.name} tidak aktif.`);
        if (ingredient.takeaway_only && !isTakeaway) continue;
        consume(
          ingredient.ingredient_id,
          (Number(ingredient.quantity) / Number(recipe.yield_quantity)) * Number(line.quantity),
          Number(ingredient.unit_cost),
          ingredient.name,
        );
      }
    }
    const modifiers = Array.isArray(line.modifiers)
      ? line.modifiers
      : JSON.parse(String(line.modifiers ?? '[]'));
    for (const modifier of modifiers) {
      const [option] =
        await sql`select po.*,i.unit_cost,i.active as ingredient_active from product_options po left join ingredients i on i.id=po.ingredient_id where po.id=${modifier.id}`;
      if (!option?.ingredient_id) continue;
      if (!option.ingredient_active)
        fail(409, `Bahan modifier ${option.name} tidak aktif.`);
      consume(
        option.ingredient_id,
        Number(option.quantity) * Number(line.quantity),
        Number(option.unit_cost),
        option.name,
      );
    }
  }
  return {
    usage,
    costTotal: Math.round(
      [...usage.values()].reduce((sum, u) => sum + u.quantity * u.cost, 0),
    ),
  };
}

async function plannedMaterials(sql: Sql, orderId: string) {
  await ensureTakeawayOnlyColumn(sql);
  return sql`select ingredient_id,name,base_unit,sum(quantity) as quantity from (
    select i.id as ingredient_id,i.name,i.base_unit,(ri.quantity / r.yield_quantity * oi.quantity) as quantity
      from order_items oi
      join orders o on o.id=oi.order_id
      join recipes r on r.id=oi.recipe_id
      join recipe_items ri on ri.recipe_id=r.id
      join ingredients i on i.id=ri.ingredient_id
      where oi.order_id=${orderId} and r.yield_quantity>0 and (not ri.takeaway_only or o.order_type <> 'dine_in')
    union all
    select i.id as ingredient_id,i.name,i.base_unit,(po.quantity * oi.quantity) as quantity
      from order_items oi
      cross join lateral jsonb_array_elements(oi.modifiers) as modifier
      join product_options po on po.id=(modifier->>'id')::uuid
      join ingredients i on i.id=po.ingredient_id
      where oi.order_id=${orderId} and po.ingredient_id is not null
  ) materials group by ingredient_id,name,base_unit order by name`;
}

async function consumeStock(
  tx: Sql,
  req: FastifyRequest,
  usage: Map<string, { quantity: number; cost: number; name: string }>,
  allowNegativeStock: boolean,
  orderId: string,
) {
  for (const [ingredientId, item] of usage) {
    const [ingredient] =
      await tx`select requires_expiry from ingredients where id=${ingredientId}`;
    if (ingredient?.requires_expiry) {
      const batches =
        await tx`select * from inventory_batches where outlet_id=${req.user.outletId} and ingredient_id=${ingredientId} and remaining_quantity>0 and expires_at>=current_date order by expires_at,id for update`;
      const usable = batches.reduce(
        (total, batch) => total + Number(batch.remaining_quantity),
        0,
      );
      if (!allowNegativeStock && usable + 0.00001 < item.quantity)
        fail(
          409,
          `Stok layak pakai ${item.name} tidak mencukupi. Periksa batch yang kedaluwarsa atau terima batch baru.`,
        );
      let remaining = item.quantity;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const taken = Math.min(remaining, Number(batch.remaining_quantity));
        if (!taken) continue;
        await tx`update inventory_batches set remaining_quantity=remaining_quantity-${taken},updated_at=now() where id=${batch.id}`;
        await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${ingredientId},${batch.id},'sale',${-taken},'order',${orderId},${req.user.sub},now())`;
        remaining -= taken;
      }
      // Shortage beyond usable batches stays on the ledger as negative stock.
      if (remaining > 0.00001)
        await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${ingredientId},'sale',${-remaining},'order',${orderId},${req.user.sub},now())`;
      continue;
    }
    const [balance] =
      await tx`select coalesce(sum(quantity),0) as quantity from inventory_movements where outlet_id=${req.user.outletId} and ingredient_id=${ingredientId}`;
    if (
      !allowNegativeStock &&
      Number(balance!.quantity) + 0.00001 < item.quantity
    )
      fail(409, `Stok ${item.name} tidak mencukupi.`);
    await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reference_type,reference_id,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${ingredientId},'sale',${-item.quantity},'order',${orderId},${req.user.sub},now())`;
  }
}

async function settleOpenBill(
  tx: Sql,
  req: FastifyRequest,
  orderId: string,
  allowNegativeStock: boolean,
  shiftId?: string,
) {
  if (await orderItemPaidQuantityAvailable(tx))
    await tx`update order_items set paid_quantity=quantity where order_id=${orderId}`;
  const { usage, costTotal } = await usageForOpenTable(tx, orderId, Boolean(req.user.subscription?.activeUntil));
  await tx`update orders set status='paid',cost_total=${costTotal},shift_id=coalesce(shift_id,${shiftId ?? null}),cashier_user_id=${req.user.sub},updated_at=now() where id=${orderId}`;
  await consumeStock(tx, req, usage, allowNegativeStock, orderId);
  if (req.user.subscription?.activeUntil) {
    const items = await tx<{ productId: string; quantity: number; name: string }[]>`select product_id as "productId", quantity, product_name_snapshot as name from order_items where order_id=${orderId}`;
    await consumeProductStock(tx, req.user.outletId, orderId, items, allowNegativeStock);
  }
}

export const salesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  app.addHook('preHandler', async (req) => {
    if (hasBasicSales(req.user.subscription?.package) &&
      (req.routeOptions.url?.startsWith('/v1/table-orders') || req.routeOptions.url === '/v1/shifts/:id/cash'))
      fail(403, 'Fitur ini tidak termasuk paket saat ini.');
  });
  app.post('/devices', async (req) => {
    permissionAny(req, ['sales.create', 'orders.create']);
    const d = z
      .object({
        id,
        name: z.string().trim().min(1).max(100),
        platform: z.enum(['web', 'android']),
        register: z.boolean().optional(),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [old] = await tx`select * from devices where id=${d.id}`;
      if (
        old &&
        (old.organization_id !== req.user.organizationId ||
          old.outlet_id !== req.user.outletId ||
          old.revoked_at)
      )
        fail(409, 'Perangkat terdaftar pada outlet lain atau dinonaktifkan.');
      if (!old && req.user.subscription?.package === 'free') {
        const [registered] = await tx`select 1 from devices where organization_id=${req.user.organizationId} and revoked_at is null limit 1`;
        if (registered) fail(409, 'Paket Free mendukung satu perangkat kasir.');
      }
      // Browsers cannot prove they are the same hardware, so a web ID is only
      // created on purpose; Android derives a stable ID from the tablet itself.
      if (!old && d.platform === 'web') {
        if (!d.register)
          fail(404, 'Perangkat ini belum terhubung. Hubungkan perangkat dulu.');
        permission(req, 'settings.manage');
        const [taken] =
          await tx`select id from devices where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null and lower(name)=lower(${d.name})`;
        if (taken)
          fail(409, 'Nama perangkat sudah dipakai. Pilih perangkat itu atau gunakan nama lain.');
      }
      const [device] =
        await tx`insert into devices (id,organization_id,outlet_id,name,platform,last_seen_at) values (${d.id},${req.user.organizationId},${req.user.outletId},${d.name},${d.platform},now()) on conflict(id) do update set last_seen_at=now() returning *`;
      return device;
    });
  });
  app.get('/devices/web', async (req) => {
    permissionAny(req, ['sales.create', 'orders.create']);
    return {
      devices:
        await app.sql`select id,name,last_seen_at from devices where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and platform='web' and revoked_at is null order by name`,
    };
  });
  app.get('/table-orders', async (req) => {
    permissionAny(req, ['sales.create', 'orders.create']);
    await ensureSplitBillColumns(app.sql);
    const routing =
      await outletSettingsRow(app.sql, req.user.organizationId, req.user.outletId);
    const rows = await app.sql`
      select o.id,o.order_number,o.status,o.fulfillment,o.created_at,
        o.order_type,o.table_number,o.guest_count,o.customer_name,o.note,
        o.subtotal,o.discount_total,o.discount_label,o.discount_type,o.discount_value,
        o.tax_total,o.service_total,o.grand_total,
        count(oi.id)::int as item_lines,
        coalesce(sum(oi.quantity),0) as item_count,
        coalesce((select sum(p.amount) from payments p where p.order_id=o.id and p.status='paid'),0) as paid_total,
        (select count(*)::int from payments p where p.order_id=o.id and p.status='paid') as payment_count,
        coalesce(
          (
            select json_agg(
              jsonb_build_object('note', '', 'paid_quantity', 0) || to_jsonb(oi) || jsonb_build_object('category_id',p.category_id)
              order by oi.id
            )
            from order_items oi
            join products p on p.id=oi.product_id
            where oi.order_id=o.id
          ),
          '[]'::json
        ) as items,
        coalesce(
          (
            select json_agg(to_jsonb(p)-'receipt_snapshot' order by p.paid_at, p.id)
            from payments p
            where p.order_id=o.id and p.status='paid'
          ),
          '[]'::json
        ) as payments
      from orders o
      left join order_items oi on oi.order_id=o.id
      where o.organization_id=${req.user.organizationId}
        and o.outlet_id=${req.user.outletId}
        and o.status='open'
        and not exists (
          select 1 from payments p where p.order_id=o.id and p.status='paid'
          group by p.order_id having sum(p.amount) >= o.grand_total
        )
      group by o.id
      order by o.created_at
    `;
    return {
      orders: rows.map((row) => ({
        ...row,
        printTargets: availablePrintTargets(
          (row.items as { category_id: string | null }[]).map(
            (item) => item.category_id,
          ),
          routing?.settings ?? {},
        ),
        remaining_total: Math.max(
          0,
          Number(row.grand_total) - Number(row.paid_total ?? 0),
        ),
      })),
    };
  });
  app.post('/table-orders', async (req) => {
    const rawBody =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    if (isDeliveryOrder(rawBody.orderType))
      fail(
        400,
        'Pesanan GrabFood/GoFood dicatat langsung melalui pembayaran mitra di kasir.',
      );
    const d = tableOrderSchema.parse({
      ...rawBody,
      orderType: rawBody.orderType === 'takeaway' ? 'takeaway' : 'dine_in',
    });
    await ensureSplitBillColumns(app.sql);
    return mutate(app.sql, req, async (tx) => {
      permissionAny(req, ['sales.create', 'orders.create']);
      await requireNewSales(tx, req);
      const [device] =
        await tx`select id from devices where id=${d.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      if (!device) fail(403, 'Daftarkan perangkat pada outlet ini.');
      const [shift] =
        await tx`select id from shifts where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and closed_at is null order by opened_at limit 1`;
      if (req.user.features.includes('shifts') && !shift)
        fail(409, 'Buka shift sebelum membuat tagihan meja.');
      const q = await quote(tx, req, d);
      const [existing] = d.orderId
        ? await tx`select * from orders where id=${d.orderId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and order_type=${d.orderType} and status='open' for update`
        : d.orderType === 'dine_in'
          ? await tx`select * from orders where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and order_type='dine_in' and table_number=${d.tableNumber} and status='open'`
          : [undefined];
      if (d.orderId && !existing)
        fail(409, 'Tagihan ini sudah dibayar atau dibatalkan. Muat ulang tagihan aktif.');
      const orderId = existing?.id ?? randomUUID();
      const prefix = d.orderType === 'dine_in' ? 'M' : 'S';
      const orderNumber =
        existing?.order_number ??
        `${prefix}-${orderId.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
      if (existing) {
        const discountLabel = [existing.discount_label, q.discountLabel]
          .filter(Boolean)
          .join(', ');
        const discountType = !q.discountType
          ? existing.discount_type
          : !existing.discount_type || existing.discount_type === q.discountType
            ? q.discountType
            : 'mixed';
        const discountValue = Number(existing.discount_value) + q.discountValue;
        await tx`update orders set subtotal=subtotal+${q.subtotal},discount_total=discount_total+${q.discountTotal},discount_label=${discountLabel},discount_type=${discountType},discount_value=${discountValue},tax_total=tax_total+${q.taxTotal},service_total=service_total+${q.serviceTotal},grand_total=grand_total+${q.grandTotal},cost_total=cost_total+${q.costTotal},guest_count=${d.guestCount},customer_name=${d.customerName || existing.customer_name},note=${d.note || existing.note},fulfillment='queued',updated_at=now() where id=${orderId}`;
      } else
        await tx`insert into orders (id,organization_id,outlet_id,device_id,cashier_user_id,order_number,status,subtotal,discount_total,discount_label,discount_type,discount_value,tax_total,service_total,grand_total,cost_total,idempotency_key,client_created_at,order_type,table_number,guest_count,customer_name,note,receipt_settings) values (${orderId},${req.user.organizationId},${req.user.outletId},${d.deviceId},${req.user.sub},${orderNumber},'open',${q.subtotal},${q.discountTotal},${q.discountLabel},${q.discountType},${q.discountValue},${q.taxTotal},${q.serviceTotal},${q.grandTotal},${q.costTotal},${String(req.headers['idempotency-key'])},${new Date().toISOString()},${d.orderType},${d.orderType === 'dine_in' ? d.tableNumber : ''},${d.guestCount},${d.customerName},${d.note},${tx.json(q.settings)})`;
      const ticketItemIds = await insertOrderItems(tx, orderId, q.lines);
      const [order] = await tx`select * from orders where id=${orderId}`;
      await enqueueAutomaticPrintJobs(tx, req, {
        orderId,
        orderNumber,
        settings: q.settings,
        staffItemIds: ticketItemIds,
      });
      await audit(
        tx,
        req,
        existing ? 'table_order.items_added' : 'table_order.opened',
        'order',
        orderId,
        {
          tableNumber: d.tableNumber,
          orderType: d.orderType,
          guestCount: d.guestCount,
          customerName: d.customerName,
          discountLabel: q.discountLabel,
        },
      );
      return { ...order, ticketItemIds };
    });
  });
  app.post('/table-orders/:id/pay', async (req) => {
    const d = tablePaymentSchema.parse(req.body);
    await ensureSplitBillColumns(app.sql);
    return mutate(app.sql, req, async (tx) => {
      permission(req, 'sales.create');
      const [device] =
        await tx`select id from devices where id=${d.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      if (!device) fail(403, 'Daftarkan perangkat pada outlet ini.');
      const [shift] =
        await tx`select id from shifts where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and closed_at is null order by opened_at limit 1`;
      if (req.user.features.includes('shifts') && !shift)
        fail(409, 'Buka shift sebelum menerima pembayaran.');
      const [order] =
        await tx`select * from orders where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='open' for update`;
      if (!order) fail(404, 'Tagihan meja aktif tidak ditemukan.');
      if (Number(order.grand_total) !== d.expectedTotal)
        fail(409, 'Total tagihan meja berubah. Muat ulang pesanan.');
      const [paidSummary] = await tx`
        select coalesce(sum(amount), 0) as paid_total,count(*)::int as payment_count
        from payments
        where order_id = ${order.id} and status = 'paid'
      `;
      const alreadyPaid = Number(paidSummary?.paid_total ?? 0);
      const remainingBefore = Number(order.grand_total) - alreadyPaid;
      if (remainingBefore < 0 || (remainingBefore === 0 && paidSummary?.payment_count))
        fail(409, 'Tagihan ini sudah lunas.');

      const hasPaidQty = await orderItemPaidQuantityAvailable(tx);
      const orderItems = hasPaidQty
        ? await tx`select id, product_id, product_name_snapshot, quantity, coalesce(paid_quantity, 0) as paid_quantity, unit_price, line_total from order_items where order_id=${order.id} order by id for update`
        : await tx`select id, product_id, product_name_snapshot, quantity, 0::numeric as paid_quantity, unit_price, line_total from order_items where order_id=${order.id} order by id for update`;

      let amountToPay = remainingBefore;
      let splitNote = d.splitNote;
      const resolvedSplitItems: Array<{
        orderItemId: string;
        name: string;
        quantity: number;
        amount: number;
      }> = [];

      if (d.splitMode === 'full') {
        if (d.splitAmount !== undefined && d.splitAmount !== remainingBefore)
          fail(400, 'Jumlah pembayaran penuh harus sesuai sisa tagihan.');
        amountToPay = remainingBefore;
      } else if (d.splitMode === 'item') {
        if (!d.splitItems?.length)
          fail(400, 'Pilih minimal satu item untuk dibagi.');
        const requestedIds = d.splitItems.map((item) => item.orderItemId);
        if (new Set(requestedIds).size !== requestedIds.length)
          fail(400, 'Item bagi tagihan tidak boleh berulang.');
        let unpaidSubtotal = 0;
        for (const item of orderItems) {
          const remQty = Math.max(
            0,
            Number(item.quantity) - Number(item.paid_quantity),
          );
          unpaidSubtotal += remQty * Number(item.unit_price);
        }
        if (unpaidSubtotal <= 0)
          fail(
            409,
            'Seluruh item sudah dialokasikan. Gunakan bagi nominal untuk sisa tagihan.',
          );
        let selectedSubtotal = 0;
        for (const reqItem of d.splitItems) {
          const item = orderItems.find((row) => row.id === reqItem.orderItemId);
          if (!item) fail(404, 'Item pesanan tidak ditemukan.');
          const remQty = Math.max(
            0,
            Number(item.quantity) - Number(item.paid_quantity),
          );
          if (reqItem.quantity > remQty)
            fail(
              409,
              `Jumlah ${item.product_name_snapshot} melebihi sisa item yang belum dibayar.`,
            );
          const itemSub = reqItem.quantity * Number(item.unit_price);
          selectedSubtotal += itemSub;
          resolvedSplitItems.push({
            orderItemId: item.id,
            name: String(item.product_name_snapshot),
            quantity: reqItem.quantity,
            amount: itemSub,
          });
        }
        const isFinalItemSplit = selectedSubtotal >= unpaidSubtotal;
        const computedItemAmount = isFinalItemSplit
          ? remainingBefore
          : Math.min(
              remainingBefore - 1,
              Math.max(
                1,
                Math.round(
                  (selectedSubtotal / unpaidSubtotal) * remainingBefore,
                ),
              ),
            );
        if (
          d.splitAmount !== undefined &&
          d.splitAmount !== computedItemAmount
        ) {
          fail(400, 'Nominal bagi per item tidak sesuai perhitungan tagihan.');
        }
        amountToPay = computedItemAmount;
        if (!splitNote) {
          splitNote =
            `Bagi per item (${resolvedSplitItems.map((i) => `${i.quantity}× ${i.name}`).join(', ')})`.slice(
              0,
              160,
            );
        }
        if (hasPaidQty) {
          for (const reqItem of d.splitItems) {
            await tx`update order_items set paid_quantity=paid_quantity+${reqItem.quantity} where id=${reqItem.orderItemId} and order_id=${order.id}`;
          }
        }
      } else if (d.splitMode === 'equal') {
        const count = d.splitCount ?? 2;
        const defaultEqual =
          d.splitAmount ??
          Math.max(
            1,
            Math.min(remainingBefore, Math.floor(remainingBefore / count)),
          );
        if (defaultEqual <= 0 || defaultEqual > remainingBefore)
          fail(400, 'Nominal bagi rata harus di antara Rp 1 dan sisa tagihan.');
        amountToPay = defaultEqual;
        if (!splitNote) {
          splitNote = d.splitCount
            ? `Bagi rata (${d.splitCount} orang)`
            : 'Bagi rata';
        }
      } else if (d.splitMode === 'amount') {
        if (!d.splitAmount || d.splitAmount <= 0)
          fail(400, 'Masukkan nominal pembayaran sebagian yang valid.');
        if (d.splitAmount > remainingBefore)
          fail(400, 'Nominal pembayaran melebihi sisa tagihan.');
        amountToPay = d.splitAmount;
        if (!splitNote) splitNote = 'Bagi nominal';
      }

      const organization =
        await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      const settings = settingsSchema.parse({
        name: organization!.name,
        ...organization!.settings,
      });
      const parts = preparePayments(
        req,
        d,
        amountToPay,
        settings,
        order.order_type,
      );
      const change = await savePayments(tx, req, order.id, parts, {
        splitMode: d.splitMode,
        splitNote,
        splitItems: resolvedSplitItems,
      });
      const [receiptPayment] =
        await tx`select id from payments where order_id=${order.id} and idempotency_key=${`${String(req.headers['idempotency-key'])}:0`}`;
      const remainingAfter = Math.max(0, remainingBefore - amountToPay);

      if (remainingAfter < 0.5) {
        await settleOpenBill(tx, req, order.id, settings.allowNegativeStock, shift?.id);
        await audit(tx, req, 'table_order.paid', 'order', order.id, {
          tableNumber: order.table_number,
          total: order.grand_total,
          paidAmount: amountToPay,
          splitMode: d.splitMode,
          method: d.method,
        });
      } else {
        await tx`update orders set shift_id=coalesce(shift_id,${shift?.id ?? null}),cashier_user_id=${req.user.sub},updated_at=now() where id=${order.id}`;
        await audit(tx, req, 'table_order.split_paid', 'order', order.id, {
          tableNumber: order.table_number,
          total: order.grand_total,
          paidAmount: amountToPay,
          paidTotal: alreadyPaid + amountToPay,
          remainingTotal: remainingAfter,
          splitMode: d.splitMode,
          splitNote,
          method: d.method,
        });
      }
      await enqueueAutomaticPrintJobs(tx, req, {
        orderId: order.id,
        orderNumber: order.order_number,
        settings,
        customer: true,
        paymentId: receiptPayment!.id,
      });
      return {
        id: order.id,
        paymentId: receiptPayment!.id,
        orderNumber: order.order_number,
        status: remainingAfter < 0.5 ? 'paid' : 'open',
        total: Number(order.grand_total),
        paidAmount: amountToPay,
        paidTotal: alreadyPaid + amountToPay,
        remainingTotal: remainingAfter,
        change,
      };
    });
  });
  app.post('/table-orders/:id/discount', async (req) => {
    permission(req, 'sales.create');
    permission(req, 'sales.discount');
    const data = z
      .object({
        type: z.enum(['fixed', 'percent']),
        value: z.number().min(0).max(100_000_000),
        presetId: id.optional(),
        expectedTotal: money,
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [order] =
        await tx`select * from orders where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='open' for update`;
      if (!order) fail(404, 'Tagihan aktif tidak ditemukan.');
      if (Number(order.grand_total) !== data.expectedTotal)
        fail(409, 'Tagihan berubah. Muat ulang sebelum mengubah diskon.');
      const [paid] =
        await tx`select coalesce(sum(amount),0) as total from payments where order_id=${order.id} and status='paid'`;
      const paidTotal = Number(paid!.total);
      const organization =
        await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      const settings = settingsSchema.parse({
        name: organization!.name,
        ...organization!.settings,
      });
      const subtotal = Number(order.subtotal);
      let discount =
        data.type === 'percent'
          ? Math.round((subtotal * data.value) / 100)
          : data.value;
      let label =
        data.type === 'percent' && data.value ? `Diskon ${data.value}%` : '';
      let type = data.type,
        value = data.value;
      if (data.type === 'fixed' && !Number.isInteger(data.value))
        fail(400, 'Diskon rupiah harus berupa bilangan bulat.');
      if (data.type === 'percent' && data.value > 100)
        fail(400, 'Diskon persen maksimal 100%.');
      if (data.presetId) {
        const preset = settings.discountPresets.find(
          (item) => item.id === data.presetId,
        );
        if (!preset)
          fail(409, 'Pilihan diskon sudah berubah. Muat ulang kasir.');
        const lines =
          await tx`select oi.line_total as "lineTotal",p.category_id as "categoryId" from order_items oi join products p on p.id=oi.product_id where oi.order_id=${order.id}`;
        const [clock] =
          await tx`select to_char(now() at time zone timezone,'YYYY-MM-DD') as today from outlets where id=${req.user.outletId}`;
        const evaluated = evaluateDiscountPreset(
          preset,
          lines.map((line) => ({
            categoryId: line.categoryId as string | null,
            lineTotal: Number(line.lineTotal),
          })),
          String(clock!.today),
        );
        if (!evaluated.applicable)
          fail(
            409,
            'Diskon tidak berlaku untuk menu atau tanggal pesanan ini.',
          );
        discount = evaluated.discountTotal;
        label = preset.label;
        type = preset.type;
        value = preset.value;
      }
      if (discount > subtotal) fail(400, 'Diskon melebihi subtotal tagihan.');
      const original = settingsSchema.parse({
        name: organization!.name,
        ...order.receipt_settings,
      });
      const net = subtotal - discount;
      const service = Math.round((net * original.servicePercent) / 100);
      const tax = Math.round(((net + service) * original.taxPercent) / 100);
      if (net + service + tax < paidTotal)
        fail(
          409,
          `Diskon membuat total di bawah pembayaran yang sudah diterima (${paidTotal}). Kembalikan kelebihan bayar lebih dulu.`,
        );
      const total = net + service + tax;
      await tx`update orders set discount_total=${discount},discount_label=${label},discount_type=${discount ? type : ''},discount_value=${value},service_total=${service},tax_total=${tax},grand_total=${total},updated_at=now() where id=${order.id}`;
      if (total === paidTotal && paidTotal > 0)
        await settleOpenBill(tx, req, order.id, settings.allowNegativeStock);
      await audit(tx, req, 'table_order.discount_updated', 'order', order.id, {
        before: order.discount_total,
        discount,
        total,
      });
      const [updated] = await tx`select * from orders where id=${order.id}`;
      return updated;
    });
  });
  app.delete('/table-orders/:id/items/:itemId', async (req) => {
    permission(req, 'sales.create');
    const itemId = z
      .string()
      .uuid()
      .parse((req.params as { itemId: string }).itemId);
    return mutate(app.sql, req, async (tx) => {
      await ensureSplitBillColumns(tx);
      const [order] =
        await tx`select * from orders where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='open' for update`;
      if (!order) fail(404, 'Tagihan aktif tidak ditemukan.');
      const [item] =
        await tx`select id,product_name_snapshot,quantity,coalesce(paid_quantity,0) as paid_quantity from order_items where id=${itemId} and order_id=${order.id} for update`;
      if (!item) fail(404, 'Item tagihan tidak ditemukan.');
      if (Number(item.paid_quantity) > 0)
        fail(
          409,
          `${item.product_name_snapshot} sudah dibayar sebagian. Selesaikan pembayaran lalu gunakan refund bila perlu.`,
        );
      await tx`delete from order_items where id=${item.id} and order_id=${order.id}`;
      const remaining = await tx`
        select oi.line_total,p.category_id from order_items oi
        join products p on p.id=oi.product_id where oi.order_id=${order.id}
      `;
      const [paid] =
        await tx`select coalesce(sum(amount),0) as total from payments where order_id=${order.id} and status='paid'`;
      const paidTotal = Number(paid!.total);
      if (!remaining.length) {
        if (paidTotal > 0)
          fail(
            409,
            'Tagihan sudah memiliki pembayaran. Gunakan pembatalan atau refund, bukan menghapus semua item.',
          );
        await tx`update orders set status='voided',updated_at=now() where id=${order.id}`;
        await audit(tx, req, 'table_order.item_removed', 'order', order.id, {
          itemId: item.id,
          name: item.product_name_snapshot,
          voided: true,
        });
        return { ok: true, voided: true };
      }
      const subtotal = remaining.reduce((sum, row) => sum + Number(row.line_total), 0);
      const organization = await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
      const original = settingsSchema.parse({
        name: organization!.name,
        ...order.receipt_settings,
      });
      const preset = original.discountPresets.find(
        (candidate) => candidate.label === order.discount_label,
      );
      const [clock] = await tx`select to_char(${order.created_at}::timestamptz at time zone timezone,'YYYY-MM-DD') as day from outlets where id=${req.user.outletId}`;
      const recalculatedDiscount = preset
        ? evaluateDiscountPreset(preset, remaining.map((line) => ({
            lineTotal: Number(line.line_total),
            categoryId: line.category_id,
          })), clock?.day).discountTotal
        : order.discount_type === 'percent'
          ? Math.round((subtotal * Number(order.discount_value)) / 100)
          : subtotal;
      const discount = Math.min(Number(order.discount_total), recalculatedDiscount);
      const net = subtotal - discount;
      const service = Math.round((net * original.servicePercent) / 100);
      const tax = Math.round(((net + service) * original.taxPercent) / 100);
      if (net + service + tax < paidTotal)
        fail(
          409,
          'Menghapus item membuat total di bawah pembayaran yang sudah diterima. Kembalikan kelebihan bayar lebih dulu.',
        );
      await tx`update orders set subtotal=${subtotal},discount_total=${discount},service_total=${service},tax_total=${tax},grand_total=${net + service + tax},updated_at=now() where id=${order.id}`;
      if (net + service + tax === paidTotal && paidTotal > 0) {
        const settings = settingsSchema.parse({ name: organization!.name, ...organization!.settings });
        await settleOpenBill(tx, req, order.id, settings.allowNegativeStock);
      }
      await audit(tx, req, 'table_order.item_removed', 'order', order.id, {
        itemId: item.id,
        name: item.product_name_snapshot,
        subtotal,
      });
      return { ok: true };
    });
  });
  app.post('/table-orders/:id/cancel', async (req) => {
    permission(req, 'sales.create');
    return mutate(app.sql, req, async (tx) => {
      const orderId = routeId(req);
      const [existing] =
        await tx`select * from orders where id=${orderId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and status='open' for update`;
      if (!existing) fail(404, 'Tagihan meja aktif tidak ditemukan.');
      const [paidCount] =
        await tx`select count(*)::int as count from payments where order_id=${orderId} and status='paid'`;
      if (Number(paidCount?.count ?? 0) > 0)
        fail(
          409,
          'Tagihan ini sudah memiliki pembayaran sebagian. Gunakan pembatalan/refund transaksi oleh manajer atau pemilik.',
        );
      await tx`update orders set status='voided',updated_at=now() where id=${orderId}`;
      await audit(tx, req, 'table_order.cancelled', 'order', existing.id, {
        tableNumber: existing.table_number,
      });
      return { ok: true };
    });
  });
  app.get('/shifts', async (req) => {
    permission(req, 'sales.create');
    return {
      shifts:
        await app.sql`select s.*,u.display_name,coalesce((select sum(p.amount) from payments p join orders o on o.id=p.order_id where o.shift_id=s.id and p.method='cash' and p.status='paid'),0) as cash_sales,coalesce((select sum(amount) from cash_movements where shift_id=s.id),0) as cash_movements,(select count(*)::int from orders o where o.shift_id=s.id and o.status='open') as pending_tabs from shifts s join users u on u.id=s.user_id where s.outlet_id=${req.user.outletId} and s.organization_id=${req.user.organizationId} order by s.opened_at desc limit 100`,
    };
  });
  app.get('/shifts/:id', async (req) => {
    permission(req, 'sales.create');
    const starter = hasBasicSales(req.user.subscription?.package);
    const shiftId = routeId(req);
    const [shift] =
      await app.sql`select s.*,u.display_name,o.name as outlet_name from shifts s join users u on u.id=s.user_id join outlets o on o.id=s.outlet_id where s.id=${shiftId} and s.outlet_id=${req.user.outletId} and s.organization_id=${req.user.organizationId}`;
    if (!shift) fail(404, 'Shift tidak ditemukan.');

    const [orderSummary] = await app.sql`
      select
        count(*) filter (where status='paid')::int as paid_orders,
        count(*) filter (where status='refunded')::int as refunded_orders,
        count(*) filter (where status='voided')::int as voided_orders,
        coalesce(sum(grand_total) filter (where status='paid'),0) as paid_total,
        coalesce(sum(grand_total) filter (where status='refunded'),0) as refunded_total
      from orders where shift_id=${shiftId}`;
    const [itemSummary] = await app.sql`
      select
        coalesce(sum(oi.quantity) filter (where o.status='paid'),0) as sold_quantity,
        coalesce(sum(oi.quantity) filter (where o.status='refunded'),0) as refunded_quantity
      from order_items oi join orders o on o.id=oi.order_id where o.shift_id=${shiftId}`;
    const payments = await app.sql`
      select p.method,p.provider_name,
        count(*) filter (where p.status='paid')::int as count,
        coalesce(sum(p.amount) filter (where p.status='paid'),0) as total,
        count(*) filter (where p.status='refunded')::int as refunded_count,
        coalesce(sum(p.amount) filter (where p.status='refunded'),0) as refunded_total
      from payments p join orders o on o.id=p.order_id
      where o.shift_id=${shiftId}
      group by p.method,p.provider_name
      order by p.method,p.provider_name nulls first`;
    const cashMovements =
      await app.sql`select cm.*,u.display_name from cash_movements cm join users u on u.id=cm.actor_user_id where cm.shift_id=${shiftId} order by cm.created_at`;
    const products = await app.sql`
      select oi.product_name_snapshot as name,
        coalesce(sum(oi.quantity) filter (where o.status='paid'),0) as sold_quantity,
        coalesce(sum(oi.quantity) filter (where o.status='refunded'),0) as refunded_quantity,
        coalesce(sum(oi.line_total) filter (where o.status='paid'),0) as total
      from order_items oi join orders o on o.id=oi.order_id
      where o.shift_id=${shiftId}
      group by oi.product_name_snapshot
      order by sold_quantity desc,oi.product_name_snapshot`;

    const cash = payments.find((payment) => payment.method === 'cash');
    const movementTotal = cashMovements.reduce(
      (total, movement) => total + Number(movement.amount),
      0,
    );
    const cashPaid = Number(cash?.total ?? 0);
    const cashRefunds = Number(cash?.refunded_total ?? 0);
    const cashSales = cashPaid + cashRefunds;
    const expectedCash = shift.closed_at
      ? Number(shift.expected_cash)
      : Number(shift.opening_cash) + cashSales - cashRefunds + movementTotal;
    const actualCash = shift.closed_at ? Number(shift.closing_cash) : null;

    return {
      shift,
      summary: {
        paidOrders: Number(orderSummary?.paid_orders ?? 0),
        refundedOrders: Number(orderSummary?.refunded_orders ?? 0),
        voidedOrders: Number(orderSummary?.voided_orders ?? 0),
        paidTotal: Number(orderSummary?.paid_total ?? 0),
        refundedTotal: Number(orderSummary?.refunded_total ?? 0),
        soldQuantity: Number(itemSummary?.sold_quantity ?? 0),
        refundedQuantity: Number(itemSummary?.refunded_quantity ?? 0),
        cashSales,
        cashRefunds,
        ...(!starter && { movementTotal, variance: actualCash === null ? null : actualCash - expectedCash }),
        expectedCash,
        actualCash,
      },
      payments,
      ...(!starter && { cashMovements }),
      products,
    };
  });
  app.post('/shifts', async (req) => {
    permission(req, 'sales.create');
    feature(req, 'shifts');
    const d = z.object({ openingCash: money }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      if (
        (
          await tx`select id from shifts where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and closed_at is null`
        ).length
      )
        fail(409, 'Outlet ini masih memiliki shift terbuka.');
      const [s] =
        await tx`insert into shifts (organization_id,outlet_id,user_id,opening_cash) values (${req.user.organizationId},${req.user.outletId},${req.user.sub},${d.openingCash}) returning *`;
      await audit(tx, req, 'shift.opened', 'shift', s!.id, d);
      return s;
    });
  });
  app.post('/shifts/:id/cash', async (req) => {
    permission(req, 'sales.create');
    const d = z
      .object({
        amount: z
          .number()
          .int()
          .min(-100_000_000)
          .max(100_000_000)
          .refine((n) => n !== 0),
        reason: z.string().trim().min(3).max(300),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [s] =
        await tx`select * from shifts where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and closed_at is null`;
      if (!s) fail(404, 'Shift aktif tidak ditemukan.');
      const [r] =
        await tx`insert into cash_movements (shift_id,actor_user_id,amount,reason) values (${s.id},${req.user.sub},${d.amount},${d.reason}) returning *`;
      await audit(tx, req, 'shift.cash_movement', 'shift', s.id, d);
      return r;
    });
  });
  app.post('/shifts/:id/close', async (req) => {
    permission(req, 'sales.create');
    const d = z
      .object({ closingCash: money, note: z.string().max(500).default('') })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [s] =
        await tx`select * from shifts where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and closed_at is null`;
      if (!s) fail(404, 'Shift aktif tidak ditemukan.');
      const [pending] =
        await tx`select count(*)::int as count from orders where shift_id=${s.id} and status='open'`;
      if (Number(pending?.count) > 0)
        fail(
          409,
          `Masih ada ${pending!.count} tagihan dengan pembayaran sebagian pada shift ini. Lunasi tagihan sebelum menutup shift.`,
        );
      const [cash] =
        await tx`select coalesce(sum(p.amount),0) as total from payments p join orders o on o.id=p.order_id where o.shift_id=${s.id} and p.method='cash' and p.status='paid'`;
      const [movements] =
        await tx`select coalesce(sum(amount),0) as total from cash_movements where shift_id=${s.id}`;
      const expected =
        Number(s.opening_cash) + Number(cash!.total) + Number(movements!.total);
      const [r] =
        await tx`update shifts set closing_cash=${d.closingCash},expected_cash=${expected},note=${d.note},closed_at=now() where id=${s.id} returning *`;
      await audit(tx, req, 'shift.closed', 'shift', s.id, { expected, ...d });
      return r;
    });
  });
  app.post('/sales/quote', async (req) => {
    await requireNewSales(app.sql, req);
    const result = await quote(app.sql, req, cartSchema.parse(req.body));
    const { usage, costTotal, ...publicQuote } = result;
    return publicQuote;
  });
  app.post('/sales', async (req) => {
    const d = checkoutSchema.parse(req.body);
    await ensureSplitBillColumns(app.sql);
    return mutate(app.sql, req, async (tx) => {
      permission(req, 'sales.create');
      await requireNewSales(tx, req);
      const [device] =
        await tx`select id from devices where id=${d.deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      if (!device) fail(403, 'Daftarkan perangkat pada outlet ini.');
      const [shift] =
        await tx`select id from shifts where outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and closed_at is null order by opened_at limit 1`;
      if (req.user.features.includes('shifts') && !shift)
        fail(409, 'Buka shift sebelum menerima pembayaran.');
      if (d.offlineShiftId !== undefined) {
        feature(req, 'offline_sales');
        if (req.user.features.includes('shifts') && shift?.id !== d.offlineShiftId)
          fail(409, 'Shift saat pembayaran offline sudah berubah. Hubungi pengelola untuk mencocokkan penerimaan.');
        if ((d.orderType !== 'takeaway' && !(hasBasicSales(req.user.subscription?.package) && d.orderType === 'dine_in')) || !['cash', 'qris_static', 'edc'].includes(d.method))
          fail(400, 'Metode atau jenis pesanan ini tidak mendukung pembayaran offline di web.');
        if (d.method === 'edc' && !(d.payments?.[0]?.reference ?? d.reference))
          fail(400, 'Nomor referensi mesin EDC wajib untuk pembayaran offline.');
      }
      const q = await quote(tx, req, d);
      if (q.grandTotal !== d.expectedTotal)
        fail(409, 'Harga berubah. Periksa ulang total pesanan.');
      const parts = preparePayments(
        req,
        d,
        q.grandTotal,
        q.settings,
        d.orderType,
      );
      const orderNumber = `K-${d.transactionId.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
      await tx`insert into orders (id,organization_id,outlet_id,device_id,cashier_user_id,order_number,status,subtotal,discount_total,discount_label,discount_type,discount_value,tax_total,service_total,grand_total,cost_total,idempotency_key,client_created_at,shift_id,order_type,table_number,customer_name,note,receipt_settings) values (${d.transactionId},${req.user.organizationId},${req.user.outletId},${d.deviceId},${req.user.sub},${orderNumber},'paid',${q.subtotal},${q.discountTotal},${q.discountLabel},${q.discountType},${q.discountValue},${q.taxTotal},${q.serviceTotal},${q.grandTotal},${q.costTotal},${String(req.headers['idempotency-key'])},${d.createdAt},${shift?.id ?? null},${d.orderType},${d.orderType === 'dine_in' ? d.tableNumber : ''},${d.customerName},${d.note},${tx.json(q.settings)})`;
      const ticketItemIds = await insertOrderItems(
        tx,
        d.transactionId,
        q.lines,
      );
      if (req.user.subscription?.activeUntil || req.user.subscription?.package === 'free')
        await consumeProductStock(tx, req.user.outletId, d.transactionId, q.lines, q.settings.allowNegativeStock);
      if (await orderItemPaidQuantityAvailable(tx)) {
        await tx`update order_items set paid_quantity=quantity where order_id=${d.transactionId}`;
      }
      await consumeStock(
        tx,
        req,
        q.usage,
        q.settings.allowNegativeStock,
        d.transactionId,
      );
      const change = await savePayments(tx, req, d.transactionId, parts);
      await enqueueAutomaticPrintJobs(tx, req, {
        orderId: d.transactionId,
        orderNumber,
        settings: q.settings,
        customer: true,
        staffItemIds: ticketItemIds,
      });
      await audit(tx, req, 'sale.paid', 'order', d.transactionId, {
        total: q.grandTotal,
        method: d.method,
        customerName: d.customerName,
        discountLabel: q.discountLabel,
      });
      return {
        id: d.transactionId,
        orderNumber,
        total: q.grandTotal,
        change,
      };
    });
  });
  app.get('/sales', async (req) => {
    permission(req, 'catalog.read');
    const routing =
      await outletSettingsRow(app.sql, req.user.organizationId, req.user.outletId);
    // Lists refresh frequently. Receipt snapshots (including embedded images)
    // belong only to the receipt endpoint, never to the operational feed.
    const orders =
      await app.sql`select o.id,o.order_number,o.status,o.fulfillment,o.created_at,
          o.order_type,o.table_number,o.guest_count,o.customer_name,o.note,o.grand_total,u.display_name,
          coalesce((select sum(p.amount) from payments p where p.order_id=o.id and p.status='paid'),0) as paid_total,
          (select case when count(distinct method)>1 then 'mixed' else min(method) end from payments where order_id=o.id) as method,
          coalesce((select jsonb_agg(jsonb_build_object('name',oi.product_name_snapshot,'quantity',oi.quantity,'note',coalesce(to_jsonb(oi)->>'note',''),'category_id',p.category_id) order by oi.id) from order_items oi join products p on p.id=oi.product_id where oi.order_id=o.id),'[]'::jsonb) as items
          from orders o join users u on u.id=o.cashier_user_id where o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId} order by o.created_at desc limit 200`;
    return {
      printMode: routing?.settings?.productionPrintMode ?? 'combined',
      orders: orders.map((order) => ({
        ...order,
        printTargets: hasBasicSales(req.user.subscription?.package) ? ['customer'] : availablePrintTargets(
          (order.items as { category_id: string | null }[]).map(
            (item) => item.category_id,
          ),
          routing?.settings ?? {},
        ),
      })),
    };
  });
  for (const path of ['/sales/:id', '/sales/:id/receipt'])
    app.get(path, async (req) => {
      if (path.endsWith('/receipt')) {
        feature(req, 'receipts');
        permissionAny(req, ['sales.create', 'reports.read']);
      } else permission(req, 'catalog.read');
      const [order] =
        await app.sql`select o.*,u.display_name,ot.name as outlet_name from orders o join users u on u.id=o.cashier_user_id join outlets ot on ot.id=o.outlet_id where o.id=${routeId(req)} and o.organization_id=${req.user.organizationId} and o.outlet_id=${req.user.outletId}`;
      if (!order) fail(404, 'Pesanan tidak ditemukan.');
      const routingSettings =
        (await outletSettingsRow(app.sql, req.user.organizationId, req.user.outletId))?.settings ?? {};
      const printRouting = {
        productionPrintMode: routingSettings.productionPrintMode ?? 'combined',
        barCategoryIds: routingSettings.barCategoryIds ?? [],
        kitchenCategoryIds: routingSettings.kitchenCategoryIds ?? [],
      };
      const mayReadInventory = req.user.permissions.includes('inventory.read') && req.user.subscription?.package !== 'starter';
      const materialStatus = !mayReadInventory
        ? 'hidden'
        : order.status === 'open'
          ? 'planned'
          : 'consumed';
      const materials = !mayReadInventory
        ? []
        : order.status === 'open'
          ? await plannedMaterials(app.sql, order.id)
          : await app.sql`select i.id as ingredient_id,i.name,i.base_unit,abs(sum(im.quantity)) as quantity from inventory_movements im join ingredients i on i.id=im.ingredient_id where im.reference_type='order' and im.reference_id=${order.id} and im.type='sale' group by i.id,i.name,i.base_unit order by i.name`;
      const receipt = {
        order,
        printRouting,
        items:
          await app.sql`select oi.*,p.category_id,c.name as category_name from order_items oi join products p on p.id=oi.product_id left join categories c on c.id=p.category_id where oi.order_id=${order.id} order by oi.id`,
        payments:
          await app.sql`select * from payments where order_id=${order.id} order by paid_at,created_at,id`,
        materials,
        materialStatus,
      };
      const selection = z.object({ paymentId: id.optional() }).parse(req.query);
      const scoped = selection.paymentId
        ? scopePaymentReceipt(receipt, selection.paymentId)
        : receipt;
      return {
        ...scoped,
        ...(hasBasicSales(req.user.subscription?.package) && { printTargets: ['customer'] }),
        payments: scoped.payments.map(
          ({ receipt_snapshot, ...payment }: Record<string, any>) => payment,
        ),
      };
    });
  app.post('/sales/:id/fulfillment', async (req) => {
    permission(req, 'catalog.read');
    const d = z
      .object({ status: z.enum(['preparing', 'ready', 'served']) })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [o] =
        await tx`select * from orders where id=${routeId(req)} and outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId} and (status='paid' or (status='open' and order_type='dine_in')) for update`;
      if (!o) fail(404, 'Pesanan aktif tidak ditemukan.');
      const current = o.fulfillment as FulfillmentStatus;
      if (current === 'served' || nextFulfillmentStatus[current] !== d.status)
        fail(409, 'Urutan status pesanan tidak valid.');
      if (!canAdvanceFulfillment(req.user.role, current))
        fail(
          403,
          current === 'ready'
            ? 'Hanya pelayan, kasir, manajer, atau pemilik yang dapat menyelesaikan penyerahan pesanan.'
            : 'Hanya staf produksi, manajer, atau pemilik yang dapat menyiapkan dan mengonfirmasi pesanan siap diambil.',
        );
      await tx`update orders set fulfillment=${d.status},updated_at=now() where id=${o.id}`;
      await audit(tx, req, 'order.fulfillment', 'order', o.id, d);
      return { ok: true };
    });
  });
  app.post('/sales/:id/reverse', async (req) => {
    const d = z
      .object({
        type: z.enum(['void', 'refund']),
        reason: z.string().trim().min(3).max(500),
        restock: z.boolean(),
      })
      .parse(req.body);
    permission(req, d.type === 'void' ? 'sales.void' : 'sales.refund');
    return mutate(app.sql, req, async (tx) => {
      const [o] =
        await tx`select * from orders where id=${routeId(req)} and outlet_id=${req.user.outletId} and organization_id=${req.user.organizationId}`;
      if (!o) fail(404, 'Pesanan tidak ditemukan.');
      const [paidCount] =
        await tx`select count(*)::int as count from payments where order_id=${o.id} and status='paid'`;
      const hasPartialPayment =
        o.status === 'open' && Number(paidCount?.count ?? 0) > 0;
      if (o.status !== 'paid' && !hasPartialPayment)
        fail(409, 'Pesanan sudah dibatalkan atau dikembalikan.');
      if (d.type === 'void' && o.fulfillment !== 'queued')
        fail(409, 'Pesanan sudah diproses. Gunakan refund.');
      const [shift] =
        await tx`select closed_at from shifts where id=${o.shift_id ?? null}`;
      if (shift?.closed_at)
        fail(
          409,
          'Shift transaksi telah ditutup. Refund lintas shift belum didukung.',
        );
      await tx`update orders set status=${d.type === 'void' ? 'voided' : 'refunded'},updated_at=now() where id=${o.id}`;
      await tx`update payments set status='refunded',updated_at=now() where order_id=${o.id}`;
      await tx`insert into reversals (order_id,actor_user_id,type,reason,restock) values (${o.id},${req.user.sub},${d.type},${d.reason},${d.restock})`;
      if (d.restock) {
        await tx`insert into product_stock_movements (outlet_id,product_id,order_id,quantity)
          select outlet_id,product_id,order_id,-quantity from product_stock_movements
          where outlet_id=${req.user.outletId} and order_id=${o.id} and quantity<0`;
        const movements =
          await tx`select ingredient_id,batch_id,quantity from inventory_movements where reference_id=${o.id} and reference_type='order' and type='sale'`;
        for (const m of movements) {
          if (m.batch_id)
            await tx`update inventory_batches set remaining_quantity=remaining_quantity+${-Number(m.quantity)},updated_at=now() where id=${m.batch_id}`;
          await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reference_type,reference_id,reason,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${m.ingredient_id},${m.batch_id},'adjustment',${-Number(m.quantity)},'reversal',${o.id},${d.reason},${req.user.sub},now())`;
        }
      }
      await audit(tx, req, `sale.${d.type}`, 'order', o.id, d);
      return { ok: true };
    });
  });
};
