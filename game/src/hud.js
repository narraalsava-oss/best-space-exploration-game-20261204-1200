// hud.js — the heads-up display: fuel, ore, data, credits, the mission
// clock, the objective, and the discovery log down the right side.
// Everything is drawn on the canvas so the HUD is in every screenshot.

import { WORLD } from './config.js';

const PANEL = 'rgba(6, 18, 34, 0.78)';
const PANEL_EDGE = 'rgba(120, 200, 255, 0.35)';
const TEXT = '#dcefff';
const DIM = 'rgba(220, 239, 255, 0.62)';
const GOLD = '#ffd66e';
const CYAN = '#50dcff';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function fuelBar(ctx, x, y, w, fuel) {
  const frac = Math.max(0, Math.min(1, fuel / WORLD.fuelMax));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(x, y, w, 14);
  const color = frac > 0.5 ? '#3ddc84' : frac > 0.25 ? '#ffc857' : '#ff5a5a';
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * frac, 14);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, 14);
  ctx.fillStyle = '#06121f';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`FUEL ${Math.ceil(fuel)}`, x + w / 2, y + 11);
  ctx.textAlign = 'left'; // the bar centres its label; the HUD reads left-aligned.
}

export function drawHud(ctx, state, width, height) {
  const margin = 14;

  // ---- Top-left: ship status ----
  panel(ctx, margin, margin, 300, 96);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 17px monospace';
  ctx.fillText('KESTREL-9  ·  SURVEY VESSEL', margin + 12, margin + 22);
  fuelBar(ctx, margin + 12, margin + 32, 276, state.fuel);
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = GOLD;
  ctx.fillText(`ORE ${state.ore}`, margin + 12, margin + 70);
  ctx.fillStyle = CYAN;
  ctx.fillText(`DATA ${state.data}`, margin + 104, margin + 70);
  ctx.fillStyle = TEXT;
  ctx.fillText(`CREDITS ${state.credits}`, margin + 196, margin + 70);
  ctx.font = '12px monospace';
  ctx.fillStyle = DIM;
  const scannedPlanets = state.planets.filter((p) => state.scanned.has(p.id)).length;
  ctx.fillText(`OBJECTIVE: CHART ${scannedPlanets}/7 WORLDS`, margin + 12, margin + 90);

  // ---- Top-right: mission clock ----
  panel(ctx, width - margin - 190, margin, 190, 64);
  ctx.textAlign = 'right';
  const left = Math.max(0, WORLD.missionSeconds - state.elapsed);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 120 ? '#ff5a5a' : TEXT;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`${mm}:${ss}`, width - margin - 14, margin + 32);
  ctx.fillStyle = DIM;
  ctx.font = '11px monospace';
  ctx.fillText('MISSION TIME LEFT', width - margin - 14, margin + 50);

  // ---- Right side: discovery log ----
  const logW = 300;
  const logH = 34 + state.log.length * 52;
  panel(ctx, width - margin - logW, margin + 78, logW, Math.max(86, logH));
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('— DISCOVERY LOG —', width - margin - logW + 12, margin + 78 + 22);
  ctx.font = '12px monospace';
  state.log.slice(0, 4).forEach((entry, i) => {
    const y = margin + 78 + 44 + i * 52;
    ctx.fillStyle = CYAN;
    ctx.fillText(`▸ ${entry.name}`, width - margin - logW + 12, y);
    ctx.fillStyle = TEXT;
    ctx.fillText(entry.reward, width - margin - logW + 12, y + 16);
    ctx.fillStyle = DIM;
    ctx.font = '11px monospace';
    ctx.fillText(truncate(entry.text, 34), width - margin - logW + 12, y + 31);
    ctx.font = '12px monospace';
  });
  if (state.log.length === 0) {
    ctx.fillStyle = DIM;
    ctx.font = '12px monospace';
    ctx.fillText('No discoveries yet.', width - margin - logW + 12, margin + 78 + 44);
    ctx.fillText('Fly to a world and hold E to scan.', width - margin - logW + 12, margin + 78 + 62);
  }

  // ---- Bottom-left: controls hint ----
  ctx.font = '12px monospace';
  ctx.fillStyle = DIM;
  ctx.textAlign = 'left';
  ctx.fillText('W thrust · A/D steer · S retro · E scan · M star map · R refuel at dock', margin, height - margin - 6);

  // ---- Bottom-center: nearest body hint ----
  if (state.nearest) {
    const body = state.nearest;
    const label = state.scanned.has(body.id)
      ? `${body.name} — CHARTED`
      : body.dist <= body.radius + 170
        ? `${body.name} — IN SCAN RANGE · HOLD E`
        : `${body.name} — ${Math.round(body.dist)}u`;
    ctx.textAlign = 'center';
    ctx.fillStyle = body.dist <= body.radius + 170 ? CYAN : DIM;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label, width / 2, height - margin - 6);
  }

  // ---- Discovery banner ----
  if (state.scan.banner) {
    const age = state.scan.bannerAge;
    const alpha = age < 0.3 ? age / 0.3 : age > 3.8 ? Math.max(0, (4.5 - age) / 0.7) : 1;
    const banner = state.scan.banner;
    const bw = 560;
    const bh = 132;
    const bx = (width - bw) / 2;
    const by = 118;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(6, 18, 34, 0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`✦ ${banner.title} ✦`, width / 2, by + 30);
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(banner.name, width / 2, by + 64);
    ctx.fillStyle = DIM;
    ctx.font = '13px monospace';
    ctx.fillText(banner.sub, width / 2, by + 86);
    ctx.fillStyle = CYAN;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(banner.reward, width / 2, by + 110);
    ctx.restore();
  }
}

function truncate(text, max) {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

// Centre-screen text for title, mission complete and mission failed.
export function drawCentreScreen(ctx, state, width, height) {
  ctx.fillStyle = 'rgba(3, 8, 18, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  if (state.phase === 'title') {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 54px monospace';
    ctx.fillText('STARFALL SURVEY', width / 2, height / 2 - 110);
    ctx.fillStyle = CYAN;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CHARTING THE VELMARA REACH', width / 2, height / 2 - 74);
    ctx.fillStyle = TEXT;
    ctx.font = '16px monospace';
    ctx.fillText('Pilot KESTREL-9 across seven uncharted worlds.', width / 2, height / 2 - 28);
    ctx.fillText('Scan every world before your fuel — or your time — runs out.', width / 2, height / 2 - 4);
    ctx.fillStyle = DIM;
    ctx.font = '14px monospace';
    ctx.fillText('W thrust · A/D steer · S retro burn · E hold to scan · M star map', width / 2, height / 2 + 34);
    ctx.fillText('Refuel at KESTREL DOCK (R) — it costs credits. Outer worlds pay more.', width / 2, height / 2 + 58);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PRESS ENTER TO LAUNCH', width / 2, height / 2 + 104);
  } else if (state.phase === 'complete') {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 46px monospace';
    ctx.fillText('THE REACH IS CHARTED!', width / 2, height / 2 - 90);
    ctx.fillStyle = TEXT;
    ctx.font = '20px monospace';
    ctx.fillText(`All 7 worlds surveyed · ${state.data} DATA · ${state.ore} ORE`, width / 2, height / 2 - 46);
    ctx.fillStyle = CYAN;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`SCORE ${state.data + state.ore}   ·   FUEL LEFT ${Math.ceil(state.fuel)}`, width / 2, height / 2 - 8);
    ctx.fillStyle = DIM;
    ctx.font = '15px monospace';
    const stars = state.fuel > 50 ? '★★★' : state.fuel > 25 ? '★★' : '★';
    ctx.fillText(`Survey rating ${stars}`, width / 2, height / 2 + 30);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px monospace';
    ctx.fillText('PRESS R TO FLY AGAIN', width / 2, height / 2 + 78);
  } else if (state.phase === 'over') {
    ctx.fillStyle = '#ff5a5a';
    ctx.font = 'bold 46px monospace';
    ctx.fillText(state.failReason === 'time' ? 'TIME RAN OUT' : 'STRANDED IN THE DARK', width / 2, height / 2 - 90);
    ctx.fillStyle = TEXT;
    ctx.font = '18px monospace';
    const charted = state.planets.filter((p) => state.scanned.has(p.id)).length;
    ctx.fillText(`You charted ${charted}/7 worlds · ${state.data} DATA · ${state.ore} ORE`, width / 2, height / 2 - 46);
    ctx.fillStyle = DIM;
    ctx.font = '15px monospace';
    ctx.fillText('The Reach keeps its secrets — this time.', width / 2, height / 2 - 8);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px monospace';
    ctx.fillText('PRESS R TO TRY AGAIN', width / 2, height / 2 + 40);
  }
}
