// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from './lib';
import { submitShiftAttempt } from './shift-attempt';

vi.mock('./lib', () => ({ api: vi.fn() }));

const path = '/shifts/shift-1/cash';
const body = { amount: -25000, reason: 'Beli es' };

beforeEach(() => {
  localStorage.clear();
  vi.mocked(api).mockReset();
});

it('retries a lost cash-movement response with the original key', async () => {
  const movements = new Map<string, number>();
  vi.mocked(api).mockImplementation(async (_, __, request, key) => {
    movements.set(key!, (request as typeof body).amount);
    if (vi.mocked(api).mock.calls.length === 1)
      throw new Error('Respons putus');
  });

  await expect(submitShiftAttempt('kasir:outlet', path, body)).rejects.toThrow(
    'Respons putus',
  );
  await expect(
    submitShiftAttempt('kasir:outlet', path, { ...body, amount: -50000 }),
  ).rejects.toThrow('Kirim ulang isian yang sama');
  await submitShiftAttempt('kasir:outlet', path, body);
  expect(vi.mocked(api).mock.calls[1]?.[3]).toBe(
    vi.mocked(api).mock.calls[0]?.[3],
  );
  expect([...movements.values()]).toEqual([-25000]);
  await submitShiftAttempt('kasir:outlet', path, body);
  expect([...movements.values()]).toEqual([-25000, -25000]);
});

it('allows entry corrections after a definite rejection', async () => {
  vi.mocked(api).mockRejectedValueOnce(
    Object.assign(new Error('Periksa nominal'), { status: 400 }),
  );
  await expect(submitShiftAttempt('kasir:outlet', path, body)).rejects.toThrow(
    'Periksa nominal',
  );
  await submitShiftAttempt('kasir:outlet', path, { ...body, amount: -20000 });
  expect(vi.mocked(api).mock.calls[1]?.[3]).not.toBe(
    vi.mocked(api).mock.calls[0]?.[3],
  );
});
