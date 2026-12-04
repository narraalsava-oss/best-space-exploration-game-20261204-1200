// demo.js — deterministic screenshot setups: one preset per screenshot so
// the same URL always shows the same moment of the game.
// ?shot=cover | scan | starmap | discovery

import { PLANETS, SITES, WORLD, planetPosition } from './config.js';

export function demoMode() {
  return new URLSearchParams(window.location.search).has('shot');
}

function logEntry(state, name, kind, text, reward) {
  state.log.unshift({ time: state.elapsed, name, kind, text, reward });
}

function chart(state, id) {
  state.scanned.add(id);
}

export function applyDemoPreset(state, shot) {
  state.elapsed = 178; // 09:02 left on the mission clock.
  state.credits = 35;

  if (shot === 'cover') {
    // Mid-flight between the ringed giant ORRUN and cratered MORR, engine
    // burning, trajectory line drawn, log full of finds.
    const orrun = planetPosition(PLANETS.find((p) => p.id === 'orrun'));
    const morr = planetPosition(PLANETS.find((p) => p.id === 'morr'));
    // Slightly toward ORRUN from the midpoint, zoomed out so both worlds
    // sit fully inside the frame with their labels.
    state.ship.x = (orrun.x + morr.x) / 2 + 60;
    state.ship.y = (orrun.y + morr.y) / 2 - 50;
    state.ship.angle = -0.7;
    state.ship.vx = 190;
    state.ship.vy = -95;
    state.ship.thrusting = true;
    state.zoom = 0.42;
    state.fuel = 72;
    state.ore = 46;
    state.data = 38;
    chart(state, 'thessa');
    chart(state, 'karg');
    chart(state, 'veyl');
    logEntry(state, 'VEYL', 'planet', 'The canopy glows at dusk and answers back.', '+12 DATA  +16 ORE');
    logEntry(state, 'KARG', 'planet', 'Glass dunes remember a river that never was.', '+10 DATA  +14 ORE');
    logEntry(state, 'THESSA', 'planet', 'Shallow seas hide a reef of singing crystal.', '+10 DATA  +12 ORE');
    return;
  }

  if (shot === 'scan') {
    // Beam locked on THESSA, the scan ring two-thirds full.
    const thessa = planetPosition(PLANETS.find((p) => p.id === 'thessa'));
    state.ship.x = thessa.x - 150;
    state.ship.y = thessa.y + 90;
    state.ship.angle = 0.35;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.fuel = 84;
    state.ore = 12;
    state.data = 10;
    chart(state, 'thessa'); // charted flag only for the label; scan still runs
    state.scanned.delete('thessa');
    state.scan.target = PLANETS.find((p) => p.id === 'thessa');
    state.scan.progress = 0.62;
    logEntry(state, 'KARG', 'planet', 'Glass dunes remember a river that never was.', '+10 DATA  +14 ORE');
    return;
  }

  if (shot === 'starmap') {
    // The full chart, half the Reach already surveyed.
    state.ship.x = 900;
    state.ship.y = -600;
    state.ship.angle = -1.2;
    state.fuel = 58;
    state.ore = 58;
    state.data = 52;
    chart(state, 'thessa');
    chart(state, 'karg');
    chart(state, 'veyl');
    chart(state, 'morr');
    chart(state, 'halcyon');
    logEntry(state, 'HALCYON WRECK', 'site', 'Her log ends mid-sentence. Her vault does not.', '+30 DATA  +18 ORE');
    logEntry(state, 'MORR', 'planet', 'Every crater is a door nobody opened.', '+10 DATA  +10 ORE');
    logEntry(state, 'VEYL', 'planet', 'The canopy glows at dusk and answers back.', '+12 DATA  +16 ORE');
    logEntry(state, 'KARG', 'planet', 'Glass dunes remember a river that never was.', '+10 DATA  +14 ORE');
    state.mapOpen = true;
    return;
  }

  if (shot === 'discovery') {
    // The moment the HALCYON WRECK gives up its vault. The ship sits
    // directly below the wreck so the station shows clear above the banner.
    const wreck = SITES.find((s) => s.id === 'halcyon');
    state.ship.x = wreck.x;
    state.ship.y = wreck.y + 330;
    state.ship.angle = -Math.PI / 2;
    // A little upward drift so the dashed trajectory line points at the wreck.
    state.ship.vx = 0;
    state.ship.vy = -80;
    state.fuel = 47;
    state.ore = 76;
    state.data = 82;
    chart(state, 'thessa');
    chart(state, 'karg');
    chart(state, 'veyl');
    chart(state, 'morr');
    chart(state, 'pyra');
    chart(state, 'halcyon');
    state.scan.banner = {
      title: 'SITE DISCOVERED',
      name: 'HALCYON WRECK',
      sub: 'Derelict Station',
      flavor: 'Her log ends mid-sentence. Her vault does not.',
      reward: '+30 DATA  +18 ORE',
    };
    state.scan.bannerAge = 0.8;
    logEntry(state, 'HALCYON WRECK', 'site', 'Her log ends mid-sentence. Her vault does not.', '+30 DATA  +18 ORE');
    logEntry(state, 'PYRA', 'planet', 'Rivers of fire write new maps every hour.', '+14 DATA  +20 ORE');
    logEntry(state, 'MORR', 'planet', 'Every crater is a door nobody opened.', '+10 DATA  +10 ORE');
    logEntry(state, 'VEYL', 'planet', 'The canopy glows at dusk and answers back.', '+12 DATA  +16 ORE');
    return;
  }

  // Unknown preset: leave the default state alone.
  void WORLD;
}
