/**
 * Estate sale price rounding, to the nearest step for the price band.
 * Under $5 is left alone; $5–$49 → $5; $50–$99 → $10; $100–$499 → $20; $500+ → $25.
 * Keep in step with src/lib/roundPrice.js.
 */
export function roundPrice(value: any) {
  const price = Number(value);
  if (!(price >= 5)) return value;
  const step = price < 50 ? 5 : price < 100 ? 10 : price < 500 ? 20 : 25;
  return Math.round(price / step) * step;
}