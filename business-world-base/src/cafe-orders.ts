export type CafeMenuItem = Readonly<{ id: string; name: string; price: number }>;
export const CAFE_MENU: readonly CafeMenuItem[] = Object.freeze([
  Object.freeze({ id: 'coffee', name: 'Kaffee', price: 1.5 }),
  Object.freeze({ id: 'latte-macchiato', name: 'Latte Macchiato', price: 2 }),
  Object.freeze({ id: 'cappuccino', name: 'Cappuccino', price: 2.5 }),
]);

export type CafePaymentResult =
  | { ok: true; balance: number; charged: number; order: CafeMenuItem }
  | { ok: false; balance: number; reason: 'invalid-balance' | 'unknown-item' | 'insufficient-funds' };

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Deterministic purchase rule: only catalogued drinks can be bought and balance never goes negative. */
export function purchaseCafeDrink(balance: number, itemId: string): CafePaymentResult {
  if (!Number.isFinite(balance) || balance < 0) {
    return { ok: false, balance: 0, reason: 'invalid-balance' };
  }
  const order = CAFE_MENU.find(item => item.id === itemId);
  if (!order) return { ok: false, balance: cents(balance), reason: 'unknown-item' };
  const current = Math.floor((balance + Number.EPSILON) * 100) / 100;
  if (current < order.price) {
    return { ok: false, balance: current, reason: 'insufficient-funds' };
  }
  return { ok: true, balance: cents(current - order.price), charged: order.price, order };
}
