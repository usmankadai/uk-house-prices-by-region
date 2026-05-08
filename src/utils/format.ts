export const gbp = (n: number): string =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(n);

export const pct = (n: number): string =>
  `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;

export const yearOf = (date: string): number => parseInt(date.slice(0, 4), 10);
