// Re-exports the real ONS / Land Registry data fetched by scripts/fetch-prices.mjs.
// To refresh: `node scripts/fetch-prices.mjs`
export { PRICES, REGION_NAMES, pctChangeSince2015 } from "./prices.generated";
export type { PricePoint } from "./prices.generated";
