import { randomUUID, createHash } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import ExcelJS from 'exceljs';
import { hasBasicSales } from '@pos/contracts';
import { z } from 'zod';
import { audit, fail, feature, mutate, permission } from '../core.js';
import { ingredientStock } from '../inventory-stock.js';

const menuColumns = ['SKU', 'Nama menu', 'Kategori', 'Harga', 'Status'];
const stockColumns = [
  'SKU',
  'Nama bahan',
  'Satuan',
  'Area',
  'Harga pokok',
  'Batas minimum',
  'Status',
];
const recipeColumns = ['SKU menu', 'SKU bahan', 'Jumlah'];
const payload = z.object({
  file: z.string().min(1).max(1_400_000),
  revision: z.string().optional(),
});
const clean = (value: unknown) => {
  if (value == null) return '';
  if (typeof value === 'object')
    throw new Error(
      'Gunakan nilai biasa; formula, tautan, dan rich text tidak didukung.',
    );
  return String(value).trim();
};
function skuCell(cell: ExcelJS.Cell) {
  if (typeof cell.value !== 'number') return cell.value;
  if (Number.isSafeInteger(cell.value) && cell.value >= 0) {
    const format = cell.numFmt || 'General';
    if (format === 'General' || format === '@') return String(cell.value);
    if (/^0{1,160}$/.test(format)) return String(cell.value).padStart(format.length, '0');
  }
  // Other Excel number formats cannot reliably identify a product. Report at row validation.
  return cell.value;
}
function readSku(value: unknown) {
  if (typeof value !== 'number') return clean(value);
  throw new Error('Isi SKU sebagai teks agar kode tidak berubah.');
}
const numeric = (value: unknown, label: string, positive = false) => {
  const text = clean(value);
  const n = Number(text);
  if (
    !text ||
    !Number.isFinite(n) ||
    n < 0 ||
    n > 100_000_000 ||
    (positive && n <= 0)
  )
    throw new Error(
      `${label} harus angka ${positive ? 'lebih dari nol' : 'nol atau positif'}, tanpa Rp atau pemisah ribuan.`,
    );
  return n;
};
function rows(sheet: ExcelJS.Worksheet | undefined, headers: string[]) {
  if (!sheet) return [];
  if (sheet.rowCount > 501 || sheet.columnCount > headers.length)
    throw new Error('Maksimal 500 baris per sheet; gunakan kolom template.');
  const titles = headers.map((_, i) => clean(sheet.getRow(1).getCell(i + 1).value).toLowerCase());
  const columns = headers.map(header => titles.indexOf(header.toLowerCase()) + 1);
  if (columns.includes(0))
    throw new Error(
      `Kolom sheet ${sheet.name} harus mengikuti template terbaru.`,
    );
  const result: { line: number; values: unknown[] }[] = [];
  sheet.eachRow((r, line) => {
    if (line > 1) {
      const values = columns.map((column, i) => {
        const cell = r.getCell(column);
        return headers[i]?.startsWith('SKU') ? skuCell(cell) : cell.value;
      });
      if (values.some((v) => v !== null && v !== ''))
        result.push({ line, values });
    }
  });
  return result;
}
function checkZip(buffer: Buffer) {
  if (buffer.length > 1_000_000 || buffer.readUInt32LE(0) !== 0x04034b50)
    throw new Error('Gunakan berkas .xlsx maksimal 1 MB.');
  let total = 0,
    entries = 0;
  for (let i = 0; i <= buffer.length - 46; i++) {
    if (buffer.readUInt32LE(i) !== 0x02014b50) continue;
    total += buffer.readUInt32LE(i + 24);
    entries++;
    if (total > 15_000_000 || entries > 100)
      throw new Error(
        'Isi berkas terlalu besar. Pisahkan impor menjadi beberapa berkas.',
      );
    i +=
      45 +
      buffer.readUInt16LE(i + 28) +
      buffer.readUInt16LE(i + 30) +
      buffer.readUInt16LE(i + 32);
  }
  if (!entries) throw new Error('Struktur berkas Excel tidak valid.');
}
function workbookSheet(
  w: ExcelJS.Workbook,
  title: string,
  headers: string[],
  data: unknown[][],
) {
  const s = w.addWorksheet(title);
  s.addRow(headers);
  for (const row of data) s.addRow(row);
  s.views = [{ state: 'frozen', ySplit: 1 }];
  s.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  s.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF234D39' },
  };
  s.columns.forEach((c, i) => {
    c.width = i === 1 ? 32 : 23;
    if (headers[i]?.startsWith('SKU')) c.numFmt = '@';
  });
  s.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, s.rowCount), column: headers.length },
  };
}
export const dataTransferRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  async function snapshot(sql: any, org: string) {
    const [products, ingredients, categories, recipes, items] =
      await Promise.all([
        sql`select * from products where organization_id=${org} order by id`,
        sql`select * from ingredients where organization_id=${org} order by id`,
        sql`select * from categories where organization_id=${org} order by id`,
        sql`select r.* from recipes r join products p on p.id=r.product_id where p.organization_id=${org} order by r.id`,
        sql`select ri.* from recipe_items ri join recipes r on r.id=ri.recipe_id join products p on p.id=r.product_id where p.organization_id=${org} order by ri.recipe_id,ri.ingredient_id`,
      ]);
    return { products, ingredients, categories, recipes, items };
  }
  for (const kind of ['menu', 'inventory'] as const) {
    const access = (req: any, write = false) => {
      permission(
        req,
        kind === 'menu'
          ? write
            ? 'catalog.manage'
            : 'catalog.read'
          : write
            ? 'inventory.manage'
            : 'inventory.read',
      );
      feature(req, kind === 'menu' ? 'catalog' : 'inventory');
    };
    app.get(`/data-transfer/${kind}/:mode`, async (req, reply) => {
      access(req);
      const { mode } = z
        .object({ mode: z.enum(['template', 'export']) })
        .parse(req.params);
      const s = await snapshot(app.sql, req.user.organizationId);
      const exporting = mode === 'export';
      const w = new ExcelJS.Workbook();
      if (kind === 'menu') {
        workbookSheet(
          w,
          'Menu',
          menuColumns,
          exporting
            ? s.products.map((p: any) => [
                p.sku,
                p.name,
                s.categories.find((c: any) => c.id === p.category_id)?.name ??
                  '',
                Number(p.price),
                p.active ? 'Aktif' : 'Arsip',
              ])
            : [],
        );
        workbookSheet(
          w,
          'Resep',
          recipeColumns,
          exporting && !hasBasicSales(req.user.subscription?.package)
            ? s.items
                .filter((i: any) =>
                  s.recipes.some((r: any) => r.id === i.recipe_id && r.active),
                )
                .map((i: any) => {
                  const r = s.recipes.find((r: any) => r.id === i.recipe_id);
                  return [
                    s.products.find((p: any) => p.id === r.product_id)?.sku,
                    s.ingredients.find((x: any) => x.id === i.ingredient_id)
                      ?.sku,
                    Number(i.quantity) / Number(r.yield_quantity),
                  ];
                })
            : [],
        );
      } else
        workbookSheet(
          w,
          'Bahan',
          stockColumns,
          exporting
            ? s.ingredients.map((i: any) => [
                i.sku,
                i.name,
                i.base_unit,
                i.preparation_area === 'bar'
                  ? 'Bar'
                  : i.preparation_area === 'kitchen'
                    ? 'Dapur'
                    : '',
                Number(i.unit_cost),
                Number(i.reorder_point),
                i.active ? 'Aktif' : 'Arsip',
              ])
            : [],
        );
      if (kind === 'inventory' && exporting) {
        const balances = await ingredientStock(
          app.sql,
          req.user.organizationId,
          req.user.outletId,
        );
        workbookSheet(
          w,
          'Stok (referensi)',
          [
            'SKU',
            'Nama bahan',
            'Stok tercatat',
            'Stok tersedia',
            'Satuan',
            'Tanggal masuk terakhir',
          ],
          balances.map((i: any) => [
            i.sku,
            i.name,
            Number(i.balance),
            Number(i.usable_balance ?? i.balance),
            i.base_unit,
            i.last_received_on ?? '',
          ]),
        );
      }
      const guide = w.addWorksheet('Panduan');
      [
        'Isi sheet utama; hapus baris yang tidak ingin diimpor. Maksimal 500 baris per sheet, ukuran file 1 MB.',
        'SKU yang sama memperbarui data. SKU kosong membuat data baru dengan SKU otomatis. Jangan mengulang SKU atau nama pada data baru.',
        'Gunakan angka biasa tanpa Rp atau titik pemisah ribuan. Desimal memakai format angka Excel.',
        'Status: Aktif atau Arsip. Kategori menu harus sudah dibuat di aplikasi.',
        'Satuan bahan: g, ml, pcs. Area bahan: Bar atau Dapur. Satuan bahan yang sudah ada tidak dapat diganti lewat impor.',
        'Impor bahan hanya memperbarui master bahan, bukan jumlah stok atau tanggal masuk. Gunakan Stok masuk untuk penerimaan bertanggal.',
        'Sheet Resep opsional: SKU menu, SKU bahan yang sudah terdaftar, jumlah per satu porsi (satuan mengikuti bahan). Seluruh resep menu tersebut diganti menjadi versi baru setelah konfirmasi.',
        'Kosongkan sheet Resep untuk mempertahankan resep lama. Foto dan pilihan tambahan tidak diubah melalui impor.',
        'Menu dengan konfigurasi Hot/Ice terpadu tidak dapat diganti resepnya lewat Excel; gunakan editor Hot/Ice.',
      ].forEach((x) => guide.addRow([x]));
      guide.getColumn(1).width = 115;
      guide.eachRow((r) => {
        r.alignment = { wrapText: true };
        r.height = 32;
      });
      const bytes = await w.xlsx.writeBuffer();
      reply
        .header(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        .header(
          'Content-Disposition',
          `attachment; filename="Posmivo-${kind}-${mode}.xlsx"`,
        );
      return reply.send(Buffer.from(bytes));
    });
    for (const commit of [false, true])
      app.post(
        `/data-transfer/${kind}/${commit ? 'import' : 'preview'}`,
        { bodyLimit: 1_500_000 },
        async (req) => {
          access(req, true);
          const body = payload.parse(req.body);
          async function process(sql: any) {
            const s = await snapshot(sql, req.user.organizationId);
            const buffer = Buffer.from(body.file, 'base64');
            const fileHash = createHash('sha256').update(buffer).digest('hex');
            const rev = createHash('sha256').update(JSON.stringify([
              req.user.organizationId, req.user.outletId, kind, fileHash, s,
            ])).digest('hex');
            if (commit && body.revision !== rev)
              fail(
                409,
                'Berkas, outlet, atau data berubah sejak pratinjau. Unggah dan periksa kembali sebelum menyimpan.',
              );
            const errors: string[] = [];
            const plans: any[] = [];
            const recipes: any[] = [];
            const w = new ExcelJS.Workbook();
            try {
              if (buffer.length < 4) throw new Error('Berkas kosong.');
              checkZip(buffer);
              await w.xlsx.load(buffer as any);
            } catch (e) {
              fail(
                400,
                e instanceof Error ? e.message : 'Berkas tidak dapat dibaca.',
              );
            }
            const seen = new Set<string>();
            const seenNames = new Set<string>();
            try {
              const source = rows(
                w.getWorksheet(kind === 'menu' ? 'Menu' : 'Bahan'),
                kind === 'menu' ? menuColumns : stockColumns,
              );
              if (!source.length)
                throw new Error(
                  'Sheet utama kosong atau namanya tidak sesuai template.',
                );
              for (const row of source)
                try {
                  const [skuValue, nameValue, ...v] = row.values;
                  const sku = readSku(skuValue),
                    name = clean(nameValue);
                  if (!name || name.length > 160 || sku.length > 160)
                    throw new Error('Nama wajib diisi, maksimal 160 karakter.');
                  if (sku && seen.has(sku.toLowerCase()))
                    throw new Error('SKU berulang di berkas.');
                  if (sku) seen.add(sku.toLowerCase());
                  const existing = (
                    kind === 'menu' ? s.products : s.ingredients
                  ).find(
                    (p: any) =>
                      sku && p.sku.toLowerCase() === sku.toLowerCase(),
                  );
                  if (
                    !existing &&
                    ((kind === 'menu' ? s.products : s.ingredients).some(
                      (p: any) => p.name.toLowerCase() === name.toLowerCase(),
                    ) ||
                      seenNames.has(name.toLowerCase()))
                  )
                    throw new Error(
                      'Nama sudah ada. Isi SKU yang benar untuk memperbarui data.',
                    );
                  seenNames.add(name.toLowerCase());
                  const status = clean(v[kind === 'menu' ? 2 : 4]);
                  if (!['Aktif', 'Arsip'].includes(status))
                    throw new Error('Status harus Aktif atau Arsip.');
                  const p: any = {
                    id: existing?.id ?? randomUUID(),
                    sku:
                      existing?.sku ||
                      sku ||
                      `IMP-${createHash('sha256').update(`${rev}:${row.line}`).digest('hex').slice(0, 16).toUpperCase()}`,
                    name,
                    active: status === 'Aktif',
                    action: existing ? 'Perbarui' : 'Tambah',
                    line: row.line,
                  };
                  if (kind === 'menu') {
                    const category = clean(v[0]);
                    const cat = s.categories.find(
                      (c: any) =>
                        c.name.toLowerCase() === category.toLowerCase(),
                    );
                    if (category && !cat)
                      throw new Error(
                        `Kategori "${category}" belum ada. Buat kategori dahulu.`,
                      );
                    p.categoryId = cat?.id ?? null;
                    p.price = numeric(v[1], 'Harga');
                    p.previousPrice = existing ? Number(existing.price) : null;
                    if (!Number.isInteger(p.price)) throw new Error('Harga harus dalam rupiah bulat.');
                  } else {
                    p.unit = clean(v[0]);
                    if (!['g', 'ml', 'pcs'].includes(p.unit))
                      throw new Error('Satuan harus g, ml, atau pcs.');
                    if (existing && existing.base_unit !== p.unit)
                      throw new Error(
                        'Satuan bahan existing tidak boleh diganti melalui impor.',
                      );
                    const area = clean(v[1]).toLowerCase();
                    if (!['bar', 'dapur'].includes(area))
                      throw new Error('Area harus Bar atau Dapur.');
                    p.area = area === 'bar' ? 'bar' : 'kitchen';
                    p.cost = numeric(v[2], 'Harga pokok');
                    p.minimum = numeric(v[3], 'Batas minimum');
                  }
                  plans.push(p);
                } catch (e) {
                  errors.push(`Baris ${row.line}: ${(e as Error).message}`);
                }
              if (kind === 'menu') {
                const recipeMap = new Map<string, any>();
                for (const row of rows(w.getWorksheet('Resep'), recipeColumns))
                  try {
                    const sku = readSku(row.values[0]);
                    const p =
                      plans.find((p) => p.sku === sku) ??
                      s.products.find((p: any) => p.sku === sku);
                    if (!p) throw new Error('SKU menu tidak ditemukan.');
                    if (
                      s.products.find((x: any) => x.id === p.id)
                        ?.temperature_variants
                    )
                      throw new Error('Gunakan editor Hot/Ice untuk menu ini.');
                    const ingredientSku = readSku(row.values[1]);
                    const ingredient = s.ingredients.find(
                      (i: any) => i.sku === ingredientSku && i.active,
                    );
                    if (!ingredient)
                      throw new Error(
                        'SKU bahan tidak ditemukan atau bahan diarsipkan.',
                      );
                    const group = recipeMap.get(p.id) ?? {
                      productId: p.id,
                      name: p.name,
                      items: [],
                    };
                    if (group.items.some((i: any) => i.id === ingredient.id))
                      throw new Error('Bahan berulang untuk menu yang sama.');
                    if (group.items.length >= 50)
                      throw new Error('Maksimal 50 bahan per resep.');
                    group.items.push({
                      id: ingredient.id,
                      quantity: numeric(row.values[2], 'Jumlah', true),
                    });
                    recipeMap.set(p.id, group);
                  } catch (e) {
                    errors.push(
                      `Resep baris ${row.line}: ${(e as Error).message}`,
                    );
                  }
                recipes.push(...recipeMap.values());
                if (recipes.length) feature(req, 'recipes');
              }
            } catch (e) {
              errors.push((e as Error).message);
            }
             if (kind === 'menu' && req.user.subscription?.package === 'free') {
               const active = new Set(s.products.filter((product: { active: boolean }) => product.active).map((product: { id: string }) => product.id));
               for (const plan of plans) {
                 if (plan.active) active.add(plan.id);
                 else active.delete(plan.id);
               }
               if (active.size > 50) errors.push('Paket Free mendukung maksimal 50 produk aktif.');
             }
            if (!commit) {
              const [destination] = await sql`select o.id as "outletId", o.name as "outletName", g.name as "organizationName"
                from outlets o join organizations g on g.id=o.organization_id
                where o.id=${req.user.outletId} and g.id=${req.user.organizationId}`;
              return {
                destination,
                revision: rev,
                rows: plans.map((p) => ({
                  name: p.name,
                  sku: p.sku,
                  action: p.action,
                  line: p.line,
                  ...(kind === 'menu' && { previousPrice: p.previousPrice, price: p.price }),
                  detail:
                    kind === 'menu'
                      ? `${s.categories.find((c: any) => c.id === p.categoryId)?.name ?? 'Tanpa kategori'} · ${p.previousPrice != null && p.previousPrice !== p.price ? `Rp ${p.previousPrice.toLocaleString('id-ID')} menjadi ` : ''}Rp ${p.price.toLocaleString('id-ID')} · ${p.active ? 'Aktif' : 'Arsip'}`
                      : `${p.unit} · ${p.area === 'bar' ? 'Bar' : 'Dapur'} · Harga pokok Rp ${p.cost.toLocaleString('id-ID')} · Minimum ${p.minimum} · ${p.active ? 'Aktif' : 'Arsip'}`,
                })),
                recipes: recipes.map((p) => ({
                  name: p.name,
                  ingredients: p.items.map((i: any) => ({
                    name: s.ingredients.find((x: any) => x.id === i.id)?.name,
                    quantity: i.quantity,
                    unit: s.ingredients.find((x: any) => x.id === i.id)
                      ?.base_unit,
                  })),
                })),
                errors,
                added: plans.filter((p) => p.action === 'Tambah').length,
                updated: plans.filter((p) => p.action === 'Perbarui').length,
               };
            }
            if (errors.length) fail(400, errors.slice(0, 10).join('\n'));
            for (const p of plans) {
              if (kind === 'menu') {
                if (p.action === 'Tambah')
                  await sql`insert into products(id,organization_id,sku,name,category_id,price,active) values (${p.id},${req.user.organizationId},${p.sku},${p.name},${p.categoryId},${p.price},${p.active})`;
                else
                  await sql`update products set name=${p.name},category_id=${p.categoryId},price=${p.price},active=${p.active},updated_at=now() where id=${p.id} and organization_id=${req.user.organizationId}`;
              } else {
                if (p.action === 'Tambah')
                  await sql`insert into ingredients(id,organization_id,sku,name,base_unit,preparation_area,unit_cost,reorder_point,active) values (${p.id},${req.user.organizationId},${p.sku},${p.name},${p.unit},${p.area},${p.cost},${p.minimum},${p.active})`;
                else
                  await sql`update ingredients set name=${p.name},preparation_area=${p.area},unit_cost=${p.cost},reorder_point=${p.minimum},active=${p.active},updated_at=now() where id=${p.id} and organization_id=${req.user.organizationId}`;
              }
            }
            for (const r of recipes) {
              const [v] =
                await sql`select coalesce(max(version),0)+1 as next from recipes where product_id=${r.productId}`;
              await sql`update recipes set active=false where product_id=${r.productId}`;
              const [created] =
                await sql`insert into recipes(product_id,version) values (${r.productId},${v.next}) returning id`;
              for (const i of r.items)
                await sql`insert into recipe_items(recipe_id,ingredient_id,quantity) values (${created.id},${i.id},${i.quantity})`;
            }
            await audit(
              sql,
              req,
              `${kind}.excel_imported`,
              kind === 'menu' ? 'catalog' : 'inventory',
              req.user.organizationId,
              {
                count: plans.length,
                recipes: recipes.length,
                skus: plans.map((p) => p.sku),
              },
            );
            return { imported: plans.length, recipes: recipes.length };
          }
          return commit ? mutate(app.sql, req, process) : process(app.sql);
        },
      );
  }
};
