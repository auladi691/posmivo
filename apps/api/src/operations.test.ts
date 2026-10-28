import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { buildApp } from './factory.js';

const adminUrl = process.env.TEST_DATABASE_URL;
describe.skipIf(!adminUrl)('live PostgreSQL operations', () => {
  const testName = `pos_test_${randomUUID().replaceAll('-', '')}`;
  let admin: ReturnType<typeof createDatabase>,
    db: ReturnType<typeof createDatabase>,
    app: Awaited<ReturnType<typeof buildApp>>;
  let owner = '',
    cashier = '',
    ingredient = '',
    perishableIngredient = '',
    product = '',
    perishableProduct = '',
    outlet = '',
    shift = '',
    sale = '',
    staffMembership = '';
  const device = randomUUID();
  async function call(
    method: string,
    url: string,
    body?: unknown,
    token = owner,
    key = randomUUID(),
  ) {
    return app.inject({
      method: method as 'GET',
      url: `/v1${url}`,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        'idempotency-key': key,
      },
      payload: body as Record<string, unknown> | undefined,
    });
  }
  beforeAll(async () => {
    admin = createDatabase(adminUrl!);
    await admin.client`create database ${admin.client(testName)}`;
    const url = new URL(adminUrl!);
    url.pathname = `/${testName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../../packages/database/drizzle', import.meta.url),
      ),
    });
    app = await buildApp({
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      API_PORT: 4000,
      DATABASE_URL: url.toString(),
      JWT_SECRET: 'test-only-012345678901234567890123456789',
      WEB_ORIGIN: 'http://localhost:3000',
    });
  }, 30000);
  afterAll(async () => {
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(testName)}`;
      await admin.close();
    }
  }, 30000);
  it('bootstraps once and stores revocable authenticated scope', async () => {
    const response = await call(
      'POST',
      '/auth/setup',
      {
        businessName: 'Test Kedai',
        outletName: 'Jakarta',
        displayName: 'Owner',
        email: 'owner@example.test',
        password: 'testing-pass-2026',
      },
      '',
    );
    expect(response.statusCode, response.body).toBe(200);
    owner = response.json().accessToken;
    const me = await call('GET', '/auth/me');
    expect(me.statusCode, me.body).toBe(200);
    outlet = me.json().user.outletId;
    expect(
      (
        await call(
          'POST',
          '/auth/setup',
          {
            businessName: 'Other',
            outletName: 'Other',
            displayName: 'Other',
            email: 'other@example.test',
            password: 'testing-pass-2026',
          },
          '',
        )
      ).statusCode,
    ).toBe(409);
    expect((await call('GET', '/inventory', undefined, '')).statusCode).toBe(
      401,
    );
  });
  it('creates ingredients, products, immutable recipes and initial stock', async () => {
    let r = await call('POST', '/ingredients', {
      name: 'Beans',
      sku: 'BEAN',
      baseUnit: 'g',
      unitCost: 100,
      reorderPoint: 20,
    });
    expect(r.statusCode, r.body).toBe(200);
    ingredient = r.json().id;
    r = await call('POST', '/ingredients', {
      name: 'Milk',
      sku: 'MILK',
      baseUnit: 'ml',
      unitCost: 20,
      reorderPoint: 50,
      initialQuantity: 10,
      expiryDate: '2099-03-01',
      lotCode: 'MILK-INITIAL',
    });
    expect(r.statusCode, r.body).toBe(200);
    perishableIngredient = r.json().id;
    r = await call('POST', '/products', {
      name: 'Espresso',
      sku: 'ESP',
      price: 20000,
      imageUrl: 'https://images.example.test/espresso.jpg',
    });
    expect(r.statusCode, r.body).toBe(200);
    product = r.json().id;
    r = await call('POST', '/products', {
      name: 'Latte',
      price: 25000,
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().sku).toMatch(/^LATTE-[A-F0-9]{6}$/);
    perishableProduct = r.json().id;
    expect((await call('GET', '/catalog')).json().products[0].image_url).toBe(
      'https://images.example.test/espresso.jpg',
    );
    r = await call('PUT', `/products/${product}/recipe`, {
      items: [{ ingredientId: ingredient, quantity: 18 }],
    });
    expect(r.statusCode, r.body).toBe(200);
    r = await call('PUT', `/products/${perishableProduct}/recipe`, {
      items: [{ ingredientId: perishableIngredient, quantity: 100 }],
    });
    expect(r.statusCode, r.body).toBe(200);
    r = await call('POST', '/inventory/movements', {
      ingredientId: ingredient,
      type: 'receiving',
      quantity: 100,
      reason: 'Initial receipt',
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(100);
  });
  it('validates negative prices and duplicate recipe ingredients', async () => {
    expect(
      (
        await call('POST', '/products', {
          name: 'Invalid',
          sku: 'BAD',
          price: -1,
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('PUT', `/products/${product}/recipe`, {
          items: [
            { ingredientId: ingredient, quantity: 18 },
            { ingredientId: ingredient, quantity: 2 },
          ],
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await call('PUT', `/products/${product}/recipe`, { items: [] }))
        .statusCode,
    ).toBe(400);
    const unlinked = await call('POST', '/products', {
      name: 'Menu tanpa resep',
      sku: 'NO-RECIPE',
      price: 18000,
    });
    expect(unlinked.statusCode, unlinked.body).toBe(200);
    expect(
      (await call('GET', '/catalog?sellable=true'))
        .json()
        .products.map((p: { id: string }) => p.id),
    ).not.toContain(unlinked.json().id);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId: unlinked.json().id, quantity: 1 }],
        })
      ).statusCode,
    ).toBe(409);
    const tempCat = await call('POST', '/categories', { name: 'Seasonal' });
    expect(tempCat.statusCode, tempCat.body).toBe(200);
    const renamedCat = await call('PUT', `/categories/${tempCat.json().id}`, {
      name: 'Seasonal Menu',
    });
    expect(renamedCat.statusCode, renamedCat.body).toBe(200);
    expect(renamedCat.json().name).toBe('Seasonal Menu');
    const tempProd = await call('POST', '/products', {
      name: 'Menu Sementara',
      price: 15000,
      categoryId: tempCat.json().id,
    });
    expect(tempProd.statusCode, tempProd.body).toBe(200);
    const delCat = await call('DELETE', `/categories/${tempCat.json().id}`, {});
    expect(delCat.statusCode, delCat.body).toBe(200);
    const delProd = await call('DELETE', `/products/${tempProd.json().id}`, {});
    expect(delProd.statusCode, delProd.body).toBe(200);
    expect(
      (await call('GET', '/catalog'))
        .json()
        .products.map((p: { id: string }) => p.id),
    ).not.toContain(tempProd.json().id);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId: product, quantity: 1 }],
          orderType: 'dine_in',
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId: product, quantity: 1 }],
          orderType: 'dine_in',
          tableNumber: '12',
        })
      ).statusCode,
    ).toBe(200);
  });
  it('requires active shift and rejects underpaid cash without touching stock', async () => {
    await call('POST', '/devices', {
      id: device,
      name: 'Test register',
      platform: 'web',
    });
    const payload = {
      items: [{ productId: product, quantity: 1 }],
      transactionId: randomUUID(),
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      tendered: 20000,
      expectedTotal: 20000,
    };
    expect((await call('POST', '/sales', payload)).statusCode).toBe(409);
    const r = await call('POST', '/shifts', { openingCash: 100000 });
    expect(r.statusCode, r.body).toBe(200);
    shift = r.json().id;
    expect(
      (await call('POST', '/sales', { ...payload, tendered: 1 })).statusCode,
    ).toBe(400);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(100);
  });
  it('validates per-item notes and keeps old clients compatible', async () => {
    const rejected = await call('POST', '/sales/quote', {
      items: [{ productId: product, quantity: 1, note: 'a'.repeat(301) }],
    });
    expect(rejected.statusCode).toBe(400);
    const original = await call('POST', '/sales/quote', {
      items: [{ productId: product, quantity: 1 }],
    });
    expect(original.statusCode, original.body).toBe(200);
    expect(original.json().lines[0].note).toBe('');
    const noted = await call('POST', '/sales/quote', {
      items: [{ productId: product, quantity: 1, note: '  Tanpa gula  ' }],
    });
    expect(noted.json().lines[0].note).toBe('Tanpa gula');
    expect(noted.json().grandTotal).toBe(original.json().grandTotal);
  });
  it('commits payment, COGS and consumption exactly once under concurrent retries', async () => {
    sale = randomUUID();
    const key = randomUUID();
    const body = {
      items: [{ productId: product, quantity: 2, note: '  Tanpa gula  ' }],
      transactionId: sale,
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      orderType: 'dine_in',
      tableNumber: '12',
      customerName: 'Rina',
      tendered: 50000,
      expectedTotal: 40000,
    };
    const results = await Promise.all([
      call('POST', '/sales', body, owner, key),
      call('POST', '/sales', body, owner, key),
    ]);
    for (const r of results) expect(r.statusCode, r.body).toBe(200);
    expect(results[0]!.json()).toEqual(results[1]!.json());
    expect(results[0]!.json().change).toBe(10000);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(64);
    const detail = await call('GET', `/sales/${sale}`);
    expect(Number(detail.json().order.cost_total)).toBe(3600);
    expect(detail.json().order.table_number).toBe('12');
    expect(detail.json().order.customer_name).toBe('Rina');
    expect(detail.json().items[0].note).toBe('Tanpa gula');
    expect(
      (await call('GET', `/sales/${sale}/receipt`)).json().items[0].note,
    ).toBe('Tanpa gula');
    expect(detail.json().payments).toHaveLength(1);
    expect(detail.json().materialStatus).toBe('consumed');
    expect(detail.json().materials).toMatchObject([
      { ingredient_id: ingredient, base_unit: 'g' },
    ]);
    expect(Number(detail.json().materials[0].quantity)).toBe(36);
    const saleMovement = (await call('GET', '/inventory'))
      .json()
      .movements.find((movement: { type: string }) => movement.type === 'sale');
    expect(saleMovement).toMatchObject({
      name: 'Beans',
      order_number: detail.json().order.order_number,
      menu_names: 'Espresso',
    });
    expect(Number(saleMovement.balance_after)).toBe(64);
    expect(Number(saleMovement.balance_before)).toBe(100);
    expect(
      (await call('POST', '/sales', { ...body, tendered: 60000 }, owner, key))
        .statusCode,
    ).toBe(409);
  });
  it('blocks sales that can only use expired perishable batches', async () => {
    expect(
      (
        await call('POST', '/inventory/movements', {
          ingredientId: perishableIngredient,
          type: 'receiving',
          quantity: 100,
          reason: 'Milk delivery',
          expiryDate: '2099-01-01',
          lotCode: 'MILK-TEST',
        })
      ).statusCode,
    ).toBe(200);
    await db.client`update inventory_batches set expires_at=current_date-1 where ingredient_id=${perishableIngredient}`;
    expect(
      (
        await call('POST', '/sales', {
          items: [{ productId: perishableProduct, quantity: 1 }],
          transactionId: randomUUID(),
          deviceId: device,
          createdAt: new Date().toISOString(),
          method: 'cash',
          tendered: 25000,
          expectedTotal: 25000,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (
        await call('POST', '/inventory/movements', {
          ingredientId: perishableIngredient,
          type: 'receiving',
          quantity: 100,
          reason: 'Fresh milk delivery',
          expiryDate: '2099-02-01',
          lotCode: 'MILK-FRESH',
        })
      ).statusCode,
    ).toBe(200);
    const paid = await call('POST', '/sales', {
      items: [{ productId: perishableProduct, quantity: 1 }],
      transactionId: randomUUID(),
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      tendered: 30000,
      expectedTotal: 25000,
    });
    expect(paid.statusCode, paid.body).toBe(200);
    const milkSale = (await call('GET', '/inventory'))
      .json()
      .movements.find(
        (movement: { type: string; ingredient_id: string }) =>
          movement.type === 'sale' &&
          movement.ingredient_id === perishableIngredient,
      );
    expect(milkSale.lot_code).toBe('MILK-FRESH');
    expect(
      (
        await call('POST', '/inventory/movements', {
          ingredientId: perishableIngredient,
          type: 'waste',
          quantity: 110,
          reason: 'Expired milk disposal',
        })
      ).statusCode,
    ).toBe(200);
    const milkWaste = (await call('GET', '/inventory'))
      .json()
      .movements.filter(
        (movement: { type: string; ingredient_id: string }) =>
          movement.type === 'waste' &&
          movement.ingredient_id === perishableIngredient,
      );
    expect(
      milkWaste.map((movement: { lot_code: string }) => movement.lot_code),
    ).toContain('MILK-TEST');
  });
  it('rejects overselling and price changes without partial writes', async () => {
    const base = {
      transactionId: randomUUID(),
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      tendered: 100000,
      items: [{ productId: product, quantity: 4 }],
      expectedTotal: 80000,
    };
    expect((await call('POST', '/sales', base)).statusCode).toBe(409);
    expect(
      (
        await call('POST', '/sales', {
          ...base,
          items: [{ productId: product, quantity: 1 }],
          expectedTotal: 1,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(64);
  });
  it('enforces role access and changes feature flags without re-login', async () => {
    let r = await call('POST', '/team', {
      displayName: 'Cashier',
      email: 'cashier@example.test',
      password: 'testing-pass-2026',
      role: 'cashier',
      outletId: outlet,
    });
    expect(r.statusCode, r.body).toBe(200);
    staffMembership = r.json().id;
    r = await call(
      'POST',
      '/auth/login',
      { email: 'cashier@example.test', password: 'testing-pass-2026' },
      '',
    );
    cashier = r.json().accessToken;
    const cashierContext = (
      await call('GET', '/auth/me', undefined, cashier)
    ).json();
    expect(cashierContext.user.permissions).toEqual(
      expect.arrayContaining([
        'catalog.read',
        'inventory.read',
        'sales.create',
        'sales.discount',
      ]),
    );
    expect(cashierContext.user.permissions).not.toEqual(
      expect.arrayContaining([
        'catalog.manage',
        'inventory.manage',
        'sales.void',
        'sales.refund',
        'reports.read',
        'settings.manage',
        'users.manage',
      ]),
    );
    const discountedQuote = await call(
      'POST',
      '/sales/quote',
      {
        items: [{ productId: product, quantity: 1 }],
        discount: 1000,
        discountLabel: 'Diskon kasir',
        discountType: 'fixed',
        discountValue: 1000,
      },
      cashier,
    );
    expect(discountedQuote.statusCode, discountedQuote.body).toBe(200);
    expect(discountedQuote.json().discountTotal).toBe(1000);
    expect(
      (await call('GET', '/settings', undefined, cashier)).statusCode,
    ).toBe(403);
    expect(
      (
        await call(
          'POST',
          `/sales/${sale}/reverse`,
          { type: 'refund', reason: 'Test refund', restock: true },
          cashier,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (await call('DELETE', `/team/${staffMembership}`, undefined, cashier))
        .statusCode,
    ).toBe(403);
    expect(
      (
        await call('PUT', '/features', {
          key: 'inventory',
          enabled: false,
          outletId: outlet,
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (await call('GET', '/inventory', undefined, cashier)).statusCode,
    ).toBe(403);
    expect(
      (
        await call('PUT', '/features', {
          key: 'inventory',
          enabled: true,
          outletId: outlet,
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (await call('GET', '/inventory', undefined, cashier)).statusCode,
    ).toBe(200);
  });
  it('persists settings, exposes branding to the session, and rejects invalid or unauthorized updates', async () => {
    const original = (await call('GET', '/settings')).json().settings;
    const draft = {
      ...original,
      name: 'Settings Test Coffee',
      address: 'Alamat uji',
      mapsUrl: 'https://maps.google.com/',
      logoUrl: 'https://example.test/logo.png',
      accentColor: '#2d71f8',
      receiptFooter: 'Terima kasih dari tes',
      taxPercent: 11,
      servicePercent: 5,
      qrisImageUrl: 'https://example.test/qris.png',
      allowNegativeStock: false,
      tableCount: 50,
      discountPresets: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          label: 'Opening',
          type: 'percent',
          value: 10,
        },
      ],
    };
    try {
      const saved = await call('PUT', '/settings', draft);
      expect(saved.statusCode, saved.body).toBe(200);
      expect((await call('GET', '/settings')).json().settings).toEqual(draft);
      const dataUrlDraft = {
        ...draft,
        qrisImageUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      };
      const savedDataUrl = await call('PUT', '/settings', dataUrlDraft);
      expect(savedDataUrl.statusCode, savedDataUrl.body).toBe(200);
      expect(
        (await call('GET', '/settings')).json().settings.qrisImageUrl,
      ).toBe(dataUrlDraft.qrisImageUrl);
      // Restore draft with url
      await call('PUT', '/settings', draft);
      const qrisEnabled = await call('PUT', '/features', {
        key: 'payments.qris_static',
        enabled: true,
      });
      expect(qrisEnabled.statusCode, qrisEnabled.body).toBe(200);
      const blockedQrisRemoval = await call('PUT', '/settings', {
        ...draft,
        qrisImageUrl: '',
      });
      expect(blockedQrisRemoval.statusCode, blockedQrisRemoval.body).toBe(409);
      expect(blockedQrisRemoval.json().message).toContain(
        'Nonaktifkan QRIS statis',
      );
      const qrisDisabled = await call('PUT', '/features', {
        key: 'payments.qris_static',
        enabled: false,
      });
      expect(qrisDisabled.statusCode, qrisDisabled.body).toBe(200);
      const context = (await call('GET', '/auth/me')).json();
      expect(context.organization.name).toBe(draft.name);
      expect(context.organization.settings.logoUrl).toBe(draft.logoUrl);
      expect(context.organization.settings.qrisLabel).toBe(draft.qrisLabel);
      for (const invalid of [
        { taxPercent: 31 },
        { servicePercent: -1 },
        { logoUrl: 'http://example.test/logo.png' },
        { logoUrl: '/images/not-shipped.png' },
        { mapsUrl: 'javascript:alert(1)' },
        { qrisImageUrl: 'javascript:alert(1)' },
        { qrisImageUrl: 'data:image/svg+xml;base64,PHN2Zz4=' },
        { qrisImageUrl: 'http://example.test/qris.png' },
        { accentColor: 'red' },
      ]) {
        const rejected = await call('PUT', '/settings', {
          ...draft,
          ...invalid,
        });
        expect(rejected.statusCode, rejected.body).toBe(400);
      }
      expect((await call('PUT', '/settings', draft, cashier)).statusCode).toBe(
        403,
      );
      expect((await call('GET', '/settings')).json().settings).toEqual(draft);
      const cleared = await call('PUT', '/settings', {
        ...draft,
        logoUrl: '',
        qrisImageUrl: '',
      });
      expect(cleared.statusCode, cleared.body).toBe(200);
      expect((await call('GET', '/settings')).json().settings.logoUrl).toBe('');
      const builtin = await call('PUT', '/settings', {
        ...draft,
        logoUrl: '/images/halmit-logo.png',
      });
      expect(builtin.statusCode, builtin.body).toBe(200);
      expect(
        (await call('GET', '/auth/setup', undefined, '')).json().organization
          .mapsUrl,
      ).toBe(draft.mapsUrl);
      const events = (await call('GET', '/audit')).json().events;
      expect(
        events.some(
          (event: { action: string }) => event.action === 'settings.updated',
        ),
      ).toBe(true);
    } finally {
      await call('PUT', '/settings', original);
    }
  });
  it('renames only a tenant-owned outlet with owner permission and retains its code', async () => {
    const original = (await call('GET', '/auth/me'))
      .json()
      .outlets.find((o: { id: string }) => o.id === outlet);
    try {
      expect(
        (await call('PUT', `/outlets/${outlet}`, { name: 'Changed' }, cashier))
          .statusCode,
      ).toBe(403);
      expect(
        (await call('PUT', `/outlets/${randomUUID()}`, { name: 'Changed' }))
          .statusCode,
      ).toBe(404);
      expect(
        (await call('PUT', `/outlets/${outlet}`, { name: ' ' })).statusCode,
      ).toBe(400);
      const renamed = await call('PUT', `/outlets/${outlet}`, {
        name: 'Halmit test outlet',
      });
      expect(renamed.statusCode, renamed.body).toBe(200);
      expect(renamed.json().code).toBe(original.code);
      expect(renamed.json().name).toBe('Halmit test outlet');
    } finally {
      await call('PUT', `/outlets/${outlet}`, { name: original.name });
    }
  });
  it('rejects unavailable integrations, foreign feature scopes, and disabling an open shift', async () => {
    const settings = (await call('GET', '/settings')).json().settings;
    expect(settings.qrisImageUrl).toBe('');
    const staticQris = await call('PUT', '/features', {
      key: 'payments.qris_static',
      enabled: true,
    });
    expect(staticQris.statusCode, staticQris.body).toBe(409);
    expect(staticQris.json().message).toContain('gambar QRIS resmi');
    for (const key of ['payments.qris_dynamic', 'offline_sales']) {
      const result = await call('PUT', '/features', { key, enabled: true });
      expect(result.statusCode, result.body).toBe(409);
    }
    expect(
      (
        await call('PUT', '/features', {
          key: 'reports',
          enabled: false,
          outletId: randomUUID(),
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (await call('PUT', '/features', { key: 'shifts', enabled: false }))
        .statusCode,
    ).toBe(409);
    expect(
      (
        await call(
          'PUT',
          '/features',
          { key: 'reports', enabled: false },
          cashier,
        )
      ).statusCode,
    ).toBe(403);
  });
  it('revokes existing sessions when access is removed', async () => {
    expect(
      (
        await call('PUT', `/team/${staffMembership}`, {
          active: false,
          role: 'cashier',
        })
      ).statusCode,
    ).toBe(200);
    expect((await call('GET', '/auth/me', undefined, cashier)).statusCode).toBe(
      401,
    );
  });
  it('allows an owner to remove a former member while retaining its audit trail', async () => {
    const r = await call('DELETE', `/team/${staffMembership}`);
    expect(r.statusCode, r.body).toBe(200);
    expect(
      (await call('GET', '/team'))
        .json()
        .users.some((member: { id: string }) => member.id === staffMembership),
    ).toBe(false);
    expect(
      (await call('GET', '/audit'))
        .json()
        .events.some(
          (event: { action: string }) => event.action === 'member.deleted',
        ),
    ).toBe(true);
  });
  it('isolates outlet data and denies foreign product references', async () => {
    const [foreign] =
      await db.client`insert into organizations (name,slug) values ('Foreign','foreign') returning id`;
    const [other] =
      await db.client`insert into ingredients (organization_id,sku,name,base_unit) values (${foreign!.id},'FOREIGN','Foreign','g') returning id`;
    expect(
      (
        await call('PUT', `/products/${product}/recipe`, {
          items: [{ ingredientId: other!.id, quantity: 1 }],
        })
      ).statusCode,
    ).toBe(404);
    const r = await call('POST', '/outlets', { name: 'Bandung', code: 'BDG' });
    expect(r.statusCode, r.body).toBe(200);
    const switched = await call('POST', '/auth/switch', {
      outletId: r.json().id,
    });
    owner = switched.json().accessToken;
    expect((await call('GET', `/sales/${sale}`)).statusCode).toBe(404);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(0);
    const back = await call('POST', '/auth/switch', { outletId: outlet });
    owner = back.json().accessToken;
  });
  it('produces CSV and XLSX with verified totals', async () => {
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
    }).format(new Date());
    const query = `/reports?from=${today}&to=${today}`;
    const r = await call('GET', query);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().totals.revenue).toBe(65000);
    const csv = await call('GET', query + '&format=csv');
    expect(csv.statusCode).toBe(200);
    expect(csv.body).toContain('order_number');
    const xlsx = await call('GET', query + '&format=xlsx');
    expect(xlsx.statusCode, xlsx.body).toBe(200);
    expect(xlsx.rawPayload.subarray(0, 2).toString()).toBe('PK');
    const dashboard = await call('GET', '/dashboard');
    expect(dashboard.statusCode, dashboard.body).toBe(200);
    expect(Number(dashboard.json().sales.net_sales)).toBe(65000);
    expect(dashboard.json().trend).toHaveLength(2);
    expect(dashboard.json().topProducts.length).toBeGreaterThan(0);
    expect(
      dashboard
        .json()
        .topProducts.every(
          (product: { quantity: string }) => Number(product.quantity) > 0,
        ),
    ).toBe(true);
    expect(Number(dashboard.json().trend.at(-1).revenue)).toBe(
      Number(dashboard.json().sales.revenue),
    );
    const weeklyDashboard = await call('GET', '/dashboard?days=7');
    expect(weeklyDashboard.statusCode, weeklyDashboard.body).toBe(200);
    expect(weeklyDashboard.json().trend).toHaveLength(14);
    expect((await call('GET', '/dashboard?days=365')).statusCode).toBe(400);
    expect(dashboard.json().menuReadiness).toMatchObject({
      active: 3,
      drafts: 1,
      ready: 2,
    });
    expect(dashboard.json().openShifts).toHaveLength(1);
  });
  it('restores stock only once on a full refund', async () => {
    const r = await call('POST', `/sales/${sale}/reverse`, {
      type: 'refund',
      reason: 'Customer returned',
      restock: true,
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(
      (
        await call('POST', `/sales/${sale}/reverse`, {
          type: 'refund',
          reason: 'Customer returned',
          restock: true,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(100);
  });
  it('keeps one unpaid tab per table, supports additions, and consumes stock only when paid', async () => {
    const first = await call('POST', '/table-orders', {
      items: [{ productId: product, quantity: 1, note: 'Tanpa gula' }],
      deviceId: device,
      tableNumber: 'A-7',
      guestCount: 2,
      note: 'First round',
    });
    expect(first.statusCode, first.body).toBe(200);
    expect(first.json().status).toBe('open');
    expect(first.json().ticketItemIds).toHaveLength(1);
    const second = await call('POST', '/table-orders', {
      items: [{ productId: product, quantity: 1, note: 'Gula terpisah' }],
      deviceId: device,
      tableNumber: 'A-7',
      guestCount: 3,
      note: 'One more guest',
    });
    expect(second.statusCode, second.body).toBe(200);
    expect(second.json().id).toBe(first.json().id);
    expect(second.json().guest_count).toBe(3);
    expect(second.json().ticketItemIds).toHaveLength(1);
    expect(second.json().ticketItemIds[0]).not.toBe(
      first.json().ticketItemIds[0],
    );
    const unpaidDetail = await call('GET', `/sales/${first.json().id}`);
    expect(unpaidDetail.json().materialStatus).toBe('planned');
    expect(
      unpaidDetail.json().items.map((item: { note: string }) => item.note),
    ).toEqual(expect.arrayContaining(['Tanpa gula', 'Gula terpisah']));
    expect(
      unpaidDetail
        .json()
        .items.map((item: { id: string }) => item.id)
        .sort(),
    ).toEqual(
      [...first.json().ticketItemIds, ...second.json().ticketItemIds].sort(),
    );
    expect(unpaidDetail.json().materials).toMatchObject([
      { ingredient_id: ingredient, base_unit: 'g' },
    ]);
    expect(Number(unpaidDetail.json().materials[0].quantity)).toBe(36);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(100);
    const tabs = await call('GET', '/table-orders');
    expect(tabs.statusCode, tabs.body).toBe(200);
    expect(tabs.json().orders).toHaveLength(1);
    expect(Number(tabs.json().orders[0].item_count)).toBe(2);
    const loginRole = async (role: 'staff' | 'waiter') => {
      const credentials = {
        email: `before-payment-${role}@example.test`,
        password: 'testing-pass-2026',
      };
      const member = await call('POST', '/team', {
        ...credentials,
        displayName: `Production ${role}`,
        role,
        outletId: outlet,
      });
      expect(member.statusCode, member.body).toBe(200);
      const login = await call('POST', '/auth/login', credentials, '');
      expect(login.statusCode, login.body).toBe(200);
      return login.json().accessToken;
    };
    const productionStaff = await loginRole('staff');
    const waiter = await loginRole('waiter');
    const fulfillmentUrl = `/sales/${first.json().id}/fulfillment`;
    expect(
      (await call('POST', fulfillmentUrl, { status: 'preparing' }, waiter))
        .statusCode,
    ).toBe(403);
    expect(
      (
        await call(
          'POST',
          fulfillmentUrl,
          { status: 'preparing' },
          productionStaff,
        )
      ).statusCode,
    ).toBe(200);
    expect(
      (await call('POST', fulfillmentUrl, { status: 'ready' }, productionStaff))
        .statusCode,
    ).toBe(200);
    expect(
      (
        await call(
          'POST',
          fulfillmentUrl,
          { status: 'served' },
          productionStaff,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (await call('POST', fulfillmentUrl, { status: 'served' }, waiter))
        .statusCode,
    ).toBe(200);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(100);
    const paid = await call('POST', `/table-orders/${first.json().id}/pay`, {
      deviceId: device,
      method: 'cash',
      tendered: 50000,
      expectedTotal: 40000,
    });
    expect(paid.statusCode, paid.body).toBe(200);
    expect(paid.json().change).toBe(10000);
    expect(
      (await call('GET', `/sales/${first.json().id}`)).json().order.fulfillment,
    ).toBe('served');
    expect(
      (await call('GET', `/sales/${first.json().id}/receipt`))
        .json()
        .items.map((item: { note: string }) => item.note),
    ).toEqual(expect.arrayContaining(['Tanpa gula', 'Gula terpisah']));
    expect((await call('GET', '/table-orders')).json().orders).toHaveLength(0);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(64);
    const cancelled = await call('POST', '/table-orders', {
      items: [{ productId: product, quantity: 1 }],
      deviceId: device,
      tableNumber: 'B-2',
    });
    expect(cancelled.statusCode, cancelled.body).toBe(200);
    expect(
      (await call('POST', `/table-orders/${cancelled.json().id}/cancel`, {}))
        .statusCode,
    ).toBe(200);
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(64);
  });
  it('records mixed tenders atomically without doubling reports and reverses every allocation', async () => {
    const original = (await call('GET', '/settings')).json().settings;
    const qrisId = randomUUID(),
      edcId = randomUUID();
    const updated = await call('PUT', '/settings', {
      ...original,
      paymentAccounts: [
        {
          id: qrisId,
          label: 'QRIS uji',
          method: 'qris_static',
          imageUrl: '/images/qris.png',
        },
        { id: edcId, label: 'EDC uji', method: 'edc', imageUrl: '' },
      ],
    });
    expect(updated.statusCode, updated.body).toBe(200);
    expect(
      (
        await call('PUT', '/features', {
          key: 'payments.qris_static',
          enabled: true,
        })
      ).statusCode,
    ).toBe(200);
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
    }).format(new Date());
    const reportUrl = `/reports?from=${today}&to=${today}`;
    const baseline = (await call('GET', reportUrl)).json();
    const stock = Number(
      (await call('GET', '/inventory')).json().ingredients[0].balance,
    );
    for (const method of ['qris_static', 'edc']) {
      const transactionId = randomUUID(),
        key = randomUUID();
      const body = {
        items: [{ productId: product, quantity: 1 }],
        transactionId,
        deviceId: device,
        createdAt: new Date().toISOString(),
        method: 'mixed',
        tendered: 10000,
        expectedTotal: 20000,
        payments: [
          { method: 'cash', amount: 5000, tendered: 10000 },
          {
            method,
            amount: 15000,
            tendered: 15000,
            accountId: method === 'edc' ? edcId : qrisId,
            confirmed: true,
          },
        ],
      };
      const invalid = structuredClone(body);
      invalid.payments[1]!.confirmed = false;
      expect((await call('POST', '/sales', invalid)).statusCode).toBe(400);
      expect(
        Number((await call('GET', '/inventory')).json().ingredients[0].balance),
      ).toBe(stock);
      const responses = await Promise.all([
        call('POST', '/sales', body, owner, key),
        call('POST', '/sales', body, owner, key),
      ]);
      for (const response of responses) {
        expect(response.statusCode, response.body).toBe(200);
        expect(response.json().change).toBe(5000);
      }
      const detail = (
        await call('GET', `/sales/${transactionId}/receipt`)
      ).json();
      expect(detail.payments).toHaveLength(2);
      expect(
        detail.payments.find((p: { method: string }) => p.method === method)
          .provider_name,
      ).toBe(method === 'edc' ? 'EDC uji' : 'QRIS uji');
      const report = (await call('GET', reportUrl)).json();
      expect(report.totals.revenue).toBe(baseline.totals.revenue + 20000);
      expect(report.totals.orders).toBe(baseline.totals.orders + 1);
      expect(
        report.rows.filter((r: { id: string }) => r.id === transactionId),
      ).toHaveLength(1);
      const reportRow = report.rows.find(
        (r: { id: string }) => r.id === transactionId,
      );
      expect(reportRow.payment_sources).toContain(
        method === 'edc' ? 'EDC uji' : 'QRIS uji',
      );
      expect(
        report.payments.find(
          (p: { method: string; providerName: string }) =>
            p.method === method &&
            p.providerName === (method === 'edc' ? 'EDC uji' : 'QRIS uji'),
        ).total,
      ).toBe(15000);
      const shiftDetail = (await call('GET', `/shifts/${shift}`)).json();
      expect(
        shiftDetail.payments.some(
          (p: { method: string; provider_name: string }) =>
            p.method === method &&
            p.provider_name === (method === 'edc' ? 'EDC uji' : 'QRIS uji'),
        ),
      ).toBe(true);
      const cashTotal = (data: typeof report) =>
        data.payments.find((p: { method: string }) => p.method === 'cash')
          .total;
      expect(cashTotal(report) - cashTotal(baseline)).toBe(5000);
      expect(
        (
          await call('POST', `/sales/${transactionId}/reverse`, {
            type: 'void',
            reason: 'Test reversal',
            restock: true,
          })
        ).statusCode,
      ).toBe(200);
      const reversed = (await call('GET', `/sales/${transactionId}`)).json();
      expect(
        reversed.payments.every(
          (p: { status: string }) => p.status === 'refunded',
        ),
      ).toBe(true);
      expect(
        Number((await call('GET', '/inventory')).json().ingredients[0].balance),
      ).toBe(stock);
    }
    // The same allocation pipeline is used for an existing table bill.
    const table = await call('POST', '/table-orders', {
      deviceId: device,
      tableNumber: '50',
      items: [{ productId: product, quantity: 1 }],
    });
    const body = {
      deviceId: device,
      method: 'mixed',
      tendered: 5000,
      expectedTotal: 20000,
      payments: [
        { method: 'cash', amount: 5000, tendered: 5000 },
        {
          method: 'edc',
          amount: 15000,
          tendered: 15000,
          accountId: edcId,
          confirmed: true,
        },
      ],
    };
    const key = randomUUID();
    const first = await call(
      'POST',
      `/table-orders/${table.json().id}/pay`,
      body,
      owner,
      key,
    );
    expect(first.statusCode, first.body).toBe(200);
    expect(
      (
        await call(
          'POST',
          `/table-orders/${table.json().id}/pay`,
          body,
          owner,
          key,
        )
      ).json(),
    ).toEqual(first.json());
    expect(
      (
        await call('POST', `/sales/${table.json().id}/reverse`, {
          type: 'void',
          reason: 'Test table reversal',
          restock: true,
        })
      ).statusCode,
    ).toBe(200);
    await call('PUT', '/features', {
      key: 'payments.qris_static',
      enabled: false,
    });
    await call('PUT', '/settings', original);
  });
  it('queues, claims and completes two printer destinations without duplicate jobs', async () => {
    const current = (await call('GET', '/settings')).json().settings;
    const configured = await call('PUT', '/settings', {
      ...current,
      customerAutoPrint: true,
      staffAutoPrint: true,
    });
    expect(configured.statusCode, configured.body).toBe(200);
    const transactionId = randomUUID();
    const key = randomUUID();
    const body = {
      items: [{ productId: product, quantity: 1 }],
      transactionId,
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      tendered: 20000,
      expectedTotal: 20000,
    };
    const sales = await Promise.all([
      call('POST', '/sales', body, owner, key),
      call('POST', '/sales', body, owner, key),
    ]);
    for (const response of sales)
      expect(response.statusCode, response.body).toBe(200);
    const [jobCount] =
      await db.client`select count(*)::int as count from print_jobs where order_id=${transactionId}`;
    expect(jobCount!.count).toBe(2);

    const agent = randomUUID();
    expect(
      (
        await call('POST', '/devices', {
          id: agent,
          name: 'Tablet printer uji',
          platform: 'android',
        })
      ).statusCode,
    ).toBe(200);
    const heartbeat = await call('POST', '/print-agent/heartbeat', {
      deviceId: agent,
      appVersion: 'test',
      status: 'ready',
      lastError: '',
      printers: {
        customer: {
          configured: true,
          name: 'RPP02N',
          connection: 'bluetooth',
          status: 'ready',
          paperWidth: '58',
        },
        staff: {
          configured: true,
          name: 'TM-T82X',
          connection: 'lan',
          status: 'ready',
          paperWidth: '80',
        },
      },
    });
    expect(heartbeat.statusCode, heartbeat.body).toBe(200);
    for (const target of ['customer', 'staff']) {
      const claimed = await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: [target],
      });
      expect(claimed.statusCode, claimed.body).toBe(200);
      expect(claimed.json().job.target).toBe(target);
      const completed = await call(
        'POST',
        `/print-jobs/${claimed.json().job.id}/complete`,
        { deviceId: agent },
      );
      expect(completed.statusCode, completed.body).toBe(200);
    }
    const status = await call('GET', '/print-agent/status');
    expect(status.statusCode, status.body).toBe(200);
    expect(status.json().queue.pending).toBe(0);
    expect(status.json().queue.printed_today).toBeGreaterThanOrEqual(2);
    // Several failed jobs for a destination must stay one actionable warning.
    await db.client`update print_jobs set status='failed' where order_id=${transactionId}`;
    for (let retry = 0; retry < 2; retry++) {
      const notices = (await call('GET', '/notifications')).json()
        .notifications;
      expect(
        notices.filter(
          (notice: { kind: string }) => notice.kind === 'print_failed',
        ),
      ).toHaveLength(2);
    }
    await db.client`update print_jobs set status='printed' where order_id=${transactionId}`;
    const resolved = (await call('GET', '/notifications')).json().notifications;
    expect(
      resolved.filter(
        (notice: { kind: string }) => notice.kind === 'print_failed',
      ),
    ).toHaveLength(0);
    await db.client`update orders set shift_id=null where id=${transactionId}`;
    await call('PUT', '/settings', current);
  });
  it('supports automatic category discounts and split bill partial payments without double counting stock or shift cash', async () => {
    const currentSettings = (await call('GET', '/settings')).json().settings;
    const catRes = await call('POST', '/categories', { name: 'Kopi Spesial' });
    expect(catRes.statusCode, catRes.body).toBe(200);
    const catId = catRes.json().id;

    const coffeeProdRes = await call('POST', '/products', {
      name: 'Kopi Susu Gula Aren',
      price: 30000,
      categoryId: catId,
    });
    expect(coffeeProdRes.statusCode, coffeeProdRes.body).toBe(200);
    const coffeeProdId = coffeeProdRes.json().id;
    expect(
      (
        await call('PUT', `/products/${coffeeProdId}/recipe`, {
          items: [{ ingredientId: ingredient, quantity: 10 }],
        })
      ).statusCode,
    ).toBe(200);

    const presetId = randomUUID();
    const updatedSettings = await call('PUT', '/settings', {
      ...currentSettings,
      discountPresets: [
        {
          id: presetId,
          label: 'Diskon Kategori Kopi 10%',
          type: 'percent',
          value: 10,
          categoryIds: [catId],
          autoApply: true,
          active: true,
        },
      ],
    });
    expect(updatedSettings.statusCode, updatedSettings.body).toBe(200);

    // Quote with 1 Kopi Susu (30.000, in catId) + 1 Espresso (20.000, no category)
    // Auto category discount should only apply 10% to 30.000 = 3.000 -> net 47.000
    const quoteRes = await call('POST', '/sales/quote', {
      items: [
        { productId: coffeeProdId, quantity: 1 },
        { productId: product, quantity: 1 },
      ],
      discountPresetId: presetId,
    });
    expect(quoteRes.statusCode, quoteRes.body).toBe(200);
    expect(quoteRes.json().subtotal).toBe(50000);
    expect(quoteRes.json().eligibleDiscountSubtotal).toBe(30000);
    expect(quoteRes.json().discountTotal).toBe(3000);
    expect(quoteRes.json().grandTotal).toBe(47000);

    // Open a table bill with this category discount
    const stockBefore = Number(
      (await call('GET', '/inventory')).json().ingredients[0].balance,
    );
    const tableRes = await call('POST', '/table-orders', {
      deviceId: device,
      tableNumber: '19',
      guestCount: 2,
      items: [
        { productId: coffeeProdId, quantity: 1 },
        { productId: product, quantity: 1 },
      ],
      discountPresetId: presetId,
    });
    expect(tableRes.statusCode, tableRes.body).toBe(200);
    const splitOrderId = tableRes.json().id;
    expect(Number(tableRes.json().grand_total)).toBe(47000);

    // Fetch open table orders to get order_items IDs
    const openTabs = (await call('GET', '/table-orders')).json().orders;
    const openTab = openTabs.find((o: { id: string }) => o.id === splitOrderId);
    expect(openTab).toBeTruthy();
    expect(openTab.remaining_total).toBe(47000);
    const firstItem = openTab.items.find(
      (i: { product_id: string }) => i.product_id === coffeeProdId,
    );
    expect(firstItem).toBeTruthy();

    // Split payment #1: Pay per item for Kopi Susu (proportional share of 47.000 is round(30000/50000 * 47000) = 28.200)
    const splitKey1 = randomUUID();
    const payPart1 = await call(
      'POST',
      `/table-orders/${splitOrderId}/pay`,
      {
        deviceId: device,
        method: 'cash',
        tendered: 30000,
        expectedTotal: 47000,
        splitMode: 'item',
        splitAmount: 28200,
        splitItems: [{ orderItemId: firstItem.id, quantity: 1 }],
      },
      owner,
      splitKey1,
    );
    expect(payPart1.statusCode, payPart1.body).toBe(200);
    expect(payPart1.json()).toMatchObject({
      status: 'open',
      total: 47000,
      paidAmount: 28200,
      paidTotal: 28200,
      remainingTotal: 18800,
      change: 1800,
    });

    // Stock must not be deducted while order is still open
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(stockBefore);

    // Simple cancel must be blocked because partial payment exists
    expect(
      (await call('POST', `/table-orders/${splitOrderId}/cancel`, {}))
        .statusCode,
    ).toBe(409);

    // A shift cannot be finalized while its payment total is still changing.
    const prematureClose = await call('POST', `/shifts/${shift}/close`, {
      closingCash: 0,
    });
    expect(prematureClose.statusCode, prematureClose.body).toBe(409);
    const [stillOpen] =
      await db.client`select closed_at from shifts where id=${shift}`;
    expect(stillOpen!.closed_at).toBeNull();

    // Split payment #2: Pay remaining 18.800 by nominal
    const splitKey2 = randomUUID();
    const payPart2 = await call(
      'POST',
      `/table-orders/${splitOrderId}/pay`,
      {
        deviceId: device,
        method: 'cash',
        tendered: 20000,
        expectedTotal: 47000,
        splitMode: 'amount',
        splitAmount: 18800,
      },
      owner,
      splitKey2,
    );
    expect(payPart2.statusCode, payPart2.body).toBe(200);
    expect(payPart2.json()).toMatchObject({
      status: 'paid',
      total: 47000,
      paidAmount: 18800,
      paidTotal: 47000,
      remainingTotal: 0,
      change: 1200,
    });

    // Now stock is deducted exactly once (10g + 18g = 28g)
    expect(
      Number((await call('GET', '/inventory')).json().ingredients[0].balance),
    ).toBe(stockBefore - 28);

    // Editing or removing the preset later must not alter historical order discount snapshot
    await call('PUT', '/settings', currentSettings);
    const paidDetail = (await call('GET', `/sales/${splitOrderId}`)).json();
    expect(paidDetail.order.discount_label).toBe('Diskon Kategori Kopi 10%');
    expect(Number(paidDetail.order.discount_total)).toBe(3000);
    expect(paidDetail.payments).toHaveLength(2);

    // Unlink shift_id and restore stock so subsequent shift reconciliation test sees its exact expected baseline
    await db.client`update orders set shift_id=null where id=${splitOrderId}`;
    await call('POST', '/inventory/movements', {
      ingredientId: ingredient,
      type: 'receiving',
      quantity: 28,
      reason: 'Restore after split bill test',
    });
  });
  it('closes cash shift with reconciliation and records audit', async () => {
    expect(
      (
        await call('POST', `/shifts/${shift}/cash`, {
          amount: -10000,
          reason: 'Buy supplies',
        })
      ).statusCode,
    ).toBe(200);
    const r = await call('POST', `/shifts/${shift}/close`, {
      closingCash: 155000,
      note: 'Balanced',
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(Number(r.json().expected_cash)).toBe(155000);
    const detail = await call('GET', `/shifts/${shift}`);
    expect(detail.statusCode, detail.body).toBe(200);
    expect(detail.json().summary).toMatchObject({
      expectedCash: 155000,
      actualCash: 155000,
      variance: 0,
    });
    const audit = await call('GET', '/audit');
    expect(
      audit
        .json()
        .events.some((e: { action: string }) => e.action === 'sale.paid'),
    ).toBe(true);
    await expect(
      db.client`update audit_logs set action='tampered'`,
    ).rejects.toThrow('Ledger is append-only');
    await expect(
      db.client`update inventory_movements set quantity=999`,
    ).rejects.toThrow('Ledger is append-only');
  });
});
