# UK House Prices: Find Your Area

An interactive UK choropleth map and price-history chart, built with **React + D3** and real **HM Land Registry / ONS House Price Index** data. Modelled on the kind of editorial graphic you'd see in the FT, BBC or Guardian.

**🔗 Live demo:** [uk-house-prices-by-region.vercel.app](https://uk-house-prices-by-region.vercel.app/)

> Hover or tap any region to see how its average property price has changed since 2015. Click to lock the selection.

![Demo](demo.gif)

## The story in the data

Once the real ONS figures were wired in, the headline became clear:

- **London grew slowest** of any UK region — only **+27.8%** from £431k to £551k since 2015
- **West Midlands grew fastest** at **+60.7%**, from £138k to £222k
- The 2022 peak and 2023 dip from the post-mini-budget correction is visible in every region

## Run it

```bash
nvm use 22       # or any Node ≥ 18
npm install
npm run dev
```

## Architecture

### React owns the DOM, D3 does the maths

I import only `d3-scale`, `d3-shape`, `d3-array`, `d3-geo` and `d3-scale-chromatic` — never `d3-selection`. Scales, projections and path generators produce values; React renders the `<svg>`, `<path>`, `<rect>`, `<circle>`.

This avoids the "two libraries fighting over the DOM" problem, plays nicely with React's reconciler, and keeps event handling, accessibility and state idiomatically React (`onClick`, `tabIndex`, `aria-label` all just work).

### Real geography

The map renders UK NUTS1 / Electoral Region boundaries from a TopoJSON file in `public/uk-regions.json` (sourced from [martinjc/UK-GeoJSON](https://github.com/martinjc/UK-GeoJSON)). Boundaries are projected with `d3-geo`'s `geoMercator()` and fitted to the SVG viewport with `fitSize()`. TopoJSON is ~80% smaller than the equivalent GeoJSON because it shares boundaries between adjacent regions.

### Real data

Prices come from the [HM Land Registry UK House Price Index Linked Data API](https://landregistry.data.gov.uk/app/ukhpi) — the canonical ONS source. A Node script fetches all 12 regions × 10 years and writes a generated TypeScript module:

```bash
node scripts/fetch-prices.mjs
```

The deployed app makes zero runtime API calls — the dataset is committed as `src/data/prices.generated.ts` and the script is a refresher, not a build step.

## Project structure

```
src/
  App.tsx                    Layout + shared selection state
  main.tsx                   Entry point
  styles.css                 Global styles
  components/
    Map.tsx                  d3-geo + topojson choropleth
    LineChart.tsx            d3-scale + d3-shape line chart
  data/
    prices.ts                Re-exports the generated data
    prices.generated.ts      Auto-generated from the Land Registry API
  utils/
    format.ts                £ and % formatters
public/
  uk-regions.json            UK NUTS1 TopoJSON
scripts/
  fetch-prices.mjs           Fetches fresh ONS data
```

## Accessibility

- Every region is keyboard-focusable and selectable (Tab + Enter / Space)
- `aria-label` on each region announces name and % change for screen readers
- Native SVG `<title>` elements provide hover tooltips without JS
- Colour-blind-safe single-hue blue ramp

## Stack

- **Vite + React 18 + TypeScript** (strict mode)
- **d3-scale, d3-shape, d3-array, d3-geo, d3-scale-chromatic** (modular, tree-shakeable)
- **topojson-client** for decoding the boundary file

## Stretch goals

What I'd build next if this were a real product:

- **Smooth transitions** when switching regions (`d3-interpolate-path` or `react-spring`) — currently the line snaps
- **Editorial annotations** on the line chart for the Brexit vote, COVID lockdown and the 2022 mini-budget — turns a chart into a story
- **Postcode lookup** so users can find their own region (postcodes.io)
- **Compare two regions** on the same chart
- **Scrollytelling intro** that walks through the key findings before handing over to the interactive view

## Data sources

- [HM Land Registry UK House Price Index](https://landregistry.data.gov.uk/app/ukhpi) — average prices by region, monthly
- [martinjc/UK-GeoJSON](https://github.com/martinjc/UK-GeoJSON) — UK Electoral Region TopoJSON
