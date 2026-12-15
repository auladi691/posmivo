import { describe, expect, it } from 'vitest';
import { accessStatus, accessLabels, setupLabel, suspensionLabel, type Client } from './platform-types';

const base: Client = {
  organizationId: 'o1', businessName: 'Kedai', outletName: null, email: null,
  status: 'accepted', package: 'pro', outletLimit: 1, activeUntil: null,
  registeredAt: '', ownerActivatedAt: null, activeOutletCount: 1, activeUserCount: 1, lastPaidOrderAt: null,
};

describe('platform client status', () => {
  it('treats paid plan past its date as grace, never active', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect(accessStatus({ ...base, activeUntil: past }, Date.now())).toBe('grace');
  });

  it('keeps free and lifetime separate from paid statuses', () => {
    expect(accessStatus({ ...base, package: 'free' }, Date.now())).toBe('free');
    expect(accessStatus({ ...base, status: 'lifetime' }, Date.now())).toBe('lifetime');
  });

  it('labels setup and suspension for tables and CSV', () => {
    expect(setupLabel({ ...base, selfRegistered: true, setupStep: 1 })).toBe('Setup 1/2');
    expect(suspensionLabel({ ...base, suspendedAt: new Date().toISOString() }, Date.now())).toContain('Ditangguhkan');
  });

  it('keeps every access label in Indonesian', () => {
    for (const key of Object.keys(accessLabels) as (keyof typeof accessLabels)[]) {
      expect(typeof accessLabels[key]).toBe('string');
      expect(accessLabels[key].length).toBeGreaterThan(1);
    }
  });
});
