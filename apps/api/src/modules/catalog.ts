import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Sql } from '@pos/database';
import { hasBasicSales, isProductImageUrl } from '@pos/contracts';
import { z } from 'zod';
import { inventoryFilters, inventoryHistory } from '../inventory-history.js';
import { ingredientStock } from '../inventory-stock.js';
import { menuAvailability } from '../product-stock.js';
import {
  audit,
  amount,
  fail,
  feature,
  id,
  money,
  mutate,
  name,
  permission,
  routeId,
} from '../core.js';

const skuSchema = z
  .preprocess(
    (val) => (typeof val === 'string' ? val.trim() : ''),
    z.string().max(160),
  )
  .default('');

const productSchema = z.object({
  name,
  sku: skuSchema,
  categoryId: id.nullable().default(null),
  imageUrl: z
    .string()
    .max(2_000_000)
    .refine(
      (value) => isProductImageUrl(value),
      'Unggah berkas foto produk (PNG, JPG, atau WebP) yang valid.',
    )
    .default(''),
  price: money,
  active: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).max(100_000_000).optional(),
});
const ingredientSchema = z.object({
  name,
  sku: skuSchema,
  baseUnit: z.enum(['g', 'ml', 'pcs']),
  preparationArea: z.enum(['unassigned', 'bar', 'kitchen']).optional(),
  receivedDate: z.union([z.literal(''), z.string().date()]).default(''),
  unitCost: amount,
  reorderPoint: amount.default(0),
  initialQuantity: z.coerce
    .number()
    .finite()
    .min(0)
    .max(100_000_000)
    .default(0),
  expiryDate: z.union([z.literal(''), z.string().date()]).default(''),
  lotCode: z.string().trim().max(100).default(''),
  active: z.boolean().default(true),
});

function automaticSku(label: string) {
  const prefix = label
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18)
    .toUpperCase();
  return `${prefix || 'ITEM'}-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
}
let takeawayColumnEnsured = false;
export async function ensureTakeawayOnlyColumn(sql: Sql) {
  if (takeawayColumnEnsured) return;
  takeawayColumnEnsured = true;
  try {
    const [col] = await sql`
      select exists (
        select 1
        from information_schema.columns
        where table_schema = current_schema()
          and table_name = 'recipe_items'
          and column_name = 'takeaway_only'
      ) as has_col
    `;
    if (!col?.has_col) {
      await sql`alter table recipe_items add column if not exists takeaway_only boolean not null default false`;
    }
  } catch {
    takeawayColumnEnsured = false;
  }
}

export const catalogRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  app.get('/categories', async (req) => {
    permission(req, 'catalog.read');
    feature(req, 'catalog');
    const categories =
      await app.sql`select * from categories where organization_id=${req.user.organizationId} order by sort_order,name`;
    return { categories };
  });
  app.get('/catalog', async (req) => {
    permission(req, 'catalog.read');
    feature(req, 'catalog');
    await ensureTakeawayOnlyColumn(app.sql);
    const org = req.user.organizationId;
    const query = z
      .object({
        sellable: z.enum(['true', 'false']).optional(),
        categoriesOnly: z.enum(['true', 'false']).optional(),
      })
      .parse(req.query);
    const sellable = query.sellable === 'true';
    const categoriesOnly = query.categoriesOnly === 'true';
    // Kasir menampilkan menu habis dengan aturan yang sama seperti menu pesanan mandiri.
    const withAvailability = async (products: Record<string, unknown>[], starter: boolean) => {
      if (!sellable) return products;
      const availability = await menuAvailability(app.sql, org, req.user.outletId, starter);
      return products.map((p) => ({ ...p, sold_out: availability.get(String(p.id))?.soldOut ?? false, sold_out_temperatures: availability.get(String(p.id))?.soldOutTemperatures ?? [] }));
    };
    if (categoriesOnly) {
      const categories =
        await app.sql`select * from categories where organization_id=${org} order by sort_order,name`;
      return { products: [], categories };
    }
    if (hasBasicSales(req.user.subscription?.package)) {
      const [products, categories] = await Promise.all([
        app.sql`select p.*,null as recipe_id,null as recipe_version,null as temperature_variants,'[]'::json as recipe,
          (select sum(quantity) from product_stock_movements where outlet_id=${req.user.outletId} and product_id=p.id) as stock_quantity,
          coalesce((select json_agg(po order by po.name) from product_options po
            where po.product_id=p.id and po.active and po.ingredient_id is null),'[]') as options
          from products p where p.organization_id=${org} and (${!sellable} or p.active) order by p.name`,
        app.sql`select * from categories where organization_id=${org} order by sort_order,name`,
      ]);
      return { products: await withAvailability(products, true), categories };
    }
    const recipeSelect = sellable
      ? `'[]'::json as recipe`
      : `coalesce((select json_agg(json_build_object('ingredientId',ri.ingredient_id,'quantity',ri.quantity,'takeawayOnly',ri.takeaway_only,'name',i.name,'unit',i.base_unit)) from recipe_items ri join ingredients i on i.id=ri.ingredient_id where ri.recipe_id=r.id),'[]') as recipe`;
    const select = `p.*,r.id as recipe_id,r.version as recipe_version,${recipeSelect},coalesce((select json_agg(po order by po.name) from product_options po where po.product_id=p.id and po.active),'[]') as options,
      (select sum(quantity) from product_stock_movements where outlet_id=$2 and product_id=p.id) as stock_quantity`;
    const [products, categories] = await Promise.all([
      sellable
        ? app.sql.unsafe(
            `select ${select} from products p left join recipes r on r.product_id=p.id and r.active where p.organization_id=$1 and p.active and (r.id is not null or p.temperature_variants is not null
              or ($3::boolean and exists (select 1 from product_stock_movements where outlet_id=$2 and product_id=p.id))) order by p.name`,
            [org, req.user.outletId, ['bisnis', 'custom'].includes(req.user.subscription?.package ?? '')],
          )
        : app.sql.unsafe(
            `select ${select} from products p left join recipes r on r.product_id=p.id and r.active where p.organization_id=$1 order by p.name`,
            [org, req.user.outletId],
          ),
      app.sql`select * from categories where organization_id=${org} order by sort_order,name`,
    ]);
    return { products: await withAvailability(products, false), categories };
  });
  app.post('/categories', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const d = z.object({ name }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [r] =
        await tx`insert into categories (organization_id,name,sort_order) values (${req.user.organizationId},${d.name},(select coalesce(max(sort_order)+1,0) from categories where organization_id=${req.user.organizationId})) returning *`;
      await audit(tx, req, 'category.created', 'category', r!.id, {
        name: d.name,
      });
      return r;
    });
  });
  app.put('/categories/order', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const d = z.object({ ids: z.array(id).min(1).max(500) }).parse(req.body);
    if (new Set(d.ids).size !== d.ids.length)
      fail(400, 'Urutan kategori tidak valid.');
    const org = req.user.organizationId;
    return mutate(app.sql, req, async (tx) => {
      const rows = await tx`select id from categories where organization_id=${org} order by sort_order,name`;
      if (rows.length !== d.ids.length || rows.some((row) => !d.ids.includes(row.id)))
        fail(409, 'Daftar kategori berubah. Muat ulang lalu coba lagi.');
      for (const [index, categoryId] of d.ids.entries())
        await tx`update categories set sort_order=${index},updated_at=now() where id=${categoryId} and organization_id=${org}`;
      await audit(tx, req, 'category.reordered', 'category', d.ids[0]!, {
        ids: d.ids,
      });
      return { ok: true };
    });
  });
  app.put('/categories/:id', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const categoryId = routeId(req);
    const d = z.object({ name }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [r] =
        await tx`update categories set name=${d.name},updated_at=now() where id=${categoryId} and organization_id=${req.user.organizationId} returning *`;
      if (!r) fail(404, 'Kategori tidak ditemukan.');
      await audit(tx, req, 'category.updated', 'category', r.id, {
        name: d.name,
      });
      return r;
    });
  });
  app.delete('/categories/:id', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const categoryId = routeId(req);
    const org = req.user.organizationId;
    return mutate(app.sql, req, async (tx) => {
      const [cat] =
        await tx`select id,name from categories where id=${categoryId} and organization_id=${org}`;
      if (!cat) fail(404, 'Kategori tidak ditemukan.');
      await tx`update products set category_id=null,updated_at=now() where category_id=${categoryId} and organization_id=${org}`;
      await tx`delete from categories where id=${categoryId} and organization_id=${org}`;
      await audit(tx, req, 'category.deleted', 'category', cat.id, {
        name: cat.name,
      });
      return { ok: true };
    });
  });
  for (const edit of [false, true])
    app.route({
      method: edit ? 'PUT' : 'POST',
      url: edit ? '/products/:id' : '/products',
      handler: async (req) => {
        permission(req, 'catalog.manage');
        feature(req, 'catalog');
        const d = productSchema.parse(req.body);
        const org = req.user.organizationId;
        return mutate(app.sql, req, async (tx) => {
          if (
            d.categoryId &&
            !(
              await tx`select id from categories where id=${d.categoryId} and organization_id=${org}`
            ).length
          )
            fail(404, 'Kategori tidak ditemukan.');
          const sku = d.sku || automaticSku(d.name);
          const rows = edit
            ? await tx`update products set name=${d.name},sku=${sku},category_id=${d.categoryId},image_url=${d.imageUrl},price=${d.price},active=${d.active},updated_at=now() where id=${routeId(req)} and organization_id=${org} returning *`
            : await tx`insert into products (organization_id,name,sku,category_id,image_url,price,active) values (${org},${d.name},${sku},${d.categoryId},${d.imageUrl},${d.price},${d.active}) returning *`;
          if (!rows[0]) fail(404, 'Produk tidak ditemukan.');
          if (d.active && req.user.subscription?.package === 'free') {
            const [count] = await tx`select count(*)::int as total from products where organization_id=${org} and active`;
            if (count!.total > 50) fail(409, 'Paket Free mendukung maksimal 50 produk aktif.');
          }
          if (d.stockQuantity !== undefined) {
            if (!req.user.subscription?.activeUntil && req.user.subscription?.package !== 'free')
              fail(403, 'Pengaturan stok produk jadi hanya tersedia untuk paket langganan.');
            await tx`insert into product_stock_movements (outlet_id,product_id,quantity)
              select ${req.user.outletId},${rows[0].id},${d.stockQuantity}::bigint-coalesce(sum(quantity),0)
              from product_stock_movements where outlet_id=${req.user.outletId} and product_id=${rows[0].id}`;
          }
          await audit(
            tx,
            req,
            edit ? 'product.updated' : 'product.created',
            'product',
            rows[0].id,
            { ...d, sku },
          );
          return rows[0];
        });
      },
    });
  app.delete('/products/:id', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const productId = routeId(req);
    const org = req.user.organizationId;
    return mutate(app.sql, req, async (tx) => {
      const [product] =
        await tx`select id,name,sku from products where id=${productId} and organization_id=${org}`;
      if (!product) fail(404, 'Produk tidak ditemukan.');
      const [openOrder] =
        await tx`select o.id from order_items oi join orders o on o.id=oi.order_id where oi.product_id=${productId} and o.organization_id=${org} and o.status='open' limit 1`;
      if (openOrder)
        fail(
          409,
          'Menu sedang berada di tagihan meja aktif. Selesaikan atau batalkan tagihan terlebih dahulu.',
        );
      const [usedOrder] =
        await tx`select id from order_items where product_id=${productId} limit 1`;
      if (usedOrder)
        fail(
          409,
          'Menu sudah memiliki riwayat transaksi sehingga tidak dapat dihapus permanen. Ubah statusnya menjadi Arsip melalui Edit agar tidak tampil di kasir.',
        );
      await tx`delete from product_options where product_id=${productId}`;
      await tx`delete from recipes where product_id=${productId}`;
      await tx`delete from products where id=${productId} and organization_id=${org}`;
      await audit(tx, req, 'product.deleted', 'product', product.id, {
        name: product.name,
        sku: product.sku,
      });
      return { ok: true };
    });
  });
  app.put('/products/:id/recipe', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'recipes');
    await ensureTakeawayOnlyColumn(app.sql);
    const productId = routeId(req);
    const d = z
      .object({
        items: z
          .array(
            z.object({
              ingredientId: id,
              quantity: amount.gt(0),
              takeawayOnly: z.boolean().optional().default(false),
            }),
          )
          .min(1)
          .max(50),
      })
      .parse(req.body);
    if (new Set(d.items.map((i) => i.ingredientId)).size !== d.items.length)
      fail(400, 'Bahan tidak boleh berulang.');
    return mutate(app.sql, req, async (tx) => {
      if (
        !(
          await tx`select id from products where id=${productId} and organization_id=${req.user.organizationId} for update`
        ).length
      )
        fail(404, 'Produk tidak ditemukan.');
      for (const item of d.items)
        if (
          !(
            await tx`select id from ingredients where id=${item.ingredientId} and organization_id=${req.user.organizationId} and active`
          ).length
        )
          fail(404, 'Bahan tidak ditemukan atau tidak aktif.');
      const [v] =
        await tx`select coalesce(max(version),0)+1 as next from recipes where product_id=${productId}`;
      await tx`update recipes set active=false where product_id=${productId}`;
      const [recipe] =
        await tx`insert into recipes (product_id,version) values (${productId},${v!.next}) returning *`;
      for (const item of d.items)
        await tx`insert into recipe_items (recipe_id,ingredient_id,quantity,takeaway_only) values (${recipe!.id},${item.ingredientId},${item.quantity},${Boolean(item.takeawayOnly)})`;
      await audit(tx, req, 'recipe.version_created', 'product', productId, d);
      return recipe;
    });
  });
  app.put('/products/:id/temperatures', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'recipes');
    await ensureTakeawayOnlyColumn(app.sql);
    const variant = z.object({
      price: money,
      items: z
        .array(
          z.object({
            ingredientId: id,
            quantity: amount.gt(0),
            takeawayOnly: z.boolean().optional().default(false),
          }),
        )
        .min(1)
        .max(50),
    });
    const d = z
      .discriminatedUnion('enabled', [
        z.object({ enabled: z.literal(false) }),
        z.object({
          enabled: z.literal(true),
          variants: z.object({ hot: variant, ice: variant }),
        }),
      ])
      .parse(req.body);
    const productId = routeId(req);
    return mutate(app.sql, req, async (tx) => {
      const [product] =
        await tx`select id from products where id=${productId} and organization_id=${req.user.organizationId} for update`;
      if (!product) fail(404, 'Menu tidak ditemukan.');
      if (!d.enabled) {
        await tx`update products set temperature_variants=null,updated_at=now() where id=${productId}`;
        await audit(
          tx,
          req,
          'product.temperatures_disabled',
          'product',
          productId,
        );
        return { enabled: false };
      }
      const variants: Record<
        string,
        {
          price: number;
          recipeId: string;
          items: {
            ingredientId: string;
            quantity: number;
            takeawayOnly?: boolean;
          }[];
        }
      > = {};
      for (const key of ['hot', 'ice'] as const) {
        const input = d.variants[key];
        if (
          new Set(input.items.map((item) => item.ingredientId)).size !==
          input.items.length
        )
          fail(
            400,
            `Bahan pada resep ${key === 'hot' ? 'Hot' : 'Ice'} tidak boleh berulang.`,
          );
        for (const item of input.items) {
          const [ingredient] =
            await tx`select id from ingredients where id=${item.ingredientId} and organization_id=${req.user.organizationId} and active`;
          if (!ingredient) fail(404, 'Bahan tidak ditemukan atau tidak aktif.');
        }
        const [version] =
          await tx`select coalesce(max(version),0)+1 as next from recipes where product_id=${productId}`;
        // Variant recipes are referenced directly; active remains reserved for the standard recipe.
        const [recipe] =
          await tx`insert into recipes (product_id,version,active) values (${productId},${version!.next},false) returning id`;
        for (const item of input.items)
          await tx`insert into recipe_items (recipe_id,ingredient_id,quantity,takeaway_only) values (${recipe!.id},${item.ingredientId},${item.quantity},${Boolean(item.takeawayOnly)})`;
        variants[key] = {
          price: input.price,
          recipeId: String(recipe!.id),
          items: input.items,
        };
      }
      await tx`update products set temperature_variants=${tx.json(variants)},updated_at=now() where id=${productId}`;
      await audit(
        tx,
        req,
        'product.temperatures_updated',
        'product',
        productId,
        d,
      );
      return { enabled: true, variants };
    });
  });
  app.post('/products/:id/options', async (req) => {
    permission(req, 'catalog.manage');
    feature(req, 'catalog');
    const productId = routeId(req);
    const d = z
      .object({
        name,
        price: money,
        ingredientId: id.nullable().default(null),
        quantity: amount.default(0),
      })
      .parse(req.body);
    if (d.ingredientId && d.quantity <= 0)
      fail(400, 'Jumlah bahan harus lebih besar dari nol.');
    if (d.ingredientId && hasBasicSales(req.user.subscription?.package))
      fail(403, 'Bahan modifier tidak termasuk paket saat ini.');
    return mutate(app.sql, req, async (tx) => {
      if (
        !(
          await tx`select id from products where id=${productId} and organization_id=${req.user.organizationId}`
        ).length
      )
        fail(404, 'Produk tidak ditemukan.');
      if (
        d.ingredientId &&
        !(
          await tx`select id from ingredients where id=${d.ingredientId} and organization_id=${req.user.organizationId} and active`
        ).length
      )
        fail(404, 'Bahan tidak ditemukan.');
      const [r] =
        await tx`insert into product_options (product_id,name,price,ingredient_id,quantity) values (${productId},${d.name},${d.price},${d.ingredientId},${d.quantity}) returning *`;
      await audit(tx, req, 'modifier.created', 'product', productId, d);
      return r;
    });
  });
  app.delete('/options/:id', async (req) => {
    permission(req, 'catalog.manage');
    return mutate(app.sql, req, async (tx) => {
      const [r] =
        await tx`update product_options set active=false where id=${routeId(req)} and product_id in (select id from products where organization_id=${req.user.organizationId}) returning id`;
      if (!r) fail(404, 'Modifier tidak ditemukan.');
      await audit(tx, req, 'modifier.archived', 'modifier', r.id);
      return { ok: true };
    });
  });
  app.get('/inventory', async (req) => {
    permission(req, 'inventory.read');
    feature(req, 'inventory');
    const filters = inventoryFilters.parse(req.query);
    const { view } = filters;
    const [ingredients, history, expiryAlerts] = await Promise.all([
      view === 'history'
        ? []
        : ingredientStock(app.sql, req.user.organizationId, req.user.outletId),
      view === 'stock'
        ? { movements: [], pagination: null }
        : inventoryHistory(
            app.sql,
            req.user.organizationId,
            req.user.outletId,
            filters,
          ),
      view === 'history'
        ? []
        : app.sql`select b.*,i.name,i.base_unit from inventory_batches b join ingredients i on i.id=b.ingredient_id join outlets ot on ot.id=b.outlet_id where b.organization_id=${req.user.organizationId} and b.outlet_id=${req.user.outletId} and b.remaining_quantity>0 and b.expires_at<=(now() at time zone ot.timezone)::date+7 order by b.expires_at,b.created_at limit 100`,
    ]);
    return { ingredients, ...history, expiryAlerts };
  });
  app.post('/inventory/areas', async (req) => {
    permission(req, 'inventory.manage');
    feature(req, 'inventory');
    const data = z
      .object({
        ingredientIds: z.array(id).min(1).max(200),
        preparationArea: z.enum(['unassigned', 'bar', 'kitchen']),
      })
      .parse(req.body);
    const ids = [...new Set(data.ingredientIds)];
    return mutate(app.sql, req, async (tx) => {
      const rows =
        await tx`select id,name,preparation_area from ingredients where organization_id=${req.user.organizationId} and id in ${tx(ids)}`;
      if (rows.length !== ids.length)
        fail(404, 'Sebagian bahan tidak ditemukan atau tidak dapat diakses.');
      await tx`update ingredients set preparation_area=${data.preparationArea},updated_at=now() where organization_id=${req.user.organizationId} and id in ${tx(ids)}`;
      await audit(
        tx,
        req,
        'inventory.areas_updated',
        'organization',
        req.user.organizationId,
        { preparationArea: data.preparationArea, ingredients: rows },
      );
      return { updated: rows.length };
    });
  });
  for (const edit of [false, true])
    app.route({
      method: edit ? 'PUT' : 'POST',
      url: edit ? '/ingredients/:id' : '/ingredients',
      handler: async (req) => {
        permission(req, 'inventory.manage');
        feature(req, 'inventory');
        const d = ingredientSchema.parse(req.body);
        const org = req.user.organizationId;
        return mutate(app.sql, req, async (tx) => {
          const [clock] =
            await tx`select timezone,to_char(now() at time zone timezone,'YYYY-MM-DD') as today from outlets where id=${req.user.outletId}`;
          const receivedDate = d.receivedDate || String(clock!.today);
          if (d.receivedDate && !d.initialQuantity)
            fail(400, 'Isi jumlah stok untuk menyimpan tanggal masuk.');
          if (receivedDate > String(clock!.today))
            fail(400, 'Tanggal masuk tidak boleh setelah hari ini.');
          if (d.expiryDate && d.expiryDate < receivedDate)
            fail(400, 'Kedaluwarsa tidak boleh sebelum tanggal masuk.');
          if (edit) {
            const [old] =
              await tx`select base_unit from ingredients where id=${routeId(req)} and organization_id=${org}`;
            if (!old) fail(404, 'Bahan tidak ditemukan.');
            if (old.base_unit !== d.baseUnit)
              fail(
                400,
                'Satuan dasar bahan yang sudah dibuat tidak dapat diubah.',
              );
          }
          const sku = d.sku || automaticSku(d.name);
          const [r] = edit
            ? await tx`update ingredients set name=${d.name},sku=${sku},unit_cost=${d.unitCost},reorder_point=${d.reorderPoint},preparation_area=coalesce(${d.preparationArea ?? null},preparation_area),active=${d.active},updated_at=now() where id=${routeId(req)} and organization_id=${org} returning *`
            : await tx`insert into ingredients (organization_id,name,sku,base_unit,unit_cost,reorder_point,preparation_area,active) values (${org},${d.name},${sku},${d.baseUnit},${d.unitCost},${d.reorderPoint},${d.preparationArea ?? 'unassigned'},${d.active}) returning *`;
          if (!r) fail(404, 'Bahan tidak ditemukan.');
          if (d.expiryDate && !d.initialQuantity)
            fail(400, 'Isi jumlah stok untuk menyimpan tanggal kedaluwarsa.');
          const tracksExpiry = Boolean(r.requires_expiry || d.expiryDate);
          if (tracksExpiry && d.initialQuantity && !d.expiryDate)
            fail(400, 'Isi tanggal kedaluwarsa untuk stok tambahan bahan ini.');
          if (
            d.expiryDate &&
            d.expiryDate < new Date().toISOString().slice(0, 10)
          )
            fail(400, 'Tanggal kedaluwarsa tidak boleh sudah lewat.');
          if (d.expiryDate && !r.requires_expiry)
            await tx`update ingredients set requires_expiry=true,updated_at=now() where id=${r.id}`;
          if (d.initialQuantity) {
            const [batch] = tracksExpiry
              ? await tx`insert into inventory_batches (organization_id,outlet_id,ingredient_id,lot_code,initial_quantity,remaining_quantity,expires_at,received_at) values (${org},${req.user.outletId},${r.id},${d.lotCode},${d.initialQuantity},${d.initialQuantity},${d.expiryDate},${receivedDate}::date::timestamp at time zone ${clock!.timezone}) returning *`
              : [null];
            await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reason,actor_user_id,occurred_at,received_on) values (${org},${req.user.outletId},${r.id},${batch?.id ?? null},'receiving',${d.initialQuantity},${edit ? 'Stok tambahan melalui edit bahan' : 'Stok awal bahan'},${req.user.sub},now(),${receivedDate})`;
          }
          await audit(
            tx,
            req,
            edit ? 'ingredient.updated' : 'ingredient.created',
            'ingredient',
            r!.id,
            { ...d, sku },
          );
          return r;
        });
      },
    });
  app.post('/inventory/movements', async (req) => {
    permission(req, 'inventory.manage');
    feature(req, 'inventory');
    const d = z
      .object({
        ingredientId: id,
        type: z.enum(['receiving', 'waste', 'adjustment', 'count', 'transfer']),
        quantity: z.coerce.number().finite().min(-100_000_000).max(100_000_000),
        reason: z.string().trim().min(3).max(300),
        destinationOutletId: id.optional(),
        receivedDate: z.union([z.literal(''), z.string().date()]).default(''),
        expiryDate: z.union([z.literal(''), z.string().date()]).default(''),
        lotCode: z.string().trim().max(100).default(''),
      })
      .parse(req.body);
    if (d.type !== 'adjustment' && d.quantity < 0)
      fail(400, 'Jumlah harus positif.');
    return mutate(app.sql, req, async (tx) => {
      const [clock] =
        await tx`select timezone,to_char(now() at time zone timezone,'YYYY-MM-DD') as today from outlets where id=${req.user.outletId}`;
      const receivedDate = d.receivedDate || String(clock!.today);
      if (d.type !== 'receiving' && d.receivedDate)
        fail(400, 'Tanggal masuk hanya diisi saat penerimaan stok.');
      if (d.type === 'receiving' && receivedDate > String(clock!.today))
        fail(400, 'Tanggal masuk tidak boleh setelah hari ini.');
      if (
        ['receiving', 'waste', 'transfer'].includes(d.type) &&
        d.quantity <= 0
      )
        fail(400, 'Jumlah harus lebih besar dari nol.');
      if (d.expiryDate && d.expiryDate < receivedDate)
        fail(400, 'Kedaluwarsa tidak boleh sebelum tanggal masuk.');
      const [ingredient] =
        await tx`select * from ingredients where id=${d.ingredientId} and organization_id=${req.user.organizationId} and active`;
      if (!ingredient) fail(404, 'Bahan tidak ditemukan.');
      if (d.expiryDate && d.type !== 'receiving')
        fail(400, 'Tanggal kedaluwarsa hanya diisi saat penerimaan stok.');
      const tracksExpiry = Boolean(ingredient.requires_expiry || d.expiryDate);
      if (d.expiryDate && !ingredient.requires_expiry)
        await tx`update ingredients set requires_expiry=true,updated_at=now() where id=${ingredient.id}`;
      if (tracksExpiry && d.type === 'waste') {
        const batches =
          await tx`select * from inventory_batches where outlet_id=${req.user.outletId} and ingredient_id=${d.ingredientId} and remaining_quantity>0 order by expires_at,id for update`;
        const available = batches.reduce(
          (total, batch) => total + Number(batch.remaining_quantity),
          0,
        );
        if (available + 0.00001 < d.quantity)
          fail(409, 'Jumlah waste melebihi stok batch yang tersedia.');
        let remaining = d.quantity;
        const movements = [];
        for (const batch of batches) {
          if (remaining <= 0) break;
          const used = Math.min(remaining, Number(batch.remaining_quantity));
          if (!used) continue;
          await tx`update inventory_batches set remaining_quantity=remaining_quantity-${used},updated_at=now() where id=${batch.id}`;
          const [movement] =
            await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reason,actor_user_id,occurred_at) values (${req.user.organizationId},${req.user.outletId},${d.ingredientId},${batch.id},'waste',${-used},${d.reason},${req.user.sub},now()) returning *`;
          movements.push(movement);
          remaining -= used;
        }
        await audit(tx, req, 'inventory.waste', 'movement', movements[0]!.id, {
          ...d,
          batchCount: movements.length,
          delta: -d.quantity,
        });
        return { movements };
      }
      if (tracksExpiry && d.type !== 'receiving')
        fail(
          409,
          'Bahan dengan tanggal kedaluwarsa hanya dapat diterima sebagai batch baru atau dicatat sebagai waste per batch.',
        );
      if (tracksExpiry && !d.expiryDate)
        fail(400, `Isi tanggal kedaluwarsa untuk batch ${ingredient.name}.`);
      if (tracksExpiry && d.expiryDate < String(clock!.today))
        fail(400, 'Tanggal kedaluwarsa tidak boleh sudah lewat.');
      const [balance] =
        await tx`select coalesce(sum(quantity),0) as quantity from inventory_movements where outlet_id=${req.user.outletId} and ingredient_id=${d.ingredientId}`;
      const delta =
        d.type === 'count'
          ? d.quantity - Number(balance!.quantity)
          : ['waste', 'transfer'].includes(d.type)
            ? -d.quantity
            : d.quantity;
      if (Number(balance!.quantity) + delta < 0)
        fail(409, 'Stok tidak mencukupi.');
      if (d.type === 'transfer') {
        if (
          !d.destinationOutletId ||
          d.destinationOutletId === req.user.outletId
        )
          fail(400, 'Pilih outlet tujuan berbeda.');
        if (
          !(
            await tx`select o.id from outlets o join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id) where o.id=${d.destinationOutletId} and o.organization_id=${req.user.organizationId} and m.user_id=${req.user.sub} and m.active and o.active`
          ).length
        )
          fail(403, 'Outlet tujuan tidak dapat diakses.');
      }
      const [batch] = tracksExpiry
        ? await tx`insert into inventory_batches (organization_id,outlet_id,ingredient_id,lot_code,initial_quantity,remaining_quantity,expires_at,received_at) values (${req.user.organizationId},${req.user.outletId},${d.ingredientId},${d.lotCode},${d.quantity},${d.quantity},${d.expiryDate},${receivedDate}::date::timestamp at time zone ${clock!.timezone}) returning *`
        : [null];
      const [r] =
        await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,batch_id,type,quantity,reason,actor_user_id,occurred_at,received_on) values (${req.user.organizationId},${req.user.outletId},${d.ingredientId},${batch?.id ?? null},${d.type === 'transfer' ? 'transfer_out' : d.type},${delta},${d.reason},${req.user.sub},now(),${d.type === 'receiving' ? receivedDate : null}) returning *`;
      if (d.type === 'transfer')
        await tx`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reason,actor_user_id,occurred_at,reference_type,reference_id) values (${req.user.organizationId},${d.destinationOutletId!},${d.ingredientId},'transfer_in',${d.quantity},${d.reason},${req.user.sub},now(),'transfer',${r!.id})`;
      await audit(tx, req, `inventory.${d.type}`, 'movement', r!.id, {
        ...d,
        delta,
      });
      return r;
    });
  });
};
