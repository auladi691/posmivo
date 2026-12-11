import { afterEach, expect, it, vi } from 'vitest';
import { resendEmailCode } from './email-code.js';

afterEach(() => vi.unstubAllGlobals());

it('sends the verification code to the chosen recipient and rejects provider failures', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: 'fixture-message' }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }));
  vi.stubGlobal('fetch', fetch);
  const send = resendEmailCode('fixture-key', 'sender@example.test');
  await send('owner@example.test', 'register', '012345');
  const [url, request] = fetch.mock.calls[0]!;
  expect(url).toBe('https://api.resend.com/emails');
  expect(request.headers.Authorization).toBe('Bearer fixture-key');
  expect(JSON.parse(request.body)).toMatchObject({ to: ['owner@example.test'], from: 'Posmivo <sender@example.test>', text: expect.stringContaining('012345') });
  await expect(send('owner@example.test', 'recover', '123456')).rejects.toThrow('belum diterima');
});
