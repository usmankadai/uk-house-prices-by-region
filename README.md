# UK House Prices: Find Your Area

Interactive map + line chart showing how UK house prices have changed by region since 2015. Built with **React + D3** as a portfolio piece for editorial / data-journalism style frontend roles.

## Run it

```bash
nvm use 22       # or any Node >= 18
npm install
npm run dev
```

Open http://localhost:5173.

## Design decisions

**React owns the DOM, D3 does the maths.** I import only `d3-scale`, `d3-shape`, `d3-array`, `d3-geo` — never `d3-selection`. Scales and path generators produce values; React renders the `<svg>`, `<path>`, `<rect>`, `<circle>`. This avoids the "two libraries fighting over the DOM" problem and plays nicely with React's reconciler.

**Real ONS data.** Prices are fetched live from the [HM Land Registry / ONS UK House Price Index Linked Data API](https://landregistry.data.gov.uk/app/ukhpi). Run `node scripts/fetch-prices.mjs` to refresh `src/data/prices.generated.ts` from source.

**Stub geography.** Regions are rendered as labelled rectangles for now. Replace `src/components/Map.tsx` with `d3-geo` + topojson UK regions (NUTS1 / ITL1 boundaries from the ONS Geoportal) and you get a real choropleth with no other code changes — the colour scale and interaction wiring already work.

## Stretch goals

- Real topojson + `geoMercator()` projection
- Smooth transitions when switching regions (`d3-interpolate-path` or `react-spring`)
- Editorial annotations on the line chart (Brexit vote, COVID, mini-budget)
- Postcode lookup → region selection
- Compare two regions side-by-side
- Scrollytelling intro

## Stack

- Vite + React 18 + TypeScript
- d3-scale, d3-shape, d3-array, d3-geo, d3-scale-chromatic
- topojson-client (for real boundary data)
