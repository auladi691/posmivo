import { describe, expect, it } from 'vitest';
import { canManagePrinterSettings } from './printer-access';

describe('akses pengaturan printer tablet', () => {
  it.each(['owner', 'manager'])(
    'mengizinkan %s dengan izin pengaturan',
    (role) => {
      expect(
        canManagePrinterSettings({
          user: { role, permissions: ['settings.manage'] },
        }),
      ).toBe(true);
    },
  );

  it.each(['cashier', 'staff', 'waiter'])(
    'menolak peran operasional %s',
    (role) => {
      expect(
        canManagePrinterSettings({
          user: { role, permissions: ['settings.manage'] },
        }),
      ).toBe(false);
    },
  );

  it('menolak manager tanpa izin pengaturan dan sesi kosong', () => {
    expect(
      canManagePrinterSettings({ user: { role: 'manager', permissions: [] } }),
    ).toBe(false);
    expect(canManagePrinterSettings(null)).toBe(false);
  });
});
