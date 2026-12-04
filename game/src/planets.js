// planets.js — how each world looks: procedural canvas art, no images.
// Every planet kind paints itself differently so each reads as a place
// in a single frame: bands, craters, fire, frost, jungle, sand, sea.

import { mulberry32, planetPosition } from './config.js';

// Seeded speckles so a planet's craters and clouds never move between runs.
function speckles(seed, count) {
  const rand = mulberry32(seed);
  const dots = [];
  for (let i = 0; i < count; i++) {
    dots.push({ a: rand() * Math.PI * 2, d: Math.sqrt(rand()) * 0.82, r: 0.03 + rand() * 0.09 });
  }
  return dots;
}

const SURFACE_DOTS = {};
function dotsFor(planet, count) {
  if (!SURFACE_DOTS[planet.id]) SURFACE_DOTS[planet.id] = speckles(planet.orbit, count);
  return SURFACE_DOTS[planet.id];
}

// Draw one planet at its world position. ctx is already in world space.
export function drawPlanet(ctx, planet, time, scanned) {
  const pos = planetPosition(planet);
  const r = planet.radius;
  const [deep, mid, light, glow] = planet.palette;

  // Soft halo: scanned worlds glow gold, uncharted ones glimmer faintly.
  const halo = ctx.createRadialGradient(pos.x, pos.y, r * 0.6, pos.x, pos.y, r * 2.1);
  halo.addColorStop(0, scanned ? 'rgba(255, 214, 110, 0.20)' : 'rgba(140, 190, 255, 0.10)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Rings first (behind the globe) for the ringed giant.
  if (planet.kind === 'ringed') drawRings(ctx, pos, r);

  // The globe itself.
  const globe = ctx.createRadialGradient(pos.x - r * 0.35, pos.y - r * 0.35, r * 0.1, pos.x, pos.y, r);
  globe.addColorStop(0, light);
  globe.addColorStop(0.55, mid);
  globe.addColorStop(1, deep);
  ctx.fillStyle = globe;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Kind-specific surface detail.
  if (planet.kind === 'ocean') drawOcean(ctx, pos, r, time);
  if (planet.kind === 'desert') drawDunes(ctx, pos, r);
  if (planet.kind === 'jungle') drawCanopy(ctx, pos, r, time);
  if (planet.kind === 'moon') drawCraters(ctx, pos, r, planet);
  if (planet.kind === 'lava') drawLava(ctx, pos, r, time);
  if (planet.kind === 'ice') drawIce(ctx, pos, r, time);
  if (planet.kind === 'ringed') drawBands(ctx, pos, r, time);

  // Night side: a crescent of shadow on the far side from the star.
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  const shade = ctx.createLinearGradient(pos.x - r, pos.y - r, pos.x + r, pos.y + r);
  shade.addColorStop(0, 'rgba(0, 0, 20, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 20, 0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(pos.x - r, pos.y - r, r * 2, r * 2);
  ctx.restore();

  // Name label under the globe, with a scan tick when charted.
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = scanned ? '#ffd66e' : '#cfe6ff';
  ctx.fillText(scanned ? `✓ ${planet.name}` : planet.name, pos.x, pos.y + r + 22);
  ctx.font = '11px monospace';
  ctx.fillStyle = 'rgba(207, 230, 255, 0.65)';
  ctx.fillText(planet.type.toUpperCase(), pos.x, pos.y + r + 38);
}

function drawRings(ctx, pos, r) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(-0.42);
  ctx.scale(1, 0.30);
  for (const [inner, outer, color] of [
    [r * 1.25, r * 1.55, 'rgba(232, 201, 138, 0.55)'],
    [r * 1.62, r * 1.95, 'rgba(201, 163, 95, 0.45)'],
    [r * 2.02, r * 2.30, 'rgba(242, 221, 176, 0.35)'],
  ]) {
    ctx.beginPath();
    ctx.arc(0, 0, outer, 0, Math.PI * 2);
    ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawOcean(ctx, pos, r, time) {
  // Slow swirls of cloud drifting over the sea.
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const y = pos.y - r * 0.5 + i * r * 0.5;
    ctx.beginPath();
    for (let x = -r; x <= r; x += 8) {
      const yy = y + Math.sin(x * 0.05 + time * 0.4 + i * 2) * 7;
      if (x === -r) ctx.moveTo(pos.x + x, yy);
      else ctx.lineTo(pos.x + x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawDunes(ctx, pos, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(242, 212, 154, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(pos.x - r * 0.4, pos.y + r * (0.9 - i * 0.45), r * 1.1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanopy(ctx, pos, r, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  for (const dot of dotsFor({ id: 'veyl', orbit: 1010 }, 26)) {
    const x = pos.x + Math.cos(dot.a) * dot.d * r;
    const y = pos.y + Math.sin(dot.a) * dot.d * r;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2 + dot.a * 5);
    ctx.fillStyle = `rgba(168, 224, 122, ${0.25 + pulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(x, y, dot.r * r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCraters(ctx, pos, r, planet) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  for (const dot of dotsFor(planet, 14)) {
    const x = pos.x + Math.cos(dot.a) * dot.d * r;
    const y = pos.y + Math.sin(dot.a) * dot.d * r;
    ctx.fillStyle = 'rgba(60, 70, 80, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, dot.r * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 237, 242, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, dot.r * r, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLava(ctx, pos, r, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const wobble = Math.sin(time * 1.6 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(pos.x - r, pos.y - r * 0.4 + i * r * 0.4 + wobble);
    ctx.bezierCurveTo(
      pos.x - r * 0.3, pos.y - r * 0.7 + i * r * 0.4,
      pos.x + r * 0.3, pos.y - r * 0.1 + i * r * 0.4,
      pos.x + r, pos.y - r * 0.4 + i * r * 0.4 - wobble,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawIce(ctx, pos, r, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(111, 168, 201, 0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = pos.y - r * 0.7 + i * r * 0.35;
    ctx.beginPath();
    ctx.moveTo(pos.x - r, y);
    for (let x = -r; x <= r; x += 14) {
      ctx.lineTo(pos.x + x, y + Math.sin(x * 0.09 + i * 1.7 + time * 0.3) * 4);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawBands(ctx, pos, r, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  const bands = ['rgba(242, 221, 176, 0.5)', 'rgba(138, 106, 45, 0.45)', 'rgba(232, 201, 138, 0.4)'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = bands[i % bands.length];
    const y = pos.y - r + (i * r * 2) / 6;
    ctx.fillRect(pos.x - r, y, r * 2, r / 3.4);
  }
  // The great storm: a slow oval that never stops turning.
  const sx = pos.x + r * 0.25;
  const sy = pos.y + r * 0.3 + Math.sin(time * 0.5) * 2;
  ctx.fillStyle = 'rgba(184, 50, 29, 0.55)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
