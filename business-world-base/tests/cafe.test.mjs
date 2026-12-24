import assert from 'node:assert/strict';
import { CAFE_MENU, purchaseCafeDrink } from '../src/cafe-orders.ts';

assert.equal(CAFE_MENU.length, 3);
assert.deepEqual(CAFE_MENU.map(item => item.price), [1.5, 2, 2.5]);

const latte = purchaseCafeDrink(10, 'latte-macchiato');
assert.equal(latte.ok, true);
assert.equal(latte.charged, 2);
assert.equal(latte.balance, 8);
assert.equal(latte.order.name, 'Latte Macchiato');

const cappuccino = purchaseCafeDrink(2.5, 'cappuccino');
assert.equal(cappuccino.ok, true);
assert.equal(cappuccino.balance, 0);

const insufficient = purchaseCafeDrink(1.99, 'latte-macchiato');
assert.equal(insufficient.ok, false);
assert.equal(insufficient.reason, 'insufficient-funds');
assert.equal(insufficient.balance, 1.99);
assert.equal(purchaseCafeDrink(1.999, 'latte-macchiato').reason, 'insufficient-funds', 'fractional cents must never round up into an affordable purchase');

const invalidItem = purchaseCafeDrink(20, 'gold-plated-coffee');
assert.equal(invalidItem.ok, false);
assert.equal(invalidItem.reason, 'unknown-item');
assert.equal(invalidItem.balance, 20);

for (const balance of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
  assert.equal(purchaseCafeDrink(balance, 'coffee').reason, 'invalid-balance');
}

const repeated = purchaseCafeDrink(1.5, 'coffee');
assert.equal(repeated.ok, true);
assert.equal(repeated.balance, 0);
assert.equal(purchaseCafeDrink(repeated.balance, 'coffee').reason, 'insufficient-funds');
console.log('PASS café payments: catalog validation, exact cents, sufficient/insufficient balance, invalid balances and repeat-purchase guard');
