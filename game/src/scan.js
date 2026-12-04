// scan.js — scanning and discoveries: hold the beam on a world until its
// secrets answer, then the find lands in the log and the hold.

import { planetPosition } from './config.js';

// How close the ship must be to scan a body, measured from its edge.
export const SCAN_RANGE = 170;
// Seconds of held beam to finish one scan.
export const SCAN_TIME = 2.6;

export function createScanState() {
  return {
    // The body currently under the beam, or null.
    target: null,
    // 0 to 1: how far this scan has got.
    progress: 0,
    // Pulse phase for the expanding scan ring.
    pulse: 0,
    // The most recent discovery, shown as a banner until it fades.
    banner: null,
    bannerAge: 0,
  };
}

// Everything the ship could scan right now, nearest first.
export function scannableBodies(state) {
  const bodies = [];
  for (const planet of state.planets) {
    bodies.push({ ...planetPosition(planet), body: planet, kind: 'planet' });
  }
  for (const site of state.sites) {
    bodies.push({ x: site.x, y: site.y, body: site, kind: 'site' });
  }
  return bodies
    .map((entry) => ({ ...entry, dist: Math.hypot(entry.x - state.ship.x, entry.y - state.ship.y) }))
    .sort((a, b) => a.dist - b.dist);
}

// Advance one frame of scanning. Returns a discovery when one lands.
export function updateScan(scan, state, scanning, dt) {
  scan.pulse += dt;
  if (scan.banner) {
    scan.bannerAge += dt;
    if (scan.bannerAge > 4.5) scan.banner = null;
  }
  if (!scanning) {
    scan.target = null;
    scan.progress = 0;
    return null;
  }
  const near = scannableBodies(state)[0];
  if (!near || near.dist > near.body.radius + SCAN_RANGE) {
    scan.target = null;
    scan.progress = 0;
    return null;
  }
  if (state.scanned.has(near.body.id)) {
    scan.target = near.body;
    scan.progress = 1;
    return null;
  }
  scan.target = near.body;
  scan.progress += dt / SCAN_TIME;
  if (scan.progress >= 1) {
    scan.progress = 1;
    return completeDiscovery(scan, state, near.body, near.kind);
  }
  return null;
}

// A scan finishes: bank the reward, log the find, raise the banner.
function completeDiscovery(scan, state, body, kind) {
  state.scanned.add(body.id);
  state.ore += body.ore;
  state.data += body.data;
  const entry = {
    time: state.elapsed,
    name: body.name,
    kind,
    text: body.flavor,
    reward: `+${body.data} DATA  +${body.ore} ORE`,
  };
  state.log.unshift(entry);
  if (state.log.length > 8) state.log.length = 8;
  scan.banner = {
    title: kind === 'site' ? 'SITE DISCOVERED' : 'WORLD CHARTED',
    name: body.name,
    sub: body.type,
    flavor: body.flavor,
    reward: entry.reward,
  };
  scan.bannerAge = 0;
  scan.target = null;
  scan.progress = 0;
  return entry;
}

// Draw the expanding scan ring and the fill arc around the target body.
export function drawScanRing(ctx, scan, state, time) {
  if (!scan.target) return;
  const pos = scan.target.orbit !== undefined
    ? planetPosition(scan.target)
    : { x: scan.target.x, y: scan.target.y };
  const r = scan.target.radius;
  // Expanding pulse rings from the ship to the target.
  const pulseR = Math.max(0, (scan.pulse * 140) % (SCAN_RANGE + r));
  ctx.strokeStyle = 'rgba(80, 220, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.ship.x, state.ship.y, pulseR, 0, Math.PI * 2);
  ctx.stroke();
  // Beam line from ship to target.
  ctx.strokeStyle = 'rgba(80, 220, 255, 0.5)';
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Progress ring around the body.
  ctx.strokeStyle = '#50dcff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r + 14, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80, 220, 255, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r + 22, 0, Math.PI * 2);
  ctx.stroke();
  // Percentage read-out above the body.
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bff1ff';
  ctx.fillText(`SCANNING ${Math.floor(scan.progress * 100)}%`, pos.x, pos.y - r - 30);
}
