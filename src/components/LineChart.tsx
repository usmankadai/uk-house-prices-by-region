import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { extent, max } from "d3-array";
import { PRICES, REGION_NAMES, pctChangeSince2015 } from "../data/prices";
import { gbp, pct, yearOf } from "../utils/format";

interface Props {
  regionCode: string;
}

const WIDTH = 600;
const HEIGHT = 380;
const M = { top: 56, right: 20, bottom: 32, left: 64 };

// Fractional year = year + (month-1)/12
interface Event {
  year: number;
  label: string;
  detail: string;
}

const EVENTS: Event[] = [
  { year: 2016 + 5 / 12,  label: "Brexit vote",     detail: "23 Jun 2016" },
  { year: 2020 + 2 / 12,  label: "COVID lockdown",  detail: "23 Mar 2020" },
  { year: 2022 + 8 / 12,  label: "Mini-budget",     detail: "23 Sep 2022" },
];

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

        {EVENTS.filter((e) => e.year >= xMin && e.year <= xMax).map((e) => {
          const cx = x(e.year);
          const labelY = M.top - 38;
          return (
            <g key={e.label} className="annotation">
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
