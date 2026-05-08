import { useMemo } from "react";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { extent, max } from "d3-array";
import { PRICES, REGION_NAMES } from "../data/prices";
import type { PricePoint } from "../data/prices";
import { gbp, pct, yearOf } from "../utils/format";
import { useTween } from "../hooks/useTween";

interface Props {
  regionCode: string;
}

const WIDTH = 600;
const HEIGHT = 380;
const M = { top: 56, right: 20, bottom: 32, left: 64 };

interface Event {
  year: number;
  label: string;
  detail: string;
}

const EVENTS: Event[] = [
  { year: 2016 + 5 / 12, label: "Brexit vote",    detail: "23 Jun 2016" },
  { year: 2020 + 2 / 12, label: "COVID lockdown", detail: "23 Mar 2020" },
  { year: 2022 + 8 / 12, label: "Mini-budget",    detail: "23 Sep 2022" },
];

// Tween between two equal-length price series by interpolating each price.
// If lengths differ, snap (shouldn't happen with our dataset).
function interpolateSeries(
  from: PricePoint[],
  to: PricePoint[],
  t: number
): PricePoint[] {
  if (from.length !== to.length) return to;
  return to.map((d, i) => ({
    date: d.date,
    price: from[i].price + (d.price - from[i].price) * t,
  }));
}

export function LineChart({ regionCode }: Props) {
  const target = useMemo(() => PRICES[regionCode] ?? PRICES.UK, [regionCode]);
  const data = useTween(target, interpolateSeries, 600);

  const name = REGION_NAMES[regionCode] ?? regionCode;
  const headline = data[data.length - 1].price;
  const start = data[0].price;
  const change = ((headline - start) / start) * 100;

  const [yMin = 0, yMax = 0] = extent(data, (d) => d.price);
  const xMax = max(target, (d) => yearOf(d.date)) ?? 2024;
  const xMin = yearOf(target[0].date);

  const x = scaleLinear()
    .domain([xMin, xMax])
    .range([M.left, WIDTH - M.right]);

  const y = scaleLinear()
    .domain([yMin * 0.95, yMax * 1.05])
    .range([HEIGHT - M.bottom, M.top]);

  const path = line<PricePoint>()
    .x((d) => x(yearOf(d.date)))
    .y((d) => y(d.price))(data);

  const yTicks = y.ticks(5);
  const xTicks = x.ticks(Math.min(target.length, 8));

  return (
    <div className="panel">
      <h2>{name}</h2>
      <p className="headline">
        <strong>{gbp(headline)}</strong>
        <span
          className="headline__change"
          style={{ color: change >= 0 ? "#1a7f3c" : "var(--accent)" }}
        >
          {pct(change)} since 2015
        </span>
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${name} price chart`}>
        {yTicks.map((t) => (
          <g key={t} transform={`translate(0, ${y(t)})`}>
            <line x1={M.left} x2={WIDTH - M.right} stroke="var(--grid)" />
            <text x={M.left - 8} y={4} fontSize="11" textAnchor="end" fill="var(--muted)">
              {gbp(t)}
            </text>
          </g>
        ))}

        {xTicks.map((t) => (
          <text
            key={t}
            x={x(t)}
            y={HEIGHT - M.bottom + 18}
            fontSize="11"
            textAnchor="middle"
            fill="var(--muted)"
          >
            {t}
          </text>
        ))}

        {EVENTS.filter((e) => e.year >= xMin && e.year <= xMax).map((e) => {
          const cx = x(e.year);
          const labelY = M.top - 38;
          return (
            <g key={e.label}>
              <line
                x1={cx}
                x2={cx}
                y1={M.top - 4}
                y2={HEIGHT - M.bottom}
                stroke="#999"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={cx}
                y={labelY}
                fontSize="11"
                textAnchor="middle"
                fill="#444"
                style={{ fontWeight: 600 }}
              >
                {e.label}
              </text>
              <text
                x={cx}
                y={labelY + 12}
                fontSize="10"
                textAnchor="middle"
                fill="var(--muted)"
              >
                {e.detail}
              </text>
            </g>
          );
        })}

        {path && (
          <path
            d={path}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {data.map((d) => (
          <circle
            key={d.date}
            cx={x(yearOf(d.date))}
            cy={y(d.price)}
            r={3}
            fill="var(--accent)"
          >
            <title>{`${d.date}: ${gbp(d.price)}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
