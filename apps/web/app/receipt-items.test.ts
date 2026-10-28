import { describe, expect, it } from 'vitest';
import { receiptItemsForTarget, receiptPrintTargets } from './receipt-items';

const items = [
  { id: 'dimsum', category_id: 'snack' },
  { id: 'lemonade', category_id: 'cold-drink' },
  { id: 'coffee', category_id: 'coffee' },
  { id: 'other', category_id: null },
];
const routing = {
  productionPrintMode: 'stations',
  barCategoryIds: ['cold-drink', 'coffee'],
  kitchenCategoryIds: ['snack'],
};

describe('receipt preview station contents', () => {
  it('offers only populated tickets, including a scoped round of a mixed order', () => {
    expect(receiptPrintTargets(items, routing)).toEqual([
      'customer',
      'bar',
      'kitchen',
    ]);
    expect(receiptPrintTargets(items, routing, ['lemonade'])).toEqual([
      'customer',
      'bar',
    ]);
    expect(receiptPrintTargets(items, routing, ['dimsum'])).toEqual([
      'customer',
      'kitchen',
    ]);
    expect(receiptPrintTargets(items, routing, ['other'])).toEqual([
      'customer',
    ]);
  });
  it('shows only drinks on the bar ticket and only snacks on the kitchen ticket', () => {
    expect(
      receiptItemsForTarget(items, 'bar', routing).map((i) => i.id),
    ).toEqual(['lemonade', 'coffee']);
    expect(
      receiptItemsForTarget(items, 'kitchen', routing).map((i) => i.id),
    ).toEqual(['dimsum']);
  });
  it('keeps the whole order on the customer receipt', () => {
    expect(
      receiptItemsForTarget(items, 'customer', routing, ['lemonade']),
    ).toEqual(items);
  });
  it('does not let an explicit item list include another station category', () => {
    expect(
      receiptItemsForTarget(items, 'bar', routing, ['dimsum', 'lemonade']),
    ).toEqual([items[1]]);
  });
  it('does not show all items when a station has no category mapping', () => {
    expect(receiptItemsForTarget(items, 'bar', {})).toEqual([]);
  });
  it('preserves scoped legacy staff tickets', () => {
    expect(receiptItemsForTarget(items, 'staff', {}, ['dimsum'])).toEqual([
      items[0],
    ]);
  });
});
