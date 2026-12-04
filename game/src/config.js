// config.js — world data for STARFALL SURVEY: the Velmara Reach.
// Every place, resource and flavour line in the game lives here so the
// rest of the code only ever asks "what is out there?" of this file.

export const WORLD = {
  name: 'VELMARA REACH',
  starName: 'VELMARA',
  // Mission clock, in seconds of play.
  missionSeconds: 12 * 60,
  // How far the ship may fly from the star before the edge of the chart.
  worldRadius: 3400,
  // Fuel the ship launches with, and the most it can ever hold.
  fuelStart: 100,
  fuelMax: 100,
  creditsStart: 60,
  // A full tank bought at the dock costs this many credits.
  refuelCost: 25,
};

// Planets are placed on fixed bearings around the star so the chart is the
// same every run: screenshots and routes are reproducible.
export const PLANETS = [
  {
    id: 'thessa', name: 'THESSA', kind: 'ocean', type: 'Ocean World',
    orbit: 520, angle: -0.6, radius: 46,
    palette: ['#1d6fb8', '#2f9be8', '#0d3f6e', '#7fd4ff'],
    resource: 'AQUA ORE', ore: 12, data: 10,
    flavor: 'Shallow seas hide a reef of singing crystal.',
    survey: 'Liquid water, breathable air, tidal reefs.',
  },
  {
    id: 'karg', name: 'KARG', kind: 'desert', type: 'Desert World',
    orbit: 760, angle: 1.1, radius: 52,
    palette: ['#c98a3d', '#e8b25f', '#8a5a1d', '#f2d49a'],
    resource: 'DUNE GLASS', ore: 14, data: 10,
    flavor: 'Glass dunes remember a river that never was.',
    survey: 'Silica storms, buried riverbeds, old glass.',
  },
  {
    id: 'veyl', name: 'VEYL', kind: 'jungle', type: 'Jungle World',
    orbit: 1010, angle: 2.4, radius: 58,
    palette: ['#2f7d3a', '#57b25e', '#174d22', '#a8e07a'],
    resource: 'SPORE SILK', ore: 16, data: 12,
    flavor: 'The canopy glows at dusk and answers back.',
    survey: 'Bioluminescent canopy, spore clouds, warm rain.',
  },
  {
    id: 'morr', name: 'MORR', kind: 'moon', type: 'Cratered Moon',
    orbit: 1250, angle: -2.2, radius: 34,
    palette: ['#9aa3ad', '#c7ced6', '#5d666f', '#e8edf2'],
    resource: 'MOON IRON', ore: 10, data: 10,
    flavor: 'Every crater is a door nobody opened.',
    survey: 'Airless, cratered, rich in surface iron.',
  },
  {
    id: 'pyra', name: 'PYRA', kind: 'lava', type: 'Lava World',
    orbit: 1520, angle: 0.5, radius: 48,
    palette: ['#b8321d', '#e85d1d', '#5e1206', '#ffb347'],
    resource: 'EMBER CORE', ore: 20, data: 14,
    flavor: 'Rivers of fire write new maps every hour.',
    survey: 'Active volcanism, molten rivers, ash skies.',
  },
  {
    id: 'glacis', name: 'GLACIS', kind: 'ice', type: 'Ice World',
    orbit: 1850, angle: 2.9, radius: 56,
    palette: ['#bfe3f2', '#e6f6ff', '#6fa8c9', '#ffffff'],
    resource: 'FROST CRYSTAL', ore: 18, data: 14,
    flavor: 'Beneath the ice, something warm is listening.',
    survey: 'Frozen ocean, pressure ridges, warm vents.',
  },
  {
    id: 'orrun', name: 'ORRUN', kind: 'ringed', type: 'Ringed Gas Giant',
    orbit: 2250, angle: -1.5, radius: 96,
    palette: ['#c9a35f', '#e8c98a', '#8a6a2d', '#f2ddb0'],
    resource: 'STORM GAS', ore: 24, data: 16,
    flavor: 'Its storm has raged longer than any empire.',
    survey: 'Band storms, ring shepherds, deep helium.',
  },
];

// Sites that are not planets: hidden until scanned, worth the most data.
export const SITES = [
  {
    id: 'halcyon', name: 'HALCYON WRECK', kind: 'derelict', type: 'Derelict Station',
    x: 1560, y: -1180, radius: 30,
    resource: 'SALVAGE', ore: 18, data: 30,
    flavor: 'Her log ends mid-sentence. Her vault does not.',
    survey: 'Abandoned survey station, power cold, vault intact.',
  },
  {
    id: 'whisper', name: 'THE WHISPER', kind: 'anomaly', type: 'Anomaly',
    x: -2050, y: 1650, radius: 34,
    resource: 'ECHO DATA', ore: 0, data: 45,
    flavor: 'It repeats your own signal back, one second early.',
    survey: 'A signal with no source, older than the Reach.',
  },
];

// The belt of rock between the inner and outer worlds.
export const BELT = {
  orbit: 1680, width: 130, count: 90, seed: 77,
};

// Fuel caches drift in the dark between worlds: free fuel for the bold.
export const CACHES = [
  { x: 900, y: -620, fuel: 30 },
  { x: -1150, y: 420, fuel: 30 },
  { x: 300, y: 1750, fuel: 30 },
  { x: -1750, y: -1500, fuel: 40 },
];

// Home dock: where the Kestrel refuels. Costs credits, saves missions.
export const DOCK = {
  name: 'KESTREL DOCK', x: 330, y: 260, radius: 42,
};

// Deterministic starfield: same sky every run.
export const STARS = { count: 420, seed: 20261204 };

// Tiny seeded random generator so layouts never wobble between runs.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Planet screen position from its orbit and bearing.
export function planetPosition(planet) {
  return {
    x: Math.cos(planet.angle) * planet.orbit,
    y: Math.sin(planet.angle) * planet.orbit,
  };
}
