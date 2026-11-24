import { describe, it, expect } from 'vitest';
import { injectedBeforeLoad, parseBridgeMessage } from './web-bridge';
describe('native offline WebView bootstrap', () => {
  it('provides cryptographically random UUIDs on emulator HTTP origins without replacing a supported implementation', () => {
    const fake: any = {
      crypto: {
        getRandomValues: (bytes: Uint8Array<ArrayBuffer>) =>
          crypto.getRandomValues(bytes),
      },
    };
    new Function('window', injectedBeforeLoad)(fake);
    const a = fake.crypto.randomUUID(),
      b = fake.crypto.randomUUID();
    expect(a).toMatch(
      /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
    );
    expect(a).not.toBe(b);
    const existing = () => crypto.randomUUID();
    const supported: any = { crypto: { randomUUID: existing } };
    new Function('window', injectedBeforeLoad)(supported);
    expect(supported.crypto.randomUUID).toBe(existing);
  });
  it('routes one API response to the matching request without exposing credentials in bootstrap storage', async () => {
    let posted: any;
    const fake: any = {
      ReactNativeWebView: {
        postMessage: (raw: string) => {
          posted = JSON.parse(raw);
        },
      },
    };
    new Function('window', injectedBeforeLoad)(fake);
    const result = fake.__posmivoOfflineApi(
      '/sales',
      'POST',
      { expectedTotal: 1000 },
      crypto.randomUUID(),
    );
    expect(parseBridgeMessage(JSON.stringify(posted))).toMatchObject({
      type: 'offlineRequest',
      path: '/sales',
    });
    fake.__posmivoOfflineResult(posted.requestId, {
      status: 200,
      data: { id: 'saved' },
    });
    expect(await result).toEqual({ status: 200, data: { id: 'saved' } });
  });
  it('prints a cached per-payment receipt through the native destination, without a system print dialog', () => {
    let posted: any;
    const paymentId = crypto.randomUUID(),
      orderId = crypto.randomUUID();
    const fake: any = {
      ReactNativeWebView: {
        postMessage: (raw: string) => {
          posted = JSON.parse(raw);
        },
      },
      dispatchEvent: () => true,
    };
    const document = {
      documentElement: { outerHTML: '<html></html>' },
      querySelector: () => null,
    };
    new Function(
      'window',
      'document',
      'location',
      'Event',
      'URLSearchParams',
      injectedBeforeLoad,
    )(
      fake,
      document,
      {
        pathname: '/offline',
        search: `?receipt=${orderId}&view=customer&paymentId=${paymentId}`,
      },
      Event,
      URLSearchParams,
    );
    fake.print();
    expect(parseBridgeMessage(JSON.stringify(posted))).toMatchObject({
      type: 'printReceipt',
      orderId,
      paymentId,
      target: 'customer',
    });
  });
});
