import { describe, expect, it } from 'vitest';
import { notificationEventForRole } from './notifications.js';

const row = (action: string, status?: string) => ({
  action,
  metadata: status ? { status } : {},
  order_number: 'M-TEST123',
  order_type: 'dine_in',
  table_number: '4',
  customer_name: 'Rani',
  display_name: 'QA',
});

describe('notification role routing', () => {
  it('routes new orders to kitchen and supervisors only', () => {
    for (const role of ['owner', 'manager', 'staff'] as const)
      expect(
        notificationEventForRole(row('table_order.opened'), role)?.kind,
      ).toBe('order_new');
    for (const role of ['cashier', 'waiter'] as const)
      expect(
        notificationEventForRole(row('table_order.opened'), role),
      ).toBeNull();
  });

  it('uses human-readable order context instead of an internal order number', () => {
    const event = notificationEventForRole(
      {
        ...row('order.fulfillment', 'ready'),
        table_number: '',
        customer_name: '',
        order_type: 'takeaway',
      },
      'waiter',
    );
    expect(event?.message).toContain('Pesanan bawa pulang');
    expect(event?.message).not.toContain('M-TEST123');
  });

  it('routes ready orders to handoff roles, not kitchen staff', () => {
    for (const role of ['owner', 'manager', 'cashier', 'waiter'] as const)
      expect(
        notificationEventForRole(row('order.fulfillment', 'ready'), role)?.kind,
      ).toBe('order_ready');
    expect(
      notificationEventForRole(row('order.fulfillment', 'ready'), 'staff'),
    ).toBeNull();
  });

  it('keeps shift and reversal alerts with supervisors', () => {
    for (const action of ['shift.closed', 'sale.refund']) {
      expect(notificationEventForRole(row(action), 'owner')).not.toBeNull();
      expect(notificationEventForRole(row(action), 'manager')).not.toBeNull();
      for (const role of ['cashier', 'staff', 'waiter'] as const)
        expect(notificationEventForRole(row(action), role)).toBeNull();
    }
  });

  it('uses an action-specific cancellation message', () => {
    const event = notificationEventForRole(
      row('table_order.cancelled'),
      'owner',
    );
    expect(event?.message).toContain('dibatalkan oleh QA');
    expect(event?.message).not.toContain('diperbarui');
  });

  it('routes full and partial payment summaries to supervisors', () => {
    const payment = {
      ...row('table_order.split_paid'),
      metadata: {
        paidAmount: 50_000,
        remainingTotal: 25_000,
        method: 'qris',
      },
    };
    for (const role of ['owner', 'manager'] as const) {
      const event = notificationEventForRole(payment, role);
      expect(event?.kind).toBe('payment_partial');
      expect(event?.message).toContain('Sisa tagihan');
      expect(event?.message).toContain('QRIS');
    }
    for (const role of ['cashier', 'staff', 'waiter'] as const)
      expect(notificationEventForRole(payment, role)).toBeNull();
  });
});
