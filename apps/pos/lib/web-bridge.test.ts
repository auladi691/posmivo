import { describe, expect, it, vi } from 'vitest';
import {
  injectedBeforeLoad,
  parseBridgeMessage,
  withBaseHref,
} from './web-bridge';

const orderId = '0b6f9a52-3f7e-4f8f-9d55-2a4c4d0f1b10';

describe('jembatan web ke Android', () => {
  it.each(['bar', 'kitchen'])(
    'preserves the %s destination in manual print commands',
    (target) => {
      expect(
        parseBridgeMessage(
          JSON.stringify({ type: 'printReceipt', orderId, target }),
        ),
      ).toMatchObject({ type: 'printReceipt', orderId, target });
    },
  );
  it('lets the topmost web dialog handle Back before app navigation', () => {
    const postMessage = vi.fn();
    const appNavigation = vi.fn(() => true);
    const cancel = vi.fn((event: Event) => {
      event.preventDefault();
      return false;
    });
    const close = vi.fn();
    const windowMock: Record<string, any> = {
      ReactNativeWebView: { postMessage },
      dispatchEvent: appNavigation,
    };
    const first = { dispatchEvent: vi.fn(), close: vi.fn() };
    const top = { dispatchEvent: cancel, close };
    const documentMock = { querySelectorAll: () => [first, top] };
    new Function('window', 'document', 'Event', injectedBeforeLoad)(
      windowMock,
      documentMock,
      Event,
    );
    windowMock.__posmivoHandleBack(7);
    expect(cancel).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'cancel', cancelable: true }),
    );
    expect(close).not.toHaveBeenCalled();
    expect(first.dispatchEvent).not.toHaveBeenCalled();
    expect(appNavigation).not.toHaveBeenCalled();
    expect(JSON.parse(postMessage.mock.calls[0][0])).toEqual({
      type: 'backResult',
      requestId: 7,
      handled: true,
    });
  });

  it('falls back only when web navigation has not handled Back', () => {
    const postMessage = vi.fn();
    const windowMock: Record<string, any> = {
      ReactNativeWebView: { postMessage },
      dispatchEvent: vi.fn(() => false),
    };
    new Function('window', 'document', 'Event', injectedBeforeLoad)(
      windowMock,
      { querySelectorAll: () => [] },
      Event,
    );
    windowMock.__posmivoHandleBack(8);
    expect(parseBridgeMessage(postMessage.mock.calls[0][0])).toEqual({
      type: 'backResult',
      requestId: 8,
      handled: true,
    });
    windowMock.dispatchEvent.mockReturnValue(true);
    windowMock.__posmivoHandleBack(9);
    expect(parseBridgeMessage(postMessage.mock.calls[1][0])).toEqual({
      type: 'backResult',
      requestId: 9,
      handled: false,
    });
    expect(
      parseBridgeMessage(
        '{"type":"backResult","requestId":9,"handled":"false"}',
      ),
    ).toBeNull();
  });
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
        'https://posmivo.test',
      ),
    ).toBe(
      '<html><head lang="id"><base href="https://posmivo.test/"><title>x</title></head></html>',
    );
    expect(withBaseHref('<p>x</p>', 'https://posmivo.test')).toBe(
      '<base href="https://posmivo.test/"><p>x</p>',
    );
  });
});
