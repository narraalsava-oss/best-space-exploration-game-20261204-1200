// render.js — the scene: starfield, star, belt, caches, dock, sites and
// the ship itself, drawn in world space under a camera that follows the
// Kestrel. The HUD is drawn on top by hud.js.

import { BELT, CACHES, DOCK, PLANETS, SITES, STARS, WORLD, mulberry32, planetPosition } from './config.js';
import { drawPlanet } from './planets.js';
import { drawScanRing } from './scan.js';
import { predictedPath, shipSpeed } from './ship.js';

// The starfield: fixed dots scattered across the chart, drawn in world space.
const FIELD = (() => {
  const rand = mulberry32(STARS.seed);
  const dots = [];
  for (let i = 0; i < STARS.count; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * WORLD.worldRadius;
    dots.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: 0.6 + rand() * 1.6,
      twinkle: rand() * Math.PI * 2,
      warm: rand() > 0.8,
    });
  }
  return dots;
})();

// The belt's rocks, seeded once so they never move.
const ROCKS = (() => {
  const rand = mulberry32(BELT.seed);
  const rocks = [];
  for (let i = 0; i < BELT.count; i++) {
    const a = rand() * Math.PI * 2;
    const d = BELT.orbit + (rand() - 0.5) * BELT.width;
    rocks.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 2 + rand() * 6, spin: rand() * Math.PI });
  }
  return rocks;
})();

export function drawScene(ctx, state, width, height, time) {
  // Deep space background.
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#02040c');
  bg.addColorStop(0.6, '#050a1c');
  bg.addColorStop(1, '#0a1026');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Camera follows the ship, scaled by the zoom (screenshots pull back to
  // show two worlds at once; play is always at zoom 1).
  const zoom = state.zoom || 1;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.ship.x, -state.ship.y);
  const camX = state.ship.x - width / 2 / zoom;
  const camY = state.ship.y - height / 2 / zoom;

  drawStarfield(ctx, camX, camY, width / zoom, height / zoom, time);
  drawStar(ctx, time);
  drawBelt(ctx, time);
  // Visible world rect, inset by the label half-width so a cache sitting
  // just off an edge never bleeds half a label onto the screen.
  const inset = 50 / zoom;
  const view = {
    left: camX + inset,
    top: camY + inset,
    right: camX + width / zoom - inset,
    bottom: camY + height / zoom - inset,
  };
  drawCaches(ctx, state, time, view);
  drawDock(ctx, state, time);
  for (const planet of PLANETS) {
    drawPlanet(ctx, planet, time, state.scanned.has(planet.id));
  }
  for (const site of SITES) {
    drawSite(ctx, site, state, time);
  }
  drawTrajectory(ctx, state);
  drawShip(ctx, state.ship, time);
  // The scan ring lives in world space, so it is drawn before the camera
  // transform is restored — never after, or its coordinates land off-screen.
  drawScanRing(ctx, state.scan, state, time);

  ctx.restore();
}

function drawStarfield(ctx, camX, camY, width, height, time) {
  for (const star of FIELD) {
    if (star.x < camX - 10 || star.x > camX + width + 10) continue;
    if (star.y < camY - 10 || star.y > camY + height + 10) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
    ctx.fillStyle = star.warm
      ? `rgba(255, 220, 160, ${twinkle})`
      : `rgba(200, 225, 255, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStar(ctx, time) {
  const pulse = 1 + Math.sin(time * 0.8) * 0.03;
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 260 * pulse);
  glow.addColorStop(0, 'rgba(255, 247, 214, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 214, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 260 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VELMARA', 0, 56);
}

function drawBelt(ctx, time) {
  ctx.fillStyle = 'rgba(160, 140, 110, 0.75)';
  for (const rock of ROCKS) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.spin + time * 0.05);
    ctx.fillRect(-rock.r / 2, -rock.r / 2, rock.r, rock.r * 0.7);
    ctx.restore();
  }
}

function drawCaches(ctx, state, time, view) {
  for (const cache of CACHES) {
    if (state.takenCaches.has(cache)) continue;
    // Wholly off-screen: skip it entirely, label included.
    if (cache.x < view.left || cache.x > view.right || cache.y < view.top || cache.y > view.bottom) continue;
    const bob = Math.sin(time * 2 + cache.x) * 3;
    ctx.fillStyle = '#3ddc84';
    ctx.strokeStyle = 'rgba(61, 220, 132, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cache.x, cache.y + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06121f';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('F', cache.x, cache.y + bob + 5);
    ctx.fillStyle = 'rgba(61, 220, 132, 0.85)';
    ctx.font = '11px monospace';
    ctx.fillText(`FUEL +${cache.fuel}`, cache.x, cache.y + bob + 28);
  }
}

function drawDock(ctx, state, time) {
  const { x, y, radius } = DOCK;
  const near = Math.hypot(state.ship.x - x, state.ship.y - y) < radius + 90;
  // Dock ring.
  ctx.strokeStyle = near ? '#3ddc84' : 'rgba(61, 220, 132, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  // Rotating spokes.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = 'rgba(61, 220, 132, 0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(radius * 0.55, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();
  }
  ctx.restore();
  // Dock hub.
  ctx.fillStyle = '#123b28';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3ddc84';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3ddc84';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL DOCK', x, y + radius + 20);
  if (near) {
    ctx.fillStyle = '#bfffd9';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(state.credits >= WORLD.refuelCost ? 'HOLD R — REFUEL (25 CR)' : 'NOT ENOUGH CREDITS', x, y + radius + 38);
  }
}

function drawSite(ctx, site, state, time) {
  const done = state.scanned.has(site.id);
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  // A pulsing halo marks a site worth flying to.
  const halo = ctx.createRadialGradient(site.x, site.y, 4, site.x, site.y, 70);
  halo.addColorStop(0, done ? 'rgba(255, 214, 110, 0.30)' : `rgba(199, 125, 255, ${0.18 + pulse * 0.18})`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(site.x, site.y, 70, 0, Math.PI * 2);
  ctx.fill();

  if (site.kind === 'derelict') {
    // Broken station: two hull plates drifting apart, blinking light.
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(Math.sin(time * 0.2) * 0.08);
    ctx.fillStyle = '#7d8894';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = '#4a545e';
    ctx.fillRect(8, 6, 20, 8);
    ctx.fillStyle = pulse > 0.6 ? '#ff5a5a' : '#5e1206';
    ctx.beginPath();
    ctx.arc(-18, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // The anomaly: concentric rings that breathe.
    ctx.strokeStyle = `rgba(199, 125, 255, ${0.5 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(site.x, site.y, 10 + i * 9 + pulse * 4, time * (i % 2 ? 0.6 : -0.6), time * (i % 2 ? 0.6 : -0.6) + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#e3c2ff';
    ctx.beginPath();
    ctx.arc(site.x, site.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = done ? '#ffd66e' : '#e3c2ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(done ? `✓ ${site.name}` : `? ${site.name}`, site.x, site.y + site.radius + 22);
}

function drawTrajectory(ctx, state) {
  const speed = shipSpeed(state.ship);
  if (speed < 30) return;
  const points = predictedPath(state.ship, 2.2, 14);
  ctx.strokeStyle = 'rgba(80, 220, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Thrust flame: flickering triangle behind the engine.
  if (ship.thrusting) {
    const flicker = 20 + Math.random() * 12;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.8)');
    flame.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-13 - flicker, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Exhaust motes.
  for (const mote of ship.exhaust) {
    const alpha = 1 - mote.age / mote.life;
    ctx.fillStyle = `rgba(255, 180, 80, ${alpha * 0.8})`;
    ctx.beginPath();
    ctx.arc(mote.x - ship.x, mote.y - ship.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hull: a swept survey dart, pale against the dark.
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, -3);
  ctx.lineTo(-14, -3);
  ctx.lineTo(-14, 3);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  // Gold survey stripe and cockpit.
  ctx.fillStyle = '#ffd66e';
  ctx.fillRect(-2, -1.5, 10, 3);
  ctx.fillStyle = '#50dcff';
  ctx.beginPath();
  ctx.arc(8, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Waypoint marker.
  if (ship.waypoint) {
    ctx.strokeStyle = 'rgba(80, 220, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.waypoint.x, ship.waypoint.y, 10 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ship.waypoint.x - 14, ship.waypoint.y);
    ctx.lineTo(ship.waypoint.x + 14, ship.waypoint.y);
    ctx.moveTo(ship.waypoint.x, ship.waypoint.y - 14);
    ctx.lineTo(ship.waypoint.x, ship.waypoint.y + 14);
    ctx.stroke();
  }
}
