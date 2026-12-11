// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { applyOperationalReset } from './operational-reset';

const context = {
  organization: { id: 'org-1' },
  outlets: [{ id: 'outlet-1' }],
  operationalResetAt: '2026-10-31T00:00:00.000Z',
};
describe('go-live reset on a tablet', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  it('removes old operational data across users but preserves connection and unrelated outlet data', () => {
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of [
        'pos-cart-owner-outlet-1',
        'pos-draft-cashier-outlet-1',
        'pos-pending-manager-outlet-1',
        'pos-offline-open-orders-cashier-outlet-1',
        'posmivo:data:v1:old-catalog',
      ])
        storage.setItem(key, 'old');
      storage.setItem('pos-draft-user-outlet-2', 'keep');
      storage.setItem('pos-device-outlet-1', 'device');
      storage.setItem('printer-settings-outlet-1', 'printer');
      storage.setItem('pos-notification-sound', 'on');
    }
    expect(applyOperationalReset(context, localStorage, sessionStorage)).toBe(
      true,
    );
    for (const storage of [localStorage, sessionStorage]) {
      expect(storage.getItem('pos-draft-cashier-outlet-1')).toBeNull();
      expect(
        storage.getItem('pos-offline-open-orders-cashier-outlet-1'),
      ).toBeNull();
      expect(storage.getItem('pos-pending-manager-outlet-1')).toBeNull();
      expect(storage.getItem('posmivo:data:v1:old-catalog')).toBeNull();
      expect(storage.getItem('pos-draft-user-outlet-2')).toBe('keep');
      expect(storage.getItem('pos-device-outlet-1')).toBe('device');
      expect(storage.getItem('printer-settings-outlet-1')).toBe('printer');
      expect(storage.getItem('pos-notification-sound')).toBe('on');
    }
  });
  it('does not delete operational drafts created after the reset has already been applied', () => {
    applyOperationalReset(context, localStorage, sessionStorage);
    localStorage.setItem('pos-draft-cashier-outlet-1', 'new order');
    expect(applyOperationalReset(context, localStorage, sessionStorage)).toBe(
      false,
    );
    expect(localStorage.getItem('pos-draft-cashier-outlet-1')).toBe(
      'new order',
    );
  });
  it('ignores missing/invalid markers and contexts without an outlet', () => {
    localStorage.setItem('pos-draft-cashier-outlet-1', 'keep');
    for (const input of [
      { ...context, operationalResetAt: undefined },
      { ...context, operationalResetAt: 'bad' },
      { ...context, outlets: [] },
    ])
      expect(applyOperationalReset(input, localStorage, sessionStorage)).toBe(
        false,
      );
    expect(localStorage.getItem('pos-draft-cashier-outlet-1')).toBe('keep');
  });
});
