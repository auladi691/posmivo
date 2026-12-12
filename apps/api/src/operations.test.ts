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
    expect(me.json().organization.settings.allowNegativeStock).toBe(true);
    const settings = (await call('GET', '/settings')).json().settings;
    expect((await call('PUT', '/settings', { ...settings, allowNegativeStock: false })).statusCode).toBe(200);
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
  it('preserves the server-owned reset marker when settings are edited', async () => {
    const context = (await call('GET', '/auth/me')).json();
    const organizationId = context.organization.id;
    const marker = '2026-10-31T00:00:00.000Z';
    const original = (await call('GET', '/settings')).json().settings;
    await db.client`update organizations set settings=settings || jsonb_build_object('operationalResetAt',${marker}::text) where id=${organizationId}`;
    try {
      expect((await call('GET', '/auth/me')).json().operationalResetAt).toBe(
        marker,
      );
      const result = await call('PUT', '/settings', {
        ...original,
        operationalResetAt: '2099-01-01T00:00:00.000Z',
      });
      expect(result.statusCode, result.body).toBe(200);
      expect((await call('GET', '/auth/me')).json().operationalResetAt).toBe(
        marker,
      );
    } finally {
      await db.client`update organizations set settings=settings-'operationalResetAt' where id=${organizationId}`;
    }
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
    const unlinked = { id: device, name: 'Test register', platform: 'web' };
    expect((await call('POST', '/devices', unlinked)).statusCode).toBe(404);
    expect(
      (await call('POST', '/devices', { ...unlinked, register: true }))
        .statusCode,
    ).toBe(200);
    expect((await call('POST', '/devices', unlinked)).statusCode).toBe(200);
    expect(
      (
        await call('POST', '/devices', {
          ...unlinked,
          id: randomUUID(),
          name: 'test REGISTER',
          register: true,
        })
      ).statusCode,
    ).toBe(409);
    expect((await call('GET', '/devices/web')).json().devices).toHaveLength(1);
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
  it('keeps large receipt assets out of the polling feed without changing printable receipts', async () => {
    const [before] =
      await db.client`select receipt_settings from orders where id=${sale}`;
    const image = `data:image/png;base64,${'A'.repeat(1_000_000)}`;
    try {
      await db.client`update orders set receipt_settings=${db.client.json({ ...before!.receipt_settings, logoUrl: image })} where id=${sale}`;
      const response = await call('GET', '/sales');
      expect(response.statusCode).toBe(200);
      expect(Buffer.byteLength(response.body)).toBeLessThan(20_000);
      const listed = response
        .json()
        .orders.find((order: { id: string }) => order.id === sale);
      expect(listed).not.toHaveProperty('receipt_settings');
      expect(listed).toMatchObject({
        customer_name: 'Rina',
        table_number: '12',
      });
      expect(listed.items[0].note).toBe('Tanpa gula');
      const receipt = await call('GET', `/sales/${sale}/receipt`);
      expect(receipt.json().order.receipt_settings.logoUrl).toBe(image);
    } finally {
      await db.client`update orders set receipt_settings=${db.client.json(before!.receipt_settings)} where id=${sale}`;
    }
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
    const profile = await call('PUT', '/auth/me', {
      displayName: 'Kasir Baru',
      email: 'cashier@example.test',
      avatarUrl: 'https://example.test/avatar.webp',
    }, cashier);
    expect(profile.statusCode, profile.body).toBe(200);
    expect((await call('GET', '/auth/me', undefined, cashier)).json().user).toMatchObject({
      displayName: 'Kasir Baru',
      avatarUrl: 'https://example.test/avatar.webp',
    });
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
          { type: 'refund', reason: '  ', restock: true },
          cashier,
        )
      ).statusCode,
    ).toBe(400); // kasir boleh refund, tapi wajib alasan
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
        logoUrl: '/images/posmivo-logo.png',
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
        name: 'Posmivo test outlet',
      });
      expect(renamed.statusCode, renamed.body).toBe(200);
      expect(renamed.json().code).toBe(original.code);
      expect(renamed.json().name).toBe('Posmivo test outlet');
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
    const [removed] = await db.client`select id from users where email='cashier@example.test'`;
    expect(removed).toBeUndefined();
    const recreated = await call('POST', '/team', {
      displayName: 'Kasir Pengganti',
      email: 'cashier@example.test',
      password: 'testing-pass-2026',
      role: 'cashier',
      outletId: outlet,
    });
    expect(recreated.statusCode, recreated.body).toBe(200);
    expect(recreated.json().id).not.toBe(staffMembership);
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
    expect(csv.body).toContain('Nomor pesanan');
    expect(csv.body).toContain('Lunas');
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
  it('bounds report dates by the outlet day regardless of database session timezone', async () => {
    const [first] =
      await db.client`select id from orders where outlet_id=${outlet} and status='paid' order by created_at limit 1`;
    const order_id = String(first!.id);
    const [original] =
      await db.client`select created_at from orders where id=${order_id}`;
    // 01:00 WITA on 28 Nov (27 Nov 17:00 UTC) belongs to the Makassar outlet's 28 Nov.
    const at = '2026-11-27T17:00:00Z';
    await db.client`update outlets set timezone='Asia/Makassar' where id=${outlet}`;
    await db.client`update orders set created_at=${at} where id=${order_id}`;
    // A second API instance whose PostgreSQL sessions run in UTC, like a managed host default.
    const utcUrl = new URL(adminUrl!);
    utcUrl.pathname = `/${testName}`;
    utcUrl.searchParams.set('TimeZone', 'UTC');
    const utcApp = await buildApp({
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      API_PORT: 4000,
      DATABASE_URL: utcUrl.toString(),
      JWT_SECRET: 'test-only-012345678901234567890123456789',
      WEB_ORIGIN: 'http://localhost:3000',
    });
    const get = (url: string) =>
      utcApp.inject({
        method: 'GET',
        url: `/v1${url}`,
        headers: { authorization: `Bearer ${owner}` },
      });
    try {
      const [session] = await utcApp.sql`show timezone`;
      expect(session!.TimeZone).toBe('UTC');
      const r = await get('/reports?from=2026-11-28&to=2026-11-28');
      expect(r.statusCode, r.body).toBe(200);
      expect(r.json().rows.map((row: { id: string }) => row.id)).toContain(order_id);
    } finally {
      await utcApp.close();
      await db.client`update outlets set timezone='Asia/Jakarta' where id=${outlet}`;
      await db.client`update orders set created_at=${original!.created_at} where id=${order_id}`;
    }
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
  it('separates active printer issues from old history and records review without printing', async () => {
    await call('POST', '/team', {
      displayName: 'Issue cashier',
      email: 'issue-cashier@example.test',
      password: 'testing-pass-2026',
      role: 'cashier',
      outletId: outlet,
    });
    const issueCashier = (
      await call(
        'POST',
        '/auth/login',
        { email: 'issue-cashier@example.test', password: 'testing-pass-2026' },
        '',
      )
    ).json().accessToken;

    const baseline = (await call('GET', '/print-agent/status')).json().queue;
    const created: string[] = [];
    for (let index = 0; index < 12; index++) {
      const job = randomUUID();
      created.push(job);
      await db.client`insert into print_jobs (id,organization_id,outlet_id,target,kind,payload,status,delivery_state,last_error,idempotency_key)
        select ${job},organization_id,outlet_id,'customer','test',${db.client.json(index >= 10 ? { historicalHold: 'printer-release-20261029' } : {})},'failed',${index === 0 ? 'unknown' : 'not_sent'},${index >= 10 ? 'Antrean sebelum pembaruan ditahan. Periksa kertas.' : 'Printer disconnected'},${`issue-test:${job}`} from orders where id=${sale}`;
    }
    const status = (await call('GET', '/print-agent/status')).json();
    expect(status.queue.failed).toBe(baseline.failed + 10);
    expect(status.queue.history).toBe(baseline.history + 2);
    expect(status.failedJobs).toHaveLength(3);
    const first = await call(
      'GET',
      '/print-jobs/issues?scope=active&page=1&limit=8',
    );
    expect(first.statusCode, first.body).toBe(200);
    expect(first.json().jobs).toHaveLength(8);
    expect(first.json().hasMore).toBe(true);
    const second = (
      await call('GET', '/print-jobs/issues?scope=active&page=2&limit=8')
    ).json();
    expect(second.jobs.length).toBeGreaterThanOrEqual(2);
    const overlap = second.jobs.filter((job: { id: string }) =>
      first.json().jobs.some((other: { id: string }) => other.id === job.id),
    );
    expect(overlap).toHaveLength(0);
    expect(
      (await call('GET', '/print-jobs/issues?scope=active&limit=100'))
        .statusCode,
    ).toBe(400);
    expect(
      (
        await call(
          'GET',
          '/print-jobs/issues?scope=history',
          undefined,
          issueCashier,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await call(
          'POST',
          `/print-jobs/${created[0]!}/review`,
          {},
          issueCashier,
        )
      ).statusCode,
    ).toBe(403);
    for (let attempt = 0; attempt < 2; attempt++)
      expect(
        (await call('POST', `/print-jobs/${created[0]!}/review`, {}))
          .statusCode,
      ).toBe(200);
    const [reviewed] =
      await db.client`select status,delivery_state,payload from print_jobs where id=${created[0]!}`;
    expect(reviewed).toMatchObject({
      status: 'failed',
      delivery_state: 'unknown',
      payload: { reviewedAt: expect.any(String) },
    });
    const [auditCount] =
      await db.client`select count(*)::int as total from audit_logs where entity_id=${created[0]!} and action='printer.reviewed'`;
    expect(auditCount?.total).toBe(1);
    const after = (await call('GET', '/print-agent/status')).json().queue;
    expect(after.failed).toBe(baseline.failed + 9);
    expect(after.history).toBe(baseline.history + 3);
    const history = (
      await call('GET', '/print-jobs/issues?scope=history&limit=10')
    ).json();
    expect(
      history.jobs.some((job: { id: string }) => job.id === created[0]),
    ).toBe(true);
    expect(
      (await call('POST', `/print-jobs/${created[0]!}/retry`, {})).statusCode,
    ).toBe(409);
    expect(
      (
        await call('POST', `/print-jobs/${created[0]!}/retry`, {
          confirmDuplicate: true,
        })
      ).statusCode,
    ).toBe(200);
    const [retryState] =
      await db.client`select payload,delivery_state,status from print_jobs where id=${created[0]!}`;
    expect(retryState).toMatchObject({
      status: 'queued',
      delivery_state: 'not_sent',
    });
    expect(retryState?.payload?.reviewedAt).toBeUndefined();
    expect(
      (await call('POST', `/print-jobs/${created[10]!}/retry`, {})).statusCode,
    ).toBe(200);
    const [heldRetry] =
      await db.client`select payload from print_jobs where id=${created[10]!}`;
    expect(heldRetry?.payload?.historicalHold).toBeUndefined();
    // Clear only this test's jobs so later print-claim scenarios remain independent.
    await db.client`update print_jobs set status='printed',delivery_state='sent' where id in ${db.client(created)}`;
    await db.client`update print_jobs set status='failed' where id in ${db.client(created.slice(11))}`;
    const historyNotices = (await call('GET', '/notifications')).json()
      .notifications;
    expect(
      historyNotices.filter(
        (notice: { kind: string }) => notice.kind === 'print_failed',
      ),
    ).toHaveLength(0);
    // A device-supplied error string cannot hide a fresh failure as release history.
    await db.client`update print_jobs set status='failed',last_error='Antrean sebelum pembaruan ditahan. Periksa kertas.' where id=${created[10]!}`;
    expect((await call('GET', '/print-agent/status')).json().queue.failed).toBe(
      baseline.failed + 1,
    );
    await db.client`update print_jobs set status='printed' where id in ${db.client(created.slice(10))}`;
  });
  it('routes and independently retries customer, bar and kitchen jobs', async () => {
    expect(
      (
        await call('POST', '/team', {
          displayName: 'Print Cashier',
          email: 'print-cashier@example.test',
          password: 'testing-pass-2026',
          role: 'cashier',
          outletId: outlet,
        })
      ).statusCode,
    ).toBe(200);
    const printCashier = (
      await call(
        'POST',
        '/auth/login',
        {
          email: 'print-cashier@example.test',
          password: 'testing-pass-2026',
        },
        '',
      )
    ).json().accessToken;
    // This scenario consumes real recipe stock; provision its own test supply.
    expect(
      (
        await call('POST', '/inventory/movements', {
          ingredientId: ingredient,
          type: 'receiving',
          quantity: 100,
          reason: 'Three printer test supply',
        })
      ).statusCode,
    ).toBe(200);
    const current = (await call('GET', '/settings')).json().settings;
    const drinks = (
      await call('POST', '/categories', { name: 'Station drinks' })
    ).json().id;
    const food = (
      await call('POST', '/categories', { name: 'Station food' })
    ).json().id;
    const [before] =
      await db.client`select category_id from products where id=${product}`;
    await db.client`update products set category_id=${drinks} where id=${product}`;
    const meal = (
      await call('POST', '/products', {
        name: 'Station meal',
        price: 15000,
        categoryId: food,
      })
    ).json().id;
    expect(
      (
        await call('PUT', `/products/${meal}/recipe`, {
          items: [{ ingredientId: ingredient, quantity: 1 }],
        })
      ).statusCode,
    ).toBe(200);
    const config = {
      ...current,
      productionPrintMode: 'stations',
      customerAutoPrint: true,
      barAutoPrint: true,
      kitchenAutoPrint: true,
      barCategoryIds: [drinks],
      kitchenCategoryIds: [food],
    };
    expect(
      (
        await call('PUT', '/settings', {
          ...config,
          kitchenCategoryIds: [drinks],
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('PUT', '/settings', {
          ...config,
          kitchenCategoryIds: [randomUUID()],
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await call('PUT', '/settings', { ...config, kitchenCategoryIds: [] }))
        .statusCode,
    ).toBe(400);
    const configured = await call('PUT', '/settings', config);
    expect(configured.statusCode, configured.body).toBe(200);
    const orderId = randomUUID(),
      key = randomUUID();
    const body = {
      items: [
        { productId: product, quantity: 1 },
        { productId: meal, quantity: 1 },
      ],
      transactionId: orderId,
      deviceId: device,
      createdAt: new Date().toISOString(),
      method: 'cash',
      tendered: 35000,
      expectedTotal: 35000,
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      const sale = await call('POST', '/sales', body, owner, key);
      expect(sale.statusCode, sale.body).toBe(200);
    }
    const jobs =
      await db.client`select * from print_jobs where order_id=${orderId} order by target`;
    expect(jobs.map((job) => job.target)).toEqual([
      'bar',
      'customer',
      'kitchen',
    ]);
    const mixedSale = (await call('GET', '/sales'))
      .json()
      .orders.find((order: { id: string }) => order.id === orderId);
    expect(mixedSale.printTargets).toEqual(['customer', 'bar', 'kitchen']);
    const lines =
      await db.client`select id,product_id from order_items where order_id=${orderId}`;
    expect((jobs[0]!.payload as { itemIds: string[] }).itemIds).toEqual([
      lines.find((line) => line.product_id === product)!.id,
    ]);
    expect((jobs[2]!.payload as { itemIds: string[] }).itemIds).toEqual([
      lines.find((line) => line.product_id === meal)!.id,
    ]);
    expect(
      (
        await call(
          'POST',
          `/sales/${orderId}/print`,
          { target: 'customer' },
          '',
        )
      ).statusCode,
    ).toBe(401);
    expect(
      (
        await call('POST', `/sales/${randomUUID()}/print`, {
          target: 'customer',
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await call('POST', `/sales/${orderId}/print`, {
          target: 'bar',
          itemIds: [lines.find((line) => line.product_id === meal)!.id],
        })
      ).statusCode,
    ).toBe(400);
    await db.client`update print_agents set last_seen_at=now()-interval '1 minute'`;
    const disconnected = await call('POST', `/sales/${orderId}/print`, {
      target: 'customer',
    });
    expect(disconnected.statusCode, disconnected.body).toBe(409);
    expect(disconnected.json().message).toContain('melalui Pengaturan');
    const cashierDisconnected = await call(
      'POST',
      `/sales/${orderId}/print`,
      {
        target: 'customer',
      },
      printCashier,
    );
    expect(cashierDisconnected.statusCode, cashierDisconnected.body).toBe(409);
    expect(cashierDisconnected.json().message).toContain(
      'Minta Pemilik atau Manager',
    );
    expect(cashierDisconnected.json().message).not.toContain(
      'masuk sebagai kasir',
    );
    const agent = randomUUID();
    await call('POST', '/devices', {
      id: agent,
      name: 'Three station tablet',
      platform: 'android',
    });
    const printer = {
      configured: true,
      name: 'Printer',
      connection: 'bluetooth',
      status: 'ready',
      paperWidth: '58',
    };
    const heartbeat = await call('POST', '/print-agent/heartbeat', {
      deviceId: agent,
      status: 'ready',
      printers: {
        customer: printer,
        bar: printer,
        kitchen: { ...printer, connection: 'lan', paperWidth: '80' },
      },
    });
    expect(heartbeat.statusCode, heartbeat.body).toBe(200);
    const pending = await call(
      'POST',
      `/sales/${orderId}/print`,
      { target: 'bar' },
      printCashier,
    );
    expect(pending.statusCode, pending.body).toBe(200);
    expect(pending.json()).toMatchObject({ jobId: jobs[0]!.id, reused: true });
    for (const target of ['customer', 'bar', 'kitchen']) {
      const claim = await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: [target],
      });
      expect(claim.statusCode, claim.body).toBe(200);
      expect(claim.json().job.target).toBe(target);
      if (target === 'bar') {
        const printing = await call(
          'POST',
          `/sales/${orderId}/print`,
          { target },
          printCashier,
        );
        expect(printing.json()).toMatchObject({
          jobId: claim.json().job.id,
          status: 'processing',
          reused: true,
        });
      }
      if (target === 'kitchen') {
        await db.client`update print_jobs set max_attempts=1 where id=${claim.json().job.id}`;
        const failed = await call(
          'POST',
          `/print-jobs/${claim.json().job.id}/fail`,
          {
            deviceId: agent,
            error: 'Printer unreachable',
            deliveryState: 'not_sent',
          },
        );
        expect(failed.statusCode, failed.body).toBe(200);
        expect(failed.json().status).toBe('failed');
      } else
        expect(
          (
            await call('POST', `/print-jobs/${claim.json().job.id}/complete`, {
              deviceId: agent,
            })
          ).statusCode,
        ).toBe(200);
    }
    const [counts] =
      await db.client`select count(*) filter(where status='printed')::int as printed, count(*) filter(where status='failed')::int as failed from print_jobs where order_id=${orderId}`;
    expect(counts).toMatchObject({ printed: 2, failed: 1 });
    const retryKey = randomUUID();
    for (let attempt = 0; attempt < 2; attempt++) {
      const manualRetry = await call(
        'POST',
        `/sales/${orderId}/print`,
        { target: 'kitchen' },
        printCashier,
        retryKey,
      );
      expect(manualRetry.statusCode, manualRetry.body).toBe(200);
      expect(manualRetry.json()).toMatchObject({
        jobId: jobs[2]!.id,
        status: 'queued',
        reused: true,
      });
    }
    const retry = (
      await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: ['kitchen'],
      })
    ).json().job;
    expect(retry.id).toBe(jobs[2]!.id);
    expect(
      (
        await call('POST', `/print-jobs/${retry.id}/complete`, {
          deviceId: agent,
        })
      ).statusCode,
    ).toBe(200);
    const reprintKey = randomUUID();
    const reprint = await call(
      'POST',
      `/sales/${orderId}/print`,
      { target: 'customer' },
      printCashier,
      reprintKey,
    );
    expect(reprint.statusCode, reprint.body).toBe(200);
    expect(reprint.json().reused).toBe(false);
    const repeated = await call(
      'POST',
      `/sales/${orderId}/print`,
      { target: 'customer' },
      printCashier,
      reprintKey,
    );
    expect(repeated.json().jobId).toBe(reprint.json().jobId);
    const pendingAgain = await call(
      'POST',
      `/sales/${orderId}/print`,
      { target: 'customer' },
      printCashier,
    );
    expect(pendingAgain.json()).toMatchObject({
      jobId: reprint.json().jobId,
      reused: true,
    });
    const [jobCount] =
      await db.client`select count(*)::int as count from print_jobs where order_id=${orderId}`;
    expect(jobCount!.count).toBe(4);
    const [paymentCount] =
      await db.client`select count(*)::int as count from payments where order_id=${orderId}`;
    expect(paymentCount!.count).toBe(1);
    const reprintClaim = (
      await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: ['customer'],
      })
    ).json().job;
    expect(reprintClaim.id).toBe(reprint.json().jobId);
    expect(
      (
        await call('POST', `/print-jobs/${reprintClaim.id}/complete`, {
          deviceId: agent,
        })
      ).statusCode,
    ).toBe(200);
    // A lost tablet lease is uncertain, never silently reassigned to print again.
    const leased = (
      await call('POST', `/sales/${orderId}/print`, { target: 'bar' })
    ).json();
    const leasedClaim = (
      await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: ['bar'],
      })
    ).json().job;
    expect(leasedClaim.id).toBe(leased.jobId);
    await db.client`update print_jobs set claimed_at=now()-interval '3 minutes' where id=${leased.jobId}`;
    expect(
      (
        await call('POST', '/print-jobs/claim', {
          deviceId: agent,
          targets: ['bar'],
        })
      ).json().job,
    ).toBeNull();
    expect(
      (await call('GET', `/print-jobs/${leased.jobId}`)).json(),
    ).toMatchObject({ status: 'failed', delivery_state: 'unknown' });
    for (const [path, body] of [
      [`/sales/${orderId}/print`, { target: 'bar' }],
      [`/print-jobs/${leased.jobId}/retry`, {}],
    ] as const) {
      const blocked = await call('POST', path, body);
      expect(blocked.statusCode, blocked.body).toBe(409);
      expect(blocked.json().code).toBe('PRINT_RESULT_UNCERTAIN');
    }
    // A durable tablet acknowledgement may arrive after the lease expired.
    expect(
      (
        await call('POST', `/print-jobs/${leased.jobId}/complete`, {
          deviceId: agent,
        })
      ).statusCode,
    ).toBe(200);
    const uncertain = (
      await call('POST', `/sales/${orderId}/print`, { target: 'bar' })
    ).json();
    expect(
      (
        await call('POST', '/print-jobs/claim', {
          deviceId: agent,
          targets: ['bar'],
        })
      ).json().job.id,
    ).toBe(uncertain.jobId);
    expect(
      (
        await call('POST', `/print-jobs/${uncertain.jobId}/fail`, {
          deviceId: agent,
          error: 'Partial Bluetooth write',
          deliveryState: 'unknown',
        })
      ).json().status,
    ).toBe('failed');
    expect(
      (
        await call('POST', '/print-jobs/claim', {
          deviceId: agent,
          targets: ['bar'],
        })
      ).json().job,
    ).toBeNull();
    const approved = await call(
      'POST',
      `/sales/${orderId}/print`,
      { target: 'bar', confirmDuplicate: true },
      printCashier,
    );
    expect(approved.statusCode, approved.body).toBe(200);
    expect(approved.json().jobId).toBe(uncertain.jobId);
    const finalClaim = (
      await call('POST', '/print-jobs/claim', {
        deviceId: agent,
        targets: ['bar'],
      })
    ).json().job;
    const ackKey = randomUUID();
    for (let index = 0; index < 2; index++)
      expect(
        (
          await call(
            'POST',
            `/print-jobs/${finalClaim.id}/complete`,
            { deviceId: agent },
            printCashier,
            ackKey,
          )
        ).statusCode,
      ).toBe(200);
    expect(
      (
        await call(
          'GET',
          `/print-jobs/${finalClaim.id}`,
          undefined,
          printCashier,
        )
      ).json(),
    ).toMatchObject({ status: 'printed', delivery_state: 'sent' });
    const legacyId = randomUUID();
    await db.client`insert into print_jobs (id,organization_id,outlet_id,order_id,target,kind,payload,status,idempotency_key)
      select ${legacyId},organization_id,outlet_id,id,'staff','ticket','{}'::jsonb,'queued',${`legacy-test:${legacyId}`} from orders where id=${orderId}`;
    expect(
      (
        await call('POST', '/print-jobs/claim', {
          deviceId: agent,
          targets: ['staff'],
        })
      ).json().job,
    ).toBeNull();
    await db.client`update print_jobs set status='failed' where id=${legacyId}`;
    const legacyRetry = await call('POST', `/print-jobs/${legacyId}/retry`, {});
    expect(legacyRetry.statusCode, legacyRetry.body).toBe(409);
    expect(legacyRetry.json().message).toContain('Buka Pesanan');
    await db.client`update orders set shift_id=null where id=${orderId}`;
    expect(
      (
        await call('PUT', '/settings', {
          ...config,
          customerAutoPrint: false,
          barAutoPrint: false,
          kitchenAutoPrint: false,
        })
      ).statusCode,
    ).toBe(200);
    for (const [products, expected] of [
      [[product], ['customer', 'bar']],
      [[meal], ['customer', 'kitchen']],
      [
        [product, meal],
        ['customer', 'bar', 'kitchen'],
      ],
    ] as const) {
      for (const orderType of ['dine_in', 'takeaway']) {
        const tab = await call('POST', '/table-orders', {
          items: products.map((productId) => ({ productId, quantity: 1 })),
          deviceId: device,
          tableNumber: '45',
          orderType,
        });
        expect(tab.statusCode, tab.body).toBe(200);
        const active = (await call('GET', '/table-orders'))
          .json()
          .orders.find((order: { id: string }) => order.id === tab.json().id);
        expect(active.printTargets).toEqual(expected);
        const listed = (await call('GET', '/sales'))
          .json()
          .orders.find((order: { id: string }) => order.id === tab.json().id);
        expect(listed.printTargets).toEqual(expected);
        if (products.length === 1) {
          const emptyTarget = expected.some((target) => target === 'bar')
            ? 'kitchen'
            : 'bar';
          expect(
            (
              await call('POST', `/sales/${tab.json().id}/print`, {
                target: emptyTarget,
              })
            ).statusCode,
          ).toBe(409);
        }
        expect(
          (await call('POST', `/table-orders/${tab.json().id}/cancel`, {}))
            .statusCode,
        ).toBe(200);
      }
    }
    await db.client`update products set category_id=${before!.category_id} where id=${product}`;
    await call('PUT', '/settings', current);
  });
  it('automatically prints every order type by category and keeps manual printing idempotent', async () => {
    const original = (await call('GET', '/settings')).json().settings;
    const orderIds: string[] = [];
    const supply = (
      await call('POST', '/ingredients', {
        name: 'ZZ Automatic print fixture',
        baseUnit: 'g',
        unitCost: 1,
        initialQuantity: 100,
      })
    ).json().id;
    const drinkCategory = (
      await call('POST', '/categories', { name: 'Auto print drinks' })
    ).json().id;
    const foodCategory = (
      await call('POST', '/categories', { name: 'Auto print food' })
    ).json().id;
    const drink = (
      await call('POST', '/products', {
        name: 'Auto drink',
        price: 1000,
        categoryId: drinkCategory,
      })
    ).json().id;
    const food = (
      await call('POST', '/products', {
        name: 'Auto food',
        price: 2000,
        categoryId: foodCategory,
      })
    ).json().id;
    for (const productId of [drink, food]) {
      expect(
        (
          await call('PUT', `/products/${productId}/recipe`, {
            items: [{ ingredientId: supply, quantity: 1 }],
          })
        ).statusCode,
      ).toBe(200);
    }
    const agent = randomUUID();
    expect(
      (
        await call('POST', '/devices', {
          id: agent,
          name: 'Automatic print fixture tablet',
          platform: 'android',
        })
      ).statusCode,
    ).toBe(200);
    const profile = {
      configured: true,
      name: 'Fixture',
      connection: 'bluetooth',
      status: 'ready',
      paperWidth: '58',
    };
    expect(
      (
        await call('POST', '/print-agent/heartbeat', {
          deviceId: agent,
          status: 'ready',
          appVersion: '0.2.5',
          printers: {
            customer: profile,
            bar: profile,
            kitchen: { ...profile, connection: 'lan', paperWidth: '80' },
          },
        })
      ).statusCode,
    ).toBe(200);
    const jobsFor = async (orderId: string) =>
      db.client`select target,payload from print_jobs where order_id=${orderId} order by target`;
    async function expectJobs(orderId: string, targets: readonly string[]) {
      const jobs = await jobsFor(orderId);
      expect(jobs.map((job) => job.target)).toEqual([...targets].sort());
      const lines =
        await db.client`select id,product_id from order_items where order_id=${orderId}`;
      for (const job of jobs) {
        if (job.target === 'customer')
          expect(job.payload.itemIds).toBeUndefined();
        else
          expect(job.payload.itemIds).toEqual(
            lines
              .filter(
                (line) =>
                  line.product_id === (job.target === 'bar' ? drink : food),
              )
              .map((line) => line.id)
              .sort(),
          );
      }
    }
    try {
      expect(
        (
          await call('PUT', '/settings', {
            ...original,
            productionPrintMode: 'stations',
            customerAutoPrint: true,
            barAutoPrint: true,
            kitchenAutoPrint: true,
            barCategoryIds: [drinkCategory],
            kitchenCategoryIds: [foodCategory],
          })
        ).statusCode,
      ).toBe(200);
      for (const orderType of ['dine_in', 'takeaway']) {
        for (const products of [[drink], [food], [drink, food]]) {
          const total = products.reduce(
            (sum, id) => sum + (id === drink ? 1000 : 2000),
            0,
          );
          const production = products.map((id) =>
            id === drink ? 'bar' : 'kitchen',
          );
          const items = products.map((productId) => ({
            productId,
            quantity: 1,
          }));
          const transactionId = randomUUID();
          orderIds.push(transactionId);
          const directKey = randomUUID();
          const direct = {
            items,
            orderType,
            tableNumber: '47',
            transactionId,
            deviceId: device,
            createdAt: new Date().toISOString(),
            method: 'cash',
            tendered: total,
            expectedTotal: total,
          };
          for (let attempt = 0; attempt < 2; attempt++) {
            const result = await call(
              'POST',
              '/sales',
              direct,
              owner,
              directKey,
            );
            expect(result.statusCode, result.body).toBe(200);
          }
          await expectJobs(transactionId, ['customer', ...production]);

          const savedKey = randomUUID();
          const savedBody = {
            items,
            orderType,
            tableNumber: '48',
            deviceId: device,
          };
          const saved = await call(
            'POST',
            '/table-orders',
            savedBody,
            owner,
            savedKey,
          );
          expect(saved.statusCode, saved.body).toBe(200);
          const savedId = saved.json().id as string;
          orderIds.push(savedId);
          expect(
            (
              await call('POST', '/table-orders', savedBody, owner, savedKey)
            ).json().id,
          ).toBe(savedId);
          await expectJobs(savedId, production);
          const partial = {
            deviceId: device,
            method: 'cash',
            tendered: total / 2,
            expectedTotal: total,
            splitMode: 'amount',
            splitAmount: total / 2,
          };
          const partialKey = randomUUID();
          for (let attempt = 0; attempt < 2; attempt++) {
            const paid = await call(
              'POST',
              `/table-orders/${savedId}/pay`,
              partial,
              owner,
              partialKey,
            );
            expect(paid.statusCode, paid.body).toBe(200);
            expect(paid.json().status).toBe('open');
          }
          await expectJobs(savedId, ['customer', ...production]);
          const finalKey = randomUUID();
          for (let attempt = 0; attempt < 2; attempt++) {
            const paid = await call(
              'POST',
              `/table-orders/${savedId}/pay`,
              {
                deviceId: device,
                method: 'cash',
                tendered: total / 2,
                expectedTotal: total,
              },
              owner,
              finalKey,
            );
            expect(paid.statusCode, paid.body).toBe(200);
            expect(paid.json().status).toBe('paid');
          }
          await expectJobs(savedId, ['customer', 'customer', ...production]);
          for (const orderId of [transactionId, savedId]) {
            for (const target of ['customer', ...production]) {
              const manual = await call('POST', `/sales/${orderId}/print`, {
                target,
                ...(orderId === savedId && target === 'customer'
                  ? {
                      paymentId: (await jobsFor(savedId)).find(
                        (job) => job.target === 'customer',
                      )!.payload.paymentId,
                    }
                  : {}),
              });
              expect(manual.statusCode, manual.body).toBe(200);
              expect(manual.json().reused).toBe(true);
            }
            await expectJobs(orderId, [
              ...(orderId === savedId
                ? ['customer', 'customer']
                : ['customer']),
              ...production,
            ]);
          }
        }
      }
      const initial = await call('POST', '/table-orders', {
        deviceId: device,
        tableNumber: '49',
        items: [{ productId: drink, quantity: 1 }],
      });
      expect(initial.statusCode, initial.body).toBe(200);
      const roundOrderId = initial.json().id;
      orderIds.push(roundOrderId);
      await expectJobs(roundOrderId, ['bar']);
      const additionKey = randomUUID();
      const addition = {
        deviceId: device,
        tableNumber: '49',
        items: [{ productId: food, quantity: 1 }],
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        const added = await call(
          'POST',
          '/table-orders',
          addition,
          owner,
          additionKey,
        );
        expect(added.statusCode, added.body).toBe(200);
        expect(added.json().id).toBe(roundOrderId);
      }
      await expectJobs(roundOrderId, ['bar', 'kitchen']);
      expect(
        (
          await call('POST', `/table-orders/${roundOrderId}/pay`, {
            deviceId: device,
            method: 'cash',
            tendered: 3000,
            expectedTotal: 3000,
          })
        ).statusCode,
      ).toBe(200);
      await expectJobs(roundOrderId, ['customer', 'bar', 'kitchen']);
    } finally {
      if (orderIds.length)
        await db.client`update orders set shift_id=null where id in ${db.client(orderIds)}`;
      await call('PUT', '/settings', original);
    }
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
  it('tracks preparation areas and receipt dates, edits table discounts and prints each payment separately', async () => {
    const settings = (await call('GET', '/settings')).json().settings;
    await call('PUT', '/settings', {
      ...settings,
      customerAutoPrint: true,
      taxPercent: 0,
      servicePercent: 0,
    });
    let orderId = '';
    try {
      const created = await call('POST', '/ingredients', {
        name: 'ZZ Bawang Audit',
        baseUnit: 'g',
        unitCost: 30,
        initialQuantity: 100,
        receivedDate: '2020-01-02',
        preparationArea: 'kitchen',
      });
      expect(created.statusCode, created.body).toBe(200);
      const ingredientId = created.json().id;
      const stock = (await call('GET', '/inventory?view=stock')).json();
      expect(stock.movements).toEqual([]);
      expect(
        stock.ingredients.find((i: any) => i.id === ingredientId),
      ).toMatchObject({
        preparation_area: 'kitchen',
        last_received_on: '2020-01-02T00:00:00.000Z',
      });
      const history = (await call('GET', '/inventory?view=history')).json();
      expect(history.ingredients).toEqual([]);
      expect(
        history.movements.find((m: any) => m.ingredient_id === ingredientId),
      ).toMatchObject({
        entry_date: '2020-01-02T00:00:00.000Z',
        preparation_area: 'kitchen',
      });
      expect(
        (
          await call('POST', '/ingredients', {
            name: 'Future',
            baseUnit: 'g',
            unitCost: 1,
            initialQuantity: 1,
            receivedDate: '2099-01-01',
          })
        ).statusCode,
      ).toBe(400);
      expect(
        (
          await call('POST', '/ingredients', {
            name: 'Invalid area',
            baseUnit: 'g',
            unitCost: 1,
            preparationArea: 'other',
          })
        ).statusCode,
      ).toBe(400);
      const menu = (
        await call('POST', '/products', { name: 'ZZ Menu Audit', price: 20000 })
      ).json();
      await call('PUT', `/products/${menu.id}/recipe`, {
        items: [{ ingredientId, quantity: 10 }],
      });
      const opened = await call('POST', '/table-orders', {
        deviceId: device,
        orderType: 'dine_in',
        tableNumber: '49',
        items: [{ productId: menu.id, quantity: 2, optionIds: [] }],
      });
      expect(opened.statusCode, opened.body).toBe(200);
      orderId = opened.json().id;
      const changed = await call('POST', `/table-orders/${orderId}/discount`, {
        type: 'percent',
        value: 10,
        expectedTotal: 40000,
      });
      expect(changed.statusCode, changed.body).toBe(200);
      expect(Number(changed.json().grand_total)).toBe(36000);
      expect(
        (
          await call('POST', `/table-orders/${orderId}/discount`, {
            type: 'fixed',
            value: 1,
            expectedTotal: 40000,
          })
        ).statusCode,
      ).toBe(409);
      const key = randomUUID();
      const body = {
        deviceId: device,
        method: 'cash',
        tendered: 10000,
        expectedTotal: 36000,
        splitMode: 'amount',
        splitAmount: 10000,
      };
      const first = await call(
        'POST',
        `/table-orders/${orderId}/pay`,
        body,
        owner,
        key,
      );
      expect(first.statusCode, first.body).toBe(200);
      expect(
        (
          await call('POST', `/table-orders/${orderId}/pay`, body, owner, key)
        ).json(),
      ).toEqual(first.json());
      expect(
        (
          await call('POST', `/table-orders/${orderId}/discount`, {
            type: 'fixed',
            value: 31000,
            expectedTotal: 36000,
          })
        ).statusCode,
      ).toBe(409);
      const discountAfterPayment = await call('POST', `/table-orders/${orderId}/discount`, {
        type: 'fixed',
        value: 5000,
        expectedTotal: 36000,
      });
      expect(discountAfterPayment.statusCode, discountAfterPayment.body).toBe(200);
      const second = await call('POST', `/table-orders/${orderId}/pay`, {
        deviceId: device,
        method: 'cash',
        tendered: 25000,
        expectedTotal: 35000,
      });
      expect(second.statusCode, second.body).toBe(200);
      const activeBills = (await call('GET', '/table-orders')).json().orders;
      expect(activeBills.some((bill: { id: string }) => bill.id === orderId)).toBe(false);
      const receipt = (
        await call(
          'GET',
          `/sales/${orderId}/receipt?paymentId=${first.json().paymentId}`,
        )
      ).json();
      expect(receipt.paymentReceipt).toMatchObject({
        paidAmount: 10000,
        paidBefore: 0,
        remainingAfter: 26000,
        totalAtPayment: 36000,
      });
      expect(receipt.payments).toHaveLength(1);
      expect(receipt.items).toEqual([]);
      const last = (
        await call(
          'GET',
          `/sales/${orderId}/receipt?paymentId=${second.json().paymentId}`,
        )
      ).json();
      expect(last.paymentReceipt).toMatchObject({
        paidAmount: 25000,
        paidBefore: 10000,
        remainingAfter: 0,
      });
      expect(
        (
          await call(
            'GET',
            `/sales/${orderId}/receipt?paymentId=${randomUUID()}`,
          )
        ).statusCode,
      ).toBe(404);
      const jobs =
        await db.client`select payload from print_jobs where order_id=${orderId} and target='customer'`;
      expect(jobs).toHaveLength(2);
      expect(new Set(jobs.map((j) => j.payload.paymentId)).size).toBe(2);
      const report = (
        await call('GET', '/reports?from=2000-01-01&to=2000-01-02')
      ).json();
      expect(report.usage).toEqual([]);
      const [clock] =
        await db.client`select to_char(now() at time zone 'Asia/Jakarta','YYYY-MM-DD') as today`;
      const current = (
        await call('GET', `/reports?from=${clock!.today}&to=${clock!.today}`)
      ).json();
      expect(
        Number(
          current.usage.find((i: any) => i.ingredient_id === ingredientId)
            .quantity,
        ),
      ).toBe(20);
      expect(
        Number(
          current.productMaterials.find((i: any) => i.menu === 'ZZ Menu Audit')
            .quantity,
        ),
      ).toBe(20);
    } finally {
      if (orderId)
        await db.client`update orders set shift_id=null where id=${orderId}`;
      await call('PUT', '/settings', settings);
    }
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
  it('records a dated receipt separately from material master and rejects invalid movement dates', async () => {
    const created = await call('POST', '/ingredients', {
      name: 'ZZ Receipt UI',
      baseUnit: 'g',
      unitCost: 1.5,
      preparationArea: 'kitchen',
    });
    expect(created.statusCode, created.body).toBe(200);
    const material = created.json();
    const received = await call('POST', '/inventory/movements', {
      ingredientId: material.id,
      type: 'receiving',
      quantity: 7.5,
      receivedDate: '2020-01-02',
      reason: 'Delivery vendor',
    });
    expect(received.statusCode, received.body).toBe(200);
    expect(received.json()).toMatchObject({
      received_on: '2020-01-02T00:00:00.000Z',
      quantity: '7.5000',
    });
    const stock = (await call('GET', '/inventory?view=stock'))
      .json()
      .ingredients.find((i: any) => i.id === material.id);
    expect(stock).toMatchObject({
      name: material.name,
      unit_cost: '1.5000',
      preparation_area: 'kitchen',
    });
    expect(Number(stock.balance)).toBe(7.5);
    for (const bad of [
      { quantity: 0 },
      { receivedDate: '2099-01-01' },
      { type: 'adjustment', receivedDate: '2020-01-02' },
    ]) {
      const response = await call('POST', '/inventory/movements', {
        ingredientId: material.id,
        type: 'receiving',
        quantity: 1,
        reason: 'Invalid delivery',
        ...bad,
      });
      expect(response.statusCode, response.body).toBe(400);
    }
  });
  it('paginates and searches the full ledger without changing before/after balances or tenant scope', async () => {
    const material = (
      await call('POST', '/ingredients', {
        name: 'ZZ Full Ledger',
        baseUnit: 'g',
        unitCost: 1,
        preparationArea: 'kitchen',
      })
    ).json();
    const me = (await call('GET', '/auth/me')).json();
    await db.client`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,reason,actor_user_id,occurred_at,received_on)
      select ${me.user.organizationId},${outlet},${material.id},'receiving',1,
        case when n=0 then 'Bukti lama % khusus' else 'Pengiriman historis' end,${me.user.sub},
        '2020-01-01T00:00:00Z'::timestamptz+n*interval '1 second','2020-01-01'::date
      from generate_series(0,224) n`;
    const query =
      '/inventory?view=history&from=2020-01-01&to=2020-01-01&search=ZZ%20Full%20Ledger&pageSize=20&page=12&area=kitchen';
    const last = await call('GET', query);
    expect(last.statusCode, last.body).toBe(200);
    expect(last.json().pagination).toMatchObject({
      total: 225,
      totalPages: 12,
      page: 12,
    });
    expect(last.json().movements).toHaveLength(5);
    expect(Number(last.json().movements[0].balance_after)).toBe(5);
    expect(Number(last.json().movements[4].balance_before)).toBe(0);
    const found = await call(
      'GET',
      '/inventory?view=history&search=' +
        encodeURIComponent('Bukti lama %') +
        '&area=kitchen',
    );
    expect(found.statusCode, found.body).toBe(200);
    expect(found.json().pagination.total).toBe(1);
    expect(found.json().movements[0].ingredient_id).toBe(material.id);
    expect(
      (await call('GET', query.replace('area=kitchen', 'area=bar'))).json()
        .movements,
    ).toEqual([]);
    expect(
      (await call('GET', '/inventory?view=history&page=0')).statusCode,
    ).toBe(400);
    expect(
      (
        await call(
          'GET',
          '/inventory?view=history&from=2026-03-01&to=2026-01-01',
        )
      ).statusCode,
    ).toBe(400);
    await call('POST', '/team', {
      displayName: 'Inventory read only',
      email: 'inventory-reader@example.test',
      password: 'testing-pass-2026',
      role: 'cashier',
      outletId: outlet,
    });
    const reader = (
      await call(
        'POST',
        '/auth/login',
        {
          email: 'inventory-reader@example.test',
          password: 'testing-pass-2026',
        },
        '',
      )
    ).json().accessToken;
    const forbidden = await call(
      'POST',
      '/inventory/areas',
      { ingredientIds: [material.id], preparationArea: 'bar' },
      reader,
    );
    expect(forbidden.statusCode).toBe(403);
    const invalid = await call('POST', '/inventory/areas', {
      ingredientIds: [material.id, randomUUID()],
      preparationArea: 'bar',
    });
    expect(invalid.statusCode, invalid.body).toBe(404);
    const updated = await call('POST', '/inventory/areas', {
      ingredientIds: [material.id, material.id],
      preparationArea: 'bar',
    });
    expect(updated.statusCode, updated.body).toBe(200);
    expect(updated.json().updated).toBe(1);
    expect(
      (
        await call('POST', '/inventory/areas', {
          ingredientIds: [material.id],
          preparationArea: 'both',
        })
      ).statusCode,
    ).toBe(400);
    const [ledger] =
      await db.client`select sum(quantity) as total from inventory_movements where ingredient_id=${material.id}`;
    expect(Number(ledger!.total)).toBe(225);
    const [audit] =
      await db.client`select metadata from audit_logs where action='inventory.areas_updated' order by created_at desc limit 1`;
    expect(audit!.metadata.ingredients[0].preparation_area).toBe('kitchen');
  });
  it('uses the same sellable stock in Summary and Inventory without consuming expired batches', async () => {
    const created = await call('POST', '/ingredients', {
      name: 'Summary expiry parity',
      baseUnit: 'ml',
      unitCost: 5,
      reorderPoint: 20,
      initialQuantity: 100,
      expiryDate: '2099-12-31',
    });
    expect(created.statusCode, created.body).toBe(200);
    const id = created.json().id;
    await db.client`update inventory_batches set expires_at=(now() at time zone 'Asia/Jakarta')::date-1 where ingredient_id=${id}`;
    const stock = (await call('GET', '/inventory?view=stock')).json();
    const ingredient = stock.ingredients.find((i: any) => i.id === id);
    expect(Number(ingredient.balance)).toBe(100);
    expect(Number(ingredient.usable_balance)).toBe(0);
    const response = await call('GET', '/dashboard?days=7');
    expect(response.statusCode, response.body).toBe(200);
    const warning = response.json().lowStock.find((i: any) => i.id === id);
    expect(warning.severity).toBe('empty');
    expect(Number(warning.balance)).toBe(0);
    expect(response.json().activity.length).toBeLessThanOrEqual(6);
    const [ledger] =
      await db.client`select sum(quantity) as quantity from inventory_movements where ingredient_id=${id}`;
    expect(Number(ledger!.quantity)).toBe(100);
  });
  it('automatically generates SKU when sku is omitted or empty string', async () => {
    const res1 = await call('POST', '/ingredients', {
      name: 'hosblend',
      sku: '',
      baseUnit: 'g',
      unitCost: 0,
      reorderPoint: 0,
    });
    expect(res1.statusCode, res1.body).toBe(200);
    expect(res1.json().sku).toMatch(/^HOSBLEND-[A-Z0-9]{6}$/);

    const res2 = await call('POST', '/ingredients', {
      name: 'Fresh Milk Auto',
      baseUnit: 'ml',
      unitCost: 20,
      reorderPoint: 5,
    });
    expect(res2.statusCode, res2.body).toBe(200);
    expect(res2.json().sku).toMatch(/^FRESH-MILK-AUTO-[A-Z0-9]{6}$/);

    const prod = await call('POST', '/products', {
      name: 'hosblend espresso',
      sku: '',
      price: 25000,
    });
    expect(prod.statusCode, prod.body).toBe(200);
    expect(prod.json().sku).toMatch(/^HOSBLEND-ESPRESSO-[A-Z0-9]{6}$/);
  });
  it('requires one temperature, preserves recipe versions and routes both order types with the selected price and stock', async () => {
    const me = (await call('GET', '/auth/me')).json();
    const organizationId = me.user.organizationId;
    const category = (
      await call('POST', '/categories', { name: 'Temperature QA' })
    ).json().id;
    const beansResult = await call('POST', '/ingredients', {
      name: 'Temperature beans',
      baseUnit: 'g',
      unitCost: 100,
      initialQuantity: 1000,
    });
    expect(beansResult.statusCode, beansResult.body).toBe(200);
    const beans = beansResult.json().id;
    const iceResult = await call('POST', '/ingredients', {
      name: 'Temperature ice',
      baseUnit: 'g',
      unitCost: 1,
      initialQuantity: 1000,
    });
    expect(iceResult.statusCode, iceResult.body).toBe(200);
    const ice = iceResult.json().id;
    const created = await call('POST', '/products', {
      name: 'Temperature coffee',
      price: 16000,
      categoryId: category,
    });
    expect(created.statusCode, created.body).toBe(200);
    const productId = created.json().id;
    expect(
      (
        await call('PUT', `/products/${productId}/recipe`, {
          items: [{ ingredientId: beans, quantity: 10 }],
        })
      ).statusCode,
    ).toBe(200);
    const payload = {
      enabled: true,
      variants: {
        hot: { price: 20000, items: [{ ingredientId: beans, quantity: 18 }] },
        ice: {
          price: 25000,
          items: [
            { ingredientId: beans, quantity: 18 },
            { ingredientId: ice, quantity: 150 },
          ],
        },
      },
    };
    const member = await call('POST', '/team', {
      displayName: 'Temperature cashier',
      email: 'temperature-cashier@example.test',
      password: 'testing-pass-2026',
      role: 'cashier',
      outletId: outlet,
    });
    expect(member.statusCode, member.body).toBe(200);
    const login = await call(
      'POST',
      '/auth/login',
      {
        email: 'temperature-cashier@example.test',
        password: 'testing-pass-2026',
      },
      '',
    );
    expect(login.statusCode, login.body).toBe(200);
    expect(
      (
        await call(
          'PUT',
          `/products/${productId}/temperatures`,
          payload,
          login.json().accessToken,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await call('PUT', `/products/${productId}/temperatures`, {
          enabled: true,
          variants: { hot: payload.variants.hot },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('PUT', `/products/${productId}/temperatures`, {
          ...payload,
          variants: {
            ...payload.variants,
            hot: { ...payload.variants.hot, items: [] },
          },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('PUT', `/products/${productId}/temperatures`, {
          ...payload,
          variants: {
            ...payload.variants,
            hot: {
              ...payload.variants.hot,
              items: [
                payload.variants.hot.items[0],
                payload.variants.hot.items[0],
              ],
            },
          },
        })
      ).statusCode,
    ).toBe(400);
    const enabled = await call(
      'PUT',
      `/products/${productId}/temperatures`,
      payload,
    );
    expect(enabled.statusCode, enabled.body).toBe(200);
    const oldHotRecipe = enabled.json().variants.hot.recipeId;
    const oldIceRecipe = enabled.json().variants.ice.recipeId;
    const sellable = (await call('GET', '/catalog?sellable=true'))
      .json()
      .products.filter((p: any) => p.id === productId);
    expect(sellable).toHaveLength(1);
    expect(sellable[0].temperature_variants.ice.price).toBe(25000);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId, quantity: 1 }],
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId, quantity: 1, temperature: ['hot', 'ice'] }],
        })
      ).statusCode,
    ).toBe(400);
    await db.client`update outlets set settings=settings || ${db.client.json(
      {
        taxPercent: 0,
        servicePercent: 0,
        discountPresets: [],
        productionPrintMode: 'stations',
        customerAutoPrint: true,
        barAutoPrint: true,
        kitchenAutoPrint: true,
        barCategoryIds: [category],
        kitchenCategoryIds: [],
      },
    )} where organization_id=${organizationId}`;
    const openedShift = await call('POST', '/shifts', { openingCash: 0 });
    expect(openedShift.statusCode, openedShift.body).toBe(200);
    const items = [
      { productId, quantity: 1, temperature: 'hot', note: 'Tanpa gula' },
      { productId, quantity: 1, temperature: 'ice' },
    ];
    const opened = await call('POST', '/table-orders', {
      items,
      deviceId: device,
      orderType: 'dine_in',
      tableNumber: 'TEMP-QA',
      guestCount: 2,
    });
    expect(opened.statusCode, opened.body).toBe(200);
    const orderId = opened.json().id;
    const before =
      await db.client`select ingredient_id,sum(quantity) as balance from inventory_movements where ingredient_id in ${db.client([beans, ice])} group by ingredient_id`;
    expect(before.every((row) => Number(row.balance) === 1000)).toBe(true);
    const updatedPayload = {
      enabled: true,
      variants: {
        hot: { price: 23000, items: [{ ingredientId: beans, quantity: 20 }] },
        ice: {
          price: 27000,
          items: [
            { ingredientId: beans, quantity: 22 },
            { ingredientId: ice, quantity: 180 },
          ],
        },
      },
    };
    const updated = await call(
      'PUT',
      `/products/${productId}/temperatures`,
      updatedPayload,
    );
    expect(updated.statusCode, updated.body).toBe(200);
    expect(updated.json().variants.hot.recipeId).not.toBe(oldHotRecipe);
    const paid = await call('POST', `/table-orders/${orderId}/pay`, {
      deviceId: device,
      method: 'cash',
      tendered: 45000,
      expectedTotal: 45000,
    });
    expect(paid.statusCode, paid.body).toBe(200);
    const savedItems =
      await db.client`select * from order_items where order_id=${orderId} order by product_name_snapshot`;
    expect(savedItems.map((row) => row.product_name_snapshot)).toEqual([
      'Temperature coffee · Hot',
      'Temperature coffee · Ice',
    ]);
    expect(savedItems.map((row) => row.recipe_id)).toEqual([
      oldHotRecipe,
      oldIceRecipe,
    ]);
    expect(savedItems.map((row) => Number(row.unit_price))).toEqual([
      20000, 25000,
    ]);
    const usage =
      await db.client`select ingredient_id,-sum(quantity) as used from inventory_movements where reference_id=${orderId} and type='sale' group by ingredient_id`;
    expect(Number(usage.find((row) => row.ingredient_id === beans)!.used)).toBe(
      36,
    );
    expect(Number(usage.find((row) => row.ingredient_id === ice)!.used)).toBe(
      150,
    );
    const receipt = await call('GET', `/sales/${orderId}/receipt`);
    expect(receipt.statusCode, receipt.body).toBe(200);
    expect(receipt.body).toContain('Temperature coffee · Hot');
    expect(receipt.body).toContain('Temperature coffee · Ice');
    const addon = await call('POST', `/products/${productId}/options`, {
      name: 'Extra shot',
      price: 2000,
      ingredientId: beans,
      quantity: 2,
    });
    expect(addon.statusCode, addon.body).toBe(200);
    const newItems = [{ ...items[0], optionIds: [addon.json().id] }, items[1]];
    const quote = await call('POST', '/sales/quote', {
      items: newItems,
      orderType: 'takeaway',
    });
    expect(quote.statusCode, quote.body).toBe(200);
    expect(quote.json().grandTotal).toBe(52000);
    const takeawayId = randomUUID();
    const checkout = await call('POST', '/sales', {
      transactionId: takeawayId,
      deviceId: device,
      createdAt: new Date().toISOString(),
      items: newItems,
      orderType: 'takeaway',
      method: 'cash',
      tendered: 60000,
      expectedTotal: 52000,
    });
    expect(checkout.statusCode, checkout.body).toBe(200);
    const finalStock =
      await db.client`select ingredient_id,sum(quantity) as balance from inventory_movements where ingredient_id in ${db.client([beans, ice])} group by ingredient_id`;
    expect(
      Number(finalStock.find((row) => row.ingredient_id === beans)!.balance),
    ).toBe(920);
    expect(
      Number(finalStock.find((row) => row.ingredient_id === ice)!.balance),
    ).toBe(670);
    for (const id of [orderId, takeawayId]) {
      const jobs =
        await db.client`select target from print_jobs where order_id=${id}`;
      expect(jobs.map((job) => job.target).sort()).toEqual(['bar', 'customer']);
    }
    const [clock] =
      await db.client`select to_char(now() at time zone 'Asia/Jakarta','YYYY-MM-DD') as day`;
    const report = await call(
      'GET',
      `/reports?from=${clock!.day}&to=${clock!.day}`,
    );
    expect(report.statusCode, report.body).toBe(200);
    expect(report.json().products).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Temperature coffee · Hot' }),
        expect.objectContaining({ name: 'Temperature coffee · Ice' }),
      ]),
    );
    const iceUsage = report
      .json()
      .productMaterials.filter((row: any) => row.ingredient_id === ice);
    expect(iceUsage).toHaveLength(1);
    expect(iceUsage[0].menu).toBe('Temperature coffee · Ice');
    expect(Number(iceUsage[0].quantity)).toBe(330);
    expect(
      (
        await call('PUT', `/products/${productId}/temperatures`, {
          enabled: false,
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId, quantity: 1, temperature: 'hot' }],
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (
        await call('POST', '/sales/quote', {
          items: [{ productId, quantity: 1 }],
        })
      ).json().grandTotal,
    ).toBe(16000);
    expect((await call('GET', `/sales/${orderId}/receipt`)).body).toContain(
      'Temperature coffee · Ice',
    );
  });
  it('records both delivery channels at normal prices with stock, routed prints, reports and unchanged cash', async () => {
    await call('POST', '/shifts', { openingCash: 100000 });
    const currentShift = (await call('GET', '/shifts'))
      .json()
      .shifts.find((row: any) => !row.closed_at);
    expect(currentShift).toBeDefined();
    const beforeCash = (await call('GET', `/shifts/${currentShift.id}`)).json()
      .summary.expectedCash;
    const ing = await call('POST', '/ingredients', {
      name: 'Online fixture ingredient',
      baseUnit: 'g',
      unitCost: 10,
      initialQuantity: 100,
    });
    expect(ing.statusCode, ing.body).toBe(200);
    const ingredientId = ing.json().id;
    const productIds: string[] = [],
      categoryIds: string[] = [];
    for (const [name, price] of [
      ['Online drink', 10000],
      ['Online food', 20000],
    ] as const) {
      const category = await call('POST', '/categories', { name });
      expect(category.statusCode, category.body).toBe(200);
      categoryIds.push(category.json().id);
      const menu = await call('POST', '/products', {
        name,
        price,
        categoryId: category.json().id,
      });
      expect(menu.statusCode, menu.body).toBe(200);
      productIds.push(menu.json().id);
      const recipe = await call('PUT', `/products/${menu.json().id}/recipe`, {
        items: [{ ingredientId, quantity: 1 }],
      });
      expect(recipe.statusCode, recipe.body).toBe(200);
    }
    const me = (await call('GET', '/auth/me')).json();
    await db.client`update outlets set settings=settings || ${db.client.json({ productionPrintMode: 'stations', customerAutoPrint: true, barAutoPrint: true, kitchenAutoPrint: true, barCategoryIds: [categoryIds[0]!], kitchenCategoryIds: [categoryIds[1]!] })}::jsonb where id=${me.user.outletId}`;
    const cart = {
      items: productIds.map((productId) => ({ productId, quantity: 1 })),
    };
    const ordinary = (
      await call('POST', '/sales/quote', { ...cart, orderType: 'takeaway' })
    ).json();
    for (const channel of ['gofood', 'grabfood']) {
      const quote = await call('POST', '/sales/quote', {
        ...cart,
        orderType: channel,
      });
      expect(quote.statusCode, quote.body).toBe(200);
      expect(quote.json().grandTotal).toBe(ordinary.grandTotal);
      const key = randomUUID(),
        orderId = randomUUID();
      const payload = {
        ...cart,
        orderType: channel,
        method: channel,
        tendered: ordinary.grandTotal,
        confirmed: true,
        expectedTotal: ordinary.grandTotal,
        deviceId: device,
        transactionId: orderId,
        createdAt: new Date().toISOString(),
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        const result = await call('POST', '/sales', payload, owner, key);
        expect(result.statusCode, result.body).toBe(200);
        expect(result.json().change).toBe(0);
      }
      const receipt = (await call('GET', `/sales/${orderId}/receipt`)).json();
      expect(receipt.order.order_type).toBe(channel);
      expect(receipt.payments).toHaveLength(1);
      expect(receipt.payments[0].method).toBe(channel);
      const jobs =
        await db.client`select target,payload from print_jobs where order_id=${orderId}`;
      expect(jobs.map((j) => j.target).sort()).toEqual([
        'bar',
        'customer',
        'kitchen',
      ]);
      for (const target of ['bar', 'kitchen']) {
        const job = jobs.find((j) => j.target === target)!;
        expect(job.payload.itemIds).toHaveLength(1);
      }
      const day = new Date().toLocaleDateString('en-CA', {
        timeZone: 'Asia/Jakarta',
      });
      const report = await call(
        'GET',
        `/reports?from=${day}&to=${day}&method=${channel}`,
      );
      expect(report.statusCode, report.body).toBe(200);
      expect(
        report
          .json()
          .rows.some(
            (row: any) => row.id === orderId && row.order_type === channel,
          ),
      ).toBe(true);
      const csv = await call(
        'GET',
        `/reports?from=${day}&to=${day}&method=${channel}&format=csv`,
      );
      expect(csv.body).toContain(channel === 'gofood' ? 'GoFood' : 'GrabFood');
    }
    const stock =
      await db.client`select sum(quantity) as balance from inventory_movements where ingredient_id=${ingredientId}`;
    expect(Number(stock[0]!.balance)).toBe(96);
    const after = (await call('GET', `/shifts/${currentShift.id}`)).json();
    expect(after.summary.expectedCash).toBe(beforeCash);
    expect(
      after.payments.filter((row: any) =>
        ['gofood', 'grabfood'].includes(row.method),
      ),
    ).toHaveLength(2);
    const invalid = await call('POST', '/sales', {
      ...cart,
      orderType: 'gofood',
      method: 'cash',
      tendered: ordinary.grandTotal,
      expectedTotal: ordinary.grandTotal,
      deviceId: device,
      transactionId: randomUUID(),
      createdAt: new Date().toISOString(),
    });
    expect(invalid.statusCode).toBe(400);
    const open = await call('POST', '/table-orders', {
      ...cart,
      orderType: 'grabfood',
      deviceId: device,
    });
    expect(open.statusCode).toBe(400);
  });

  it('consumes takeawayOnly packaging ingredients only on non-dine-in orders and exposes lightweight categories', async () => {
    const cupRes = await call('POST', '/ingredients', {
      name: 'Paper Cup Takeaway',
      baseUnit: 'pcs',
      unitCost: 500,
      initialQuantity: 50,
    });
    expect(cupRes.statusCode, cupRes.body).toBe(200);
    const cupId = cupRes.json().id;

    const coffeeRes = await call('POST', '/ ingredients'.replace(' ', ''), {
      name: 'Biji Kopi Takeaway Test',
      baseUnit: 'g',
      unitCost: 200,
      initialQuantity: 500,
    });
    expect(coffeeRes.statusCode, coffeeRes.body).toBe(200);
    const coffeeId = coffeeRes.json().id;

    const menuRes = await call('POST', '/products', {
      name: 'Kopi Kemasan Test',
      price: 22000,
    });
    expect(menuRes.statusCode, menuRes.body).toBe(200);
    const menuId = menuRes.json().id;

    const recipeRes = await call('PUT', `/products/${menuId}/recipe`, {
      items: [
        { ingredientId: coffeeId, quantity: 10, takeawayOnly: false },
        { ingredientId: cupId, quantity: 1, takeawayOnly: true },
      ],
    });
    expect(recipeRes.statusCode, recipeRes.body).toBe(200);

    const fullCatalog = await call('GET', '/catalog');
    const savedProduct = fullCatalog
      .json()
      .products.find((p: any) => p.id === menuId);
    expect(savedProduct.recipe).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ingredientId: cupId,
          takeawayOnly: true,
        }),
      ]),
    );

    const catsOnly = await call('GET', '/catalog?categoriesOnly=true');
    expect(catsOnly.statusCode).toBe(200);
    expect(catsOnly.json().products).toEqual([]);
    expect(Array.isArray(catsOnly.json().categories)).toBe(true);

    const catsEndpoint = await call('GET', '/categories');
    expect(catsEndpoint.statusCode).toBe(200);
    expect(Array.isArray(catsEndpoint.json().categories)).toBe(true);

    const dineInQuote = await call('POST', '/sales/quote', {
      items: [{ productId: menuId, quantity: 1 }],
      orderType: 'dine_in',
      tableNumber: '9',
    });
    expect(dineInQuote.statusCode, dineInQuote.body).toBe(200);

    const dineInSale = await call('POST', '/sales', {
      items: [{ productId: menuId, quantity: 1 }],
      orderType: 'dine_in',
      tableNumber: '9',
      method: 'cash',
      tendered: dineInQuote.json().grandTotal,
      expectedTotal: dineInQuote.json().grandTotal,
      deviceId: device,
      transactionId: randomUUID(),
      createdAt: new Date().toISOString(),
    });
    expect(dineInSale.statusCode, dineInSale.body).toBe(200);

    let [cupStock] =
      await db.client`select sum(quantity) as balance from inventory_movements where ingredient_id=${cupId}`;
    expect(Number(cupStock!.balance)).toBe(50);

    const takeawaySale = await call('POST', '/sales', {
      items: [{ productId: menuId, quantity: 2 }],
      orderType: 'takeaway',
      method: 'cash',
      tendered: dineInQuote.json().grandTotal * 2,
      expectedTotal: dineInQuote.json().grandTotal * 2,
      deviceId: device,
      transactionId: randomUUID(),
      createdAt: new Date().toISOString(),
    });
    expect(takeawaySale.statusCode, takeawaySale.body).toBe(200);

    [cupStock] =
      await db.client`select sum(quantity) as balance from inventory_movements where ingredient_id=${cupId}`;
    expect(Number(cupStock!.balance)).toBe(48);

    const settings = (await call('GET', '/settings')).json().settings;
    const update = await call('PUT', '/settings', { ...settings, allowNegativeStock: true });
    expect(update.statusCode, update.body).toBe(200);
    await db.client`update ingredients set requires_expiry=true where id=${cupId}`;
    const shortfallCart = {
      items: [{ productId: menuId, quantity: 49 }],
      orderType: 'takeaway',
    };
    const quote = await call('POST', '/sales/quote', shortfallCart);
    expect(quote.statusCode, quote.body).toBe(200);
    const total = quote.json().grandTotal;
    const saleId = randomUUID();
    const shortfallSale = await call('POST', '/sales', {
      ...shortfallCart,
      method: 'cash',
      tendered: total,
      expectedTotal: total,
      deviceId: device,
      transactionId: saleId,
      createdAt: new Date().toISOString(),
    });
    expect(shortfallSale.statusCode, shortfallSale.body).toBe(200);
    const [shortfall] = await db.client`
      select batch_id,quantity from inventory_movements
      where ingredient_id=${cupId} and reference_id=${saleId} and type='sale'
    `;
    expect(shortfall?.batch_id).toBeNull();
    expect(Number(shortfall?.quantity)).toBe(-49);
    const [remaining] = await db.client`select sum(quantity) as balance from inventory_movements where ingredient_id=${cupId}`;
    expect(Number(remaining?.balance)).toBe(-1);
  });
});
