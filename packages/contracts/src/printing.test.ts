import { describe, expect, it } from 'vitest';
import { availablePrintTargets } from './printing';

const settings = {
  productionPrintMode: 'stations',
  barCategoryIds: ['drink'],
  kitchenCategoryIds: ['food', 'snack'],
};

describe('print destinations from ordered menu categories', () => {
  it.each([
    [['drink'], ['customer', 'bar']],
    [['food'], ['customer', 'kitchen']],
    [['snack'], ['customer', 'kitchen']],
    [
      ['drink', 'snack'],
      ['customer', 'bar', 'kitchen'],
    ],
    [
      ['drink', 'drink'],
      ['customer', 'bar'],
    ],
    [['unmapped', null], ['customer']],
    [[], ['customer']],
  ])('routes category list %j to %j', (categories, expected) => {
    expect(availablePrintTargets(categories, settings)).toEqual(expected);
  });
  it('keeps the legacy staff target only for nonempty legacy orders', () => {
    expect(availablePrintTargets([null], {})).toEqual(['customer', 'staff']);
    expect(availablePrintTargets([], {})).toEqual(['customer']);
  });
});
