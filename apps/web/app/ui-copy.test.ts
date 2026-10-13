import { describe, expect, it } from 'vitest';
import { permissions, roles } from '@pos/contracts';
import {
  permissionLabels,
  requestFailure,
  roleLabels,
  validationDetail,
} from './ui-copy';

describe('bahasa antarmuka', () => {
  it('memberi nama Indonesia pada semua peran dan izin', () => {
    for (const role of roles) expect(roleLabels[role]).toBeTruthy();
    for (const permission of permissions)
      expect(permissionLabels[permission]).toBeTruthy();
  });
  it('tidak menampilkan rincian internal saat server gagal', () => {
    expect(requestFailure(500, 'SQL connection failed')).not.toContain('SQL');
    expect(requestFailure(500)).toContain('Coba lagi');
  });
  it('mempertahankan pesan bisnis dari server', () => {
    expect(requestFailure(409, 'Stok susu tidak cukup.')).toBe(
      'Stok susu tidak cukup.',
    );
  });
  it('memberi petunjuk saat pesan server tidak tersedia', () => {
    expect(requestFailure(401)).toContain('Masuk kembali');
    expect(requestFailure(403)).toContain('Hubungi pemilik');
    expect(requestFailure(400)).toContain('Periksa isian');
  });
  it('menyederhanakan pesan validasi tanpa mengarang batas', () => {
    expect(
      validationDetail(
        'password',
        'Too small: expected string to have >=8 characters',
      ),
    ).toBe('Kata sandi: minimal 8 karakter.');
    expect(validationDetail('email', 'Invalid email address')).toContain(
      'email yang valid',
    );
    expect(
      validationDetail('price', 'Too small: expected number to be >=0'),
    ).toContain('Harga:');
  });
});
