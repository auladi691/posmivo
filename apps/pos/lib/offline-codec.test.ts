import { describe, it, expect } from 'vitest';
import { encodeOfflineDocument, decodeOfflineDocument } from './offline-codec';
describe('offline document image deduplication', () => {
  it('stores repeated receipt logos only once without changing the decoded data', () => {
    const image = 'data:image/webp;base64,' + 'A'.repeat(10000),
      value = {
        orders: Array.from({ length: 50 }, () => ({
          receipt_settings: { logoUrl: image },
          payments: [
            {
              receipt_snapshot: {
                order: { receipt_settings: { logoUrl: image } },
              },
            },
          ],
        })),
      };
    const saved = encodeOfflineDocument(value);
    expect(saved.length).toBeLessThan(25000);
    expect(decodeOfflineDocument(saved)).toEqual(value);
  });
  it('does not interpret user text or ordinary objects as asset references', () => {
    const value = {
      note: 'posmivo:asset:0',
      __posmivoLongString: 0,
      items: [{ note: 'Text' }],
    };
    expect(decodeOfflineDocument(encodeOfflineDocument(value))).toEqual(value);
  });
  it('keeps documents written before image packing readable', () => {
    expect(decodeOfflineDocument('{"version":1}')).toEqual({ version: 1 });
  });
});
