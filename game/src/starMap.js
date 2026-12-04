// starMap.js — the chart: a small minimap in the corner of the HUD and
// the full star map (M) that shows every world, its scanned state and the
// routes between them.

import { BELT, DOCK, PLANETS, SITES, WORLD, planetPosition } from './config.js';

// The minimap: a small square in the bottom-right corner.
export function drawMinimap(ctx, state, width, height) {
  const size = 150;
  const x0 = width - size - 14;
  const y0 = height - size - 34;
  const scale = size / (WORLD.worldRadius * 2);
  const centre = (v) => v * scale + size / 2;

  ctx.fillStyle = 'rgba(6, 18, 34, 0.78)';
  ctx.fillRect(x0, y0, size, size);
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, size, size);

  // The star.
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(x0 + centre(0), y0 + centre(0), 4, 0, Math.PI * 2);
  ctx.fill();

  // Orbit rings.
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.18)';
  for (const planet of PLANETS) {
    ctx.beginPath();
    ctx.arc(x0 + centre(0), y0 + centre(0), planet.orbit * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Planets: gold when charted, pale when not.
  for (const planet of PLANETS) {
    const pos = planetPosition(planet);
    ctx.fillStyle = state.scanned.has(planet.id) ? '#ffd66e' : '#9fc6e8';
    ctx.beginPath();
    ctx.arc(x0 + centre(pos.x), y0 + centre(pos.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hidden sites as diamonds.
  for (const site of SITES) {
    ctx.fillStyle = state.scanned.has(site.id) ? '#ffd66e' : '#c77dff';
    const sx = x0 + centre(site.x);
    const sy = y0 + centre(site.y);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 4);
    ctx.lineTo(sx + 4, sy);
    ctx.lineTo(sx, sy + 4);
    ctx.lineTo(sx - 4, sy);
    ctx.closePath();
    ctx.fill();
  }

  // The dock.
  ctx.fillStyle = '#3ddc84';
  ctx.fillRect(x0 + centre(DOCK.x) - 2, y0 + centre(DOCK.y) - 2, 4, 4);

  // The ship: a bright triangle that always stands out.
  const shipX = x0 + centre(state.ship.x);
  const shipY = y0 + centre(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(state.ship.angle);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(220, 239, 255, 0.62)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CHART · M FOR FULL MAP', x0, y0 + size + 14);
}

// The full star map overlay: the whole Reach on one screen.
export function drawStarMap(ctx, state, width, height) {
  // Opaque: the chart replaces the HUD entirely while it is open.
  ctx.fillStyle = '#02060e';
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2 + 20;
  const scale = Math.min(width, height - 120) / 2 / (WORLD.worldRadius * 1.08);
  const px = (v) => cx + v * scale;
  const py = (v) => cy + v * scale;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('STAR MAP — THE VELMARA REACH', cx, 52);
  ctx.fillStyle = 'rgba(220, 239, 255, 0.62)';
  ctx.font = '13px monospace';
  const charted = state.planets.filter((p) => state.scanned.has(p.id)).length;
  ctx.fillText(`CHARTED ${charted}/7 WORLDS · ${state.sites.filter((s) => state.scanned.has(s.id)).length}/2 SITES · PRESS M TO CLOSE`, cx, 78);

  // Orbit rings.
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.22)';
  ctx.lineWidth = 1;
  for (const planet of PLANETS) {
    ctx.beginPath();
    ctx.arc(cx, cy, planet.orbit * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The asteroid belt.
  ctx.strokeStyle = 'rgba(180, 160, 130, 0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, BELT.orbit * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;

  // The star.
  const star = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
  star.addColorStop(0, '#fff7d6');
  star.addColorStop(0.4, '#ffd66e');
  star.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = star;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('VELMARA', cx, cy + 42);

  // Route lines: dock to each uncharted world, dashed and faint.
  ctx.strokeStyle = 'rgba(80, 220, 255, 0.25)';
  ctx.setLineDash([4, 7]);
  for (const planet of PLANETS) {
    if (state.scanned.has(planet.id)) continue;
    const pos = planetPosition(planet);
    ctx.beginPath();
    ctx.moveTo(px(DOCK.x), py(DOCK.y));
    ctx.lineTo(px(pos.x), py(pos.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Planets.
  for (const planet of PLANETS) {
    const pos = planetPosition(planet);
    const done = state.scanned.has(planet.id);
    const r = Math.max(10, planet.radius * scale * 2.2);
    ctx.fillStyle = planet.palette[1];
    ctx.beginPath();
    ctx.arc(px(pos.x), py(pos.y), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = done ? '#ffd66e' : 'rgba(220, 239, 255, 0.7)';
    ctx.lineWidth = done ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(px(pos.x), py(pos.y), r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = done ? '#ffd66e' : '#dcefff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(done ? `✓ ${planet.name}` : planet.name, px(pos.x), py(pos.y) - r - 8);
    ctx.fillStyle = 'rgba(220, 239, 255, 0.6)';
    ctx.font = '11px monospace';
    ctx.fillText(planet.type.toUpperCase(), px(pos.x), py(pos.y) + r + 15);
  }

  // Sites.
  for (const site of SITES) {
    const done = state.scanned.has(site.id);
    const sx = px(site.x);
    const sy = py(site.y);
    ctx.fillStyle = done ? '#ffd66e' : '#c77dff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 8);
    ctx.lineTo(sx + 8, sy);
    ctx.lineTo(sx, sy + 8);
    ctx.lineTo(sx - 8, sy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = done ? '#ffd66e' : '#e3c2ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(done ? `✓ ${site.name}` : `? ${site.name}`, sx, sy - 14);
  }

  // The dock: dot plus a label to its left, clear of the inner worlds.
  ctx.fillStyle = '#3ddc84';
  ctx.beginPath();
  ctx.arc(px(DOCK.x), py(DOCK.y), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3ddc84';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('KESTREL DOCK', px(DOCK.x) - 10, py(DOCK.y) + 4);
  ctx.textAlign = 'center';

  // The ship: a bright triangle. No label — the centre of the chart is
  // already crowded with planet names, and the triangle speaks for itself.
  ctx.save();
  ctx.translate(px(state.ship.x), py(state.ship.y));
  ctx.rotate(state.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Legend.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220, 239, 255, 0.7)';
  ctx.font = '12px monospace';
  ctx.fillText('●  WORLD      ◆  HIDDEN SITE      ●  DOCK      GOLD = CHARTED', 24, height - 18);
}
