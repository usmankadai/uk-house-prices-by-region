import { useState } from "react";
import { Map } from "./components/Map";
import { LineChart } from "./components/LineChart";

export default function App() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [locked, setLocked] = useState<string>("UK");
  const active = hovered ?? locked;

  return (
    <div className="app">
      <header>
        <h1>UK House Prices: Find Your Area</h1>
        <p>
          Average property price by region since 2015. Hover the map to explore,
          click to lock a selection.
        </p>
      </header>

      <div className="layout">
        <Map active={active} onHover={setHovered} onClick={setLocked} />
        <LineChart regionCode={active} />
      </div>

      <footer>
        <p>
          Data: stub values modelled on the ONS UK House Price Index. Built with
          React + D3 (d3-scale, d3-shape, d3-array).
        </p>
      </footer>
    </div>
  );
}
