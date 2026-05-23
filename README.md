# UK House Prices: Find Your Area

An interactive UK choropleth map and price-history chart, built with **React + D3** and real **HM Land Registry / ONS House Price Index** data. Modelled on the kind of editorial graphic you'd see in the FT, BBC or Guardian — with an AI voice narrator powered by [VAPI](https://vapi.ai).

**🔗 Live demo:** [uk-house-prices-by-region.vercel.app](https://uk-house-prices-by-region.vercel.app/)

> Hover or tap any region to see how its average property price has changed since 2015. Hit **Start Tour** to have an AI analyst narrate the story as you scroll — then ask it about your own area by voice.

![Demo](demo2.gif)

## The story in the data

Once the real ONS figures were wired in, the headline became clear:

- **London grew slowest** of any UK region — only **+27.8%** from £431k to £551k since 2015
- **West Midlands grew fastest** at **+60.7%**, from £138k to £222k
- The 2022 peak and 2023 dip from the post-mini-budget correction is visible in every region

To make those moments legible, the line chart is annotated with three editorial markers — the **Brexit vote (Jun 2016)**, the **COVID lockdown (Mar 2020)** and the **mini-budget (Sep 2022)** — so the *why* sits next to the *what*.

And to make "find your area" mean something, readers can **enter their postcode** to jump straight to their region. The lookup is powered by [postcodes.io](https://postcodes.io) and maps the response (e.g. *"Country: Scotland"*, *"Region: London"*) to the corresponding ONS region.

## How it's structured

The page opens with a **scroll-driven story** — five short steps that walk the reader through the headline findings, with the map and chart sticky on the right and updating as each step enters the viewport. The last step is the hand-over: the postcode lookup appears, and the reader takes over.

A **VAPI voice assistant** runs alongside the scrollytelling. Clicking *Start Tour* opens a live voice session; as each slide scrolls into view, the AI is sent a topic prompt and explains it in its own words — not a pre-written script, but real-time LLM narration grounded in the actual ONS data. An *Auto-scroll* toggle advances the slides automatically once the AI finishes speaking each one. At any point the reader can hit *Ask* to interrupt and ask a question by voice, or speak their postcode at the final slide for a personalised regional breakdown.

Scroll position is wired to graphic state via a single `IntersectionObserver` (no library — about 15 lines of code in `App.tsx`). The active region is computed from three sources of truth, in priority order:

1. What the user is hovering on the map (transient)
2. What the user has clicked or entered as a postcode (locked, but cleared when a new step arrives)
3. The current story step's region (the default)

This means the narrative always re-takes control as the reader scrolls — but they can poke at the map at any time without breaking the flow.

On screens narrower than 900px, the scrollytelling collapses to a vertically stacked reading experience with the graphic at the top, because horizontal scrollytelling is hostile on mobile.

## Run it

```bash
nvm use 22       # or any Node ≥ 18
npm install
cp .env.example .env
# Add your VAPI public key to .env (get one free at https://dashboard.vapi.ai)
npm run dev
```

The app runs without the VAPI key — the voice tour button simply won't appear.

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
    VapiButton.tsx           AI voice narrator + auto-scroll controls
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
- **@vapi-ai/web** for real-time voice AI (GPT-4o-mini + Deepgram STT + VAPI TTS)

## Stretch goals

What I'd build next if this were a real product:

- **Smooth transitions** when switching regions (`d3-interpolate-path` or `react-spring`) — currently the line snaps between states, which is most visible during the scrollytelling
- **Compare two regions** on the same chart
- **More chapters** — the current story is a 5-step intro; a longer-form piece could explore individual cities, property types, or affordability vs wages

## Data sources

- [HM Land Registry UK House Price Index](https://landregistry.data.gov.uk/app/ukhpi) — average prices by region, monthly
- [martinjc/UK-GeoJSON](https://github.com/martinjc/UK-GeoJSON) — UK Electoral Region TopoJSON
- [postcodes.io](https://postcodes.io) — free UK postcode lookup API
