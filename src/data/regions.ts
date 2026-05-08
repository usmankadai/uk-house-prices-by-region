// Placeholder geometry: rectangles roughly arranged like the UK regions.
// Replace with real topojson from https://geoportal.statistics.gov.uk/
// (e.g. NUTS1 or ITL1 boundaries) and switch <Map> to use d3-geo + topojson.

export interface RegionShape {
  code: string;
  name: string;
  // x,y,width,height in an arbitrary 100x140 layout space
  x: number;
  y: number;
  w: number;
  h: number;
}

export const REGION_SHAPES: RegionShape[] = [
  { code: "SCO", name: "Scotland",   x: 25, y: 0,   w: 50, h: 45 },
  { code: "NE",  name: "North East", x: 50, y: 45,  w: 30, h: 18 },
  { code: "NW",  name: "North West", x: 25, y: 50,  w: 25, h: 25 },
  { code: "WAL", name: "Wales",      x: 18, y: 80,  w: 24, h: 25 },
  { code: "SE",  name: "South East", x: 55, y: 95,  w: 30, h: 22 },
  { code: "LDN", name: "London",     x: 60, y: 90,  w: 10, h: 8  },
];
