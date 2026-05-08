import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { extent, max } from "d3-array";
import { PRICES, REGION_NAMES, pctChangeSince2015 } from "../data/prices";
import { gbp, pct, yearOf } from "../utils/format";

interface Props {
  regionCode: string;
}

const WIDTH = 600;
const HEIGHT = 360;
const M = { top: 20, right: 20, bottom: 32, left: 64 };

export function LineChart({ regionCode }: Props) {
  const data = PRICES[regionCode] ?? PRICES.UK;
  const name = REGION_NAMES[regionCode] ?? regionCode;
  const change = pctChangeSince2015(regionCode);

  const [yMin = 0, yMax = 0] = extent(data, (d) => d.price);
  const xMax = max(data, (d) => yearOf(d.date)) ?? 2024;
  const xMin = data[0] ? yearOf(data[0].date) : 2015;

  const x = scaleLinear()
    .domain([xMin, xMax])
    .range([M.left, WIDTH - M.right]);

  const y = scaleLinear()
    .domain([yMin * 0.95, yMax * 1.05])
    .range([HEIGHT - M.bottom, M.top]);

  const path = line<{ date: string; price: number }>()
    .x((d) => x(yearOf(d.date)))
    .y((d) => y(d.price))(data);

  const yTicks = y.ticks(5);
  const xTicks = x.ticks(Math.min(data.length, 8));

  return (
    <div className="panel">
      <h2>{name}</h2>
      <p style={{ margin: "0 0 .75rem", fontSize: "1.1rem" }}>
        <strong>{gbp(data[data.length - 1].price)}</strong>
        <span style={{ color: change >= 0 ? "#1a7f3c" : "var(--accent)", marginLeft: ".5rem" }}>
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
