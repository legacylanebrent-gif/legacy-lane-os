/**
 * Estate sale price rounding, to the nearest step for the price band.
 * Under $5 is left alone; $5–$49 → $5; $50–$99 → $10; $100–$499 → $20; $500+ → $25.
 * Used for what the screen shows. Keep in step with base44/shared/roundPrice.ts.
 */
export function roundPrice(value) {
  const price = Number(value);
  if (!(price >= 5)) return value;
  const step = price < 50 ? 5 : price < 100 ? 10 : price < 500 ? 20 : 25;
  return Math.round(price / step) * step;
}