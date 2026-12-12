import type { Row } from './lib';

export const activeOrder = (order: Row) =>
  order.status === 'paid' ||
  (order.status === 'open' && order.order_type === 'dine_in');

export const needsFulfillment = (order: Row) =>
  activeOrder(order) && order.fulfillment !== 'served';
