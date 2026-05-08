import { useEffect, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { scaleSequential } from "d3-scale";
import { interpolateBlues } from "d3-scale-chromatic";
import { extent } from "d3-array";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection } from "geojson";
import { pctChangeSince2015, REGION_NAMES } from "../data/prices";
import { pct } from "../utils/format";

interface RegionProps {
  EER13CD: string;
  EER13NM: string;
}

interface Props {
  active: string;
  onHover: (code: string | null) => void;
  onClick: (code: string) => void;
}

const WIDTH = 500;
const HEIGHT = 600;

export function Map({ active, onHover, onClick }: Props) {
  const [features, setFeatures] = useState<Feature<any, RegionProps>[] | null>(null);

  useEffect(() => {
    fetch("/uk-regions.json")
      .then((r) => r.json())
      .then((topology: any) => {
        const fc = feature(topology, topology.objects.eer) as unknown as FeatureCollection<any, RegionProps>;
        setFeatures(fc.features);
      });
  }, []);

  if (!features) {
    return (
      <div className="panel">
        <h2>% change since 2015</h2>
        <div style={{ height: HEIGHT, display: "grid", placeItems: "center", color: "var(--muted)" }}>
          Loading map…
        </div>
      </div>
    );
  }

  const fc: FeatureCollection<any, RegionProps> = { type: "FeatureCollection", features };
  const projection = geoMercator().fitSize([WIDTH, HEIGHT], fc);
  const path = geoPath(projection);

  const changes = features.map((f) => pctChangeSince2015(f.properties.EER13CD));
  const [min = 0, max = 100] = extent(changes);
  const colour = scaleSequential(interpolateBlues).domain([min, max]);

  return (
    <div className="panel">
      <h2>% change since 2015</h2>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="UK regions choropleth">
        {features.map((f) => {
          const code = f.properties.EER13CD;
          const name = REGION_NAMES[code] ?? f.properties.EER13NM;
          const change = pctChangeSince2015(code);
          const isActive = code === active;
          const d = path(f);
          if (!d) return null;
          return (
            <path
              key={code}
              className={`region-path ${isActive ? "active" : ""}`}
              d={d}
              fill={colour(change)}
              onMouseEnter={() => onHover(code)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onClick(code)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onClick(code);
                }
              }}
              role="button"
              aria-label={`${name}: ${pct(change)}`}
            >
              <title>{`${name}: ${pct(change)}`}</title>
            </path>
          );
        })}
      </svg>

      <Legend min={min} max={max} colour={colour} />

      <p style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: ".75rem" }}>
        Hover or tap a region. Click to lock.
      </p>
    </div>
  );
}

function Legend({
  min,
  max,
  colour,
}: {
  min: number;
  max: number;
  colour: (n: number) => string;
}) {
  const stops = 8;
  const steps = Array.from({ length: stops }, (_, i) => min + ((max - min) * i) / (stops - 1));
  return (
    <div style={{ marginTop: ".5rem" }}>
      <div style={{ display: "flex", height: 10 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ flex: 1, background: colour(s) }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".75rem", color: "var(--muted)", marginTop: 2 }}>
        <span>{pct(min)}</span>
        <span>{pct(max)}</span>
      </div>
    </div>
  );
}
