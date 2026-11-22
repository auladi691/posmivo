import { describe, expect, it } from 'vitest';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { settingsSchema } from './core.js';
import { paymentFields, preparePayments } from './payment.js';

const qrisId = '11111111-1111-4111-8111-111111111111';
const edcId = '22222222-2222-4222-8222-222222222222';
const req = {
  user: { features: ['payments.cash', 'payments.qris_static'] },
} as FastifyRequest;
const settings = settingsSchema.parse({
  name: 'Test',
  qrisLabel: 'QRIS Posmivo',
  qrisImageUrl: '/images/qris.png',
  paymentAccounts: [
    {
      id: qrisId,
      label: 'QRIS BCA',
      method: 'qris_static',
      imageUrl: '/images/qris.png',
    },
    { id: edcId, label: 'EDC BRI', method: 'edc' },
  ],
});
const parse = (input: unknown) => z.object(paymentFields).parse(input);
const mixed = (method = 'qris_static') => ({
  method: 'mixed',
  tendered: 50000,
  payments: [
    { method: 'cash', amount: 20000, tendered: 50000 },
    {
      method,
      amount: 47000,
      tendered: 47000,
      confirmed: true,
      accountId: method === 'edc' ? edcId : qrisId,
    },
  ],
});
describe('payment allocation', () => {
  it.each(['gofood', 'grabfood'])(
    'records %s separately from cash and rejects mismatched channels',
    (method) => {
      const input = parse({ method, tendered: 20000, confirmed: true });
      const parts = preparePayments(req, input, 20000, settings, method);
      expect(parts).toHaveLength(1);
      expect(parts[0]).toMatchObject({
        method,
        amount: 20000,
        tendered: 20000,
        providerName: method === 'gofood' ? 'GoFood' : 'GrabFood',
      });
      expect(() =>
        preparePayments(req, input, 20000, settings, 'takeaway'),
      ).toThrow();
      expect(() =>
        preparePayments(
          req,
          input,
          20000,
          settings,
          method === 'gofood' ? 'grabfood' : 'gofood',
        ),
      ).toThrow();
      expect(() =>
        preparePayments(
          req,
          parse({ method: 'cash', tendered: 20000 }),
          20000,
          settings,
          method,
        ),
      ).toThrow();
      expect(() =>
        preparePayments(
          req,
          parse({ method, tendered: 20000 }),
          20000,
          settings,
          method,
        ),
      ).toThrow();
    },
  );
  it.each(['qris_static', 'edc'])(
    'accepts cash plus %s with a provider snapshot',
    (method) => {
      const parts = preparePayments(req, parse(mixed(method)), 67000, settings);
      expect(parts.map((p) => p.amount)).toEqual([20000, 47000]);
      expect(parts[1]!.providerName).toBe(
        method === 'edc' ? 'EDC BRI' : 'QRIS BCA',
      );
    },
  );
  it('keeps legacy QRIS requests compatible', () => {
    const result = preparePayments(
      req,
      parse({ method: 'qris_static', tendered: 0, confirmed: true }),
      20000,
      settings,
    );
    expect(result[0]!.tendered).toBe(20000);
    expect(result[0]!.providerName).toBe('QRIS Posmivo');
  });
  it.each([1, 67001])(
    'rejects allocations that do not equal total %s',
    (total) => {
      expect(() =>
        preparePayments(req, parse(mixed()), total, settings),
      ).toThrow();
    },
  );
  it('rejects unconfirmed payments, insufficient cash and wrong providers', () => {
    for (const change of [
      { confirmed: false },
      { accountId: edcId },
      { tendered: 48000 },
    ]) {
      const input = mixed();
      Object.assign(input.payments[1]!, change);
      expect(() =>
        preparePayments(req, parse(input), 67000, settings),
      ).toThrow();
    }
    const input = mixed();
    input.payments[0]!.tendered = 19999;
    expect(() => preparePayments(req, parse(input), 67000, settings)).toThrow();
  });
  it('rejects duplicate methods, zero split and disabled features', () => {
    const duplicate = mixed();
    duplicate.payments[1]!.method = 'cash';
    expect(() =>
      preparePayments(req, parse(duplicate), 67000, settings),
    ).toThrow();
    const zero = mixed();
    zero.payments[0]!.amount = 0;
    zero.payments[1]!.amount = 67000;
    expect(() => preparePayments(req, parse(zero), 67000, settings)).toThrow();
    expect(() =>
      preparePayments(
        { user: { features: [] } } as unknown as FastifyRequest,
        parse(mixed()),
        67000,
        settings,
      ),
    ).toThrow();
  });
  it('requires a configured EDC and explicit allocation for mixed', () => {
    expect(() =>
      preparePayments(
        req,
        parse({ method: 'edc', tendered: 20000, confirmed: true }),
        20000,
        settings,
      ),
    ).toThrow();
    expect(() =>
      preparePayments(
        req,
        parse({ method: 'mixed', tendered: 20000 }),
        20000,
        settings,
      ),
    ).toThrow();
  });
  it('rejects invalid account settings', () => {
    for (const paymentAccounts of [
      [{ id: qrisId, label: 'QRIS', method: 'qris_static' }],
      [settings.paymentAccounts[0], settings.paymentAccounts[0]],
      [
        {
          id: qrisId,
          label: 'QRIS',
          method: 'qris_static',
          imageUrl: 'javascript:alert(1)',
        },
      ],
    ])
      expect(
        settingsSchema.safeParse({ name: 'Test', paymentAccounts }).success,
      ).toBe(false);
  });
});
