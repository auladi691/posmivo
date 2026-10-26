import { describe, expect, it } from 'vitest';
import { parseBridgeMessage, withBaseHref } from './web-bridge';

const orderId = '0b6f9a52-3f7e-4f8f-9d55-2a4c4d0f1b10';

describe('jembatan web ke Android', () => {
  it('menerima perintah cetak struk dari halaman web', () => {
    expect(
      parseBridgeMessage(
        JSON.stringify({
          type: 'printReceipt',
          orderId,
          target: 'staff',
          itemIds: ['a', 2, 'b'],
          html: '<html></html>',
        }),
      ),
    ).toEqual({
      type: 'printReceipt',
      orderId,
      target: 'staff',
      itemIds: ['a', 'b'],
      html: '<html></html>',
    });
  });

  it('menolak pesan yang tidak dikenal atau ID pesanan tidak valid', () => {
    expect(parseBridgeMessage('bukan json')).toBeNull();
    expect(
      parseBridgeMessage(JSON.stringify({ type: 'hapusData' })),
    ).toBeNull();
    expect(
      parseBridgeMessage(
        JSON.stringify({ type: 'printReceipt', orderId: '../admin' }),
      ),
    ).toBeNull();
    expect(
      parseBridgeMessage(JSON.stringify({ type: 'printHtml', html: '' })),
    ).toBeNull();
  });

  it('target selain staf selalu dianggap struk pelanggan', () => {
    expect(
      parseBridgeMessage(
        JSON.stringify({ type: 'printReceipt', orderId, target: 'x' }),
      ),
    ).toMatchObject({ target: 'customer', itemIds: [] });
  });

  it('menambahkan base URL agar CSS web tetap terpakai saat dicetak', () => {
    expect(
      withBaseHref(
        '<html><head lang="id"><title>x</title></head></html>',
        'https://halmit.test',
      ),
    ).toBe(
      '<html><head lang="id"><base href="https://halmit.test/"><title>x</title></head></html>',
    );
    expect(withBaseHref('<p>x</p>', 'https://halmit.test')).toBe(
      '<base href="https://halmit.test/"><p>x</p>',
    );
  });
});
