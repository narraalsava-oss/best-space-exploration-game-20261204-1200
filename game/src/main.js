// main.js — the game loop and the whole game state: phases, fuel, the
// mission clock, refuelling, caches, winning and losing, and the demo
// presets that set up each screenshot.

import { CACHES, DOCK, PLANETS, SITES, WORLD } from './config.js';
import { createShip, steerShip, BURN_RATE } from './ship.js';
import { createScanState, scannableBodies, updateScan } from './scan.js';
import { bindInput, createInput, deriveInput } from './input.js';
import { drawHud, drawCentreScreen } from './hud.js';
import { drawMinimap, drawStarMap } from './starMap.js';
import { drawScene } from './render.js';
import { playComplete, playDenied, playDiscovery, playFuelPickup, playRefuel, playScanTick, setThrustSound, unlockAudio } from './audio.js';
import { applyDemoPreset, demoMode } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

export function createState() {
  return {
    phase: 'title', // title | playing | complete | over
    mapOpen: false,
    ship: createShip(),
    scan: createScanState(),
    planets: PLANETS,
    sites: SITES,
    scanned: new Set(),
    log: [],
    fuel: WORLD.fuelStart,
    ore: 0,
    data: 0,
    credits: WORLD.creditsStart,
    elapsed: 0,
    failReason: null,
    nearest: null,
    takenCaches: new Set(),
    zoom: 1,
    demo: false,
    refuelHeld: 0,
  };
}

let state = createState();
const input = createInput();
bindInput(input, canvas, unlockAudio);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ---- Demo presets (screenshots): ?shot=cover|scan|starmap|discovery ----
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  state.demo = true;
  state.shot = shot;
  applyDemoPreset(state, shot);
  state.phase = 'playing';
  document.title = `STARFALL SURVEY — ${shot}`;
}

// Convert a screen point to world coordinates under the current camera.
function screenToWorld(sx, sy) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    x: state.ship.x + (sx - w / 2) / state.zoom,
    y: state.ship.y + (sy - h / 2) / state.zoom,
  };
}

function resetGame() {
  state = createState();
  state.phase = 'playing';
}

function update(dt) {
  if (state.phase === 'title') {
    if (input.start) {
      input.start = false;
      state.phase = 'playing';
    }
    return;
  }
  if (state.phase === 'complete' || state.phase === 'over') {
    if (input.restart) {
      input.restart = false;
      resetGame();
    }
    return;
  }

  // Star map toggle.
  if (input.toggleMap) {
    input.toggleMap = false;
    state.mapOpen = !state.mapOpen;
  }
  if (state.mapOpen) {
    // The map pauses the flight: the chart is for planning.
    return;
  }

  if (state.demo) {
    // Freeze the staged moment: the ship holds still, the flame burns,
    // the scan ring holds its progress and the banner stays up.
    state.scan.pulse += dt;
    if (state.scan.banner) {
      state.scan.bannerAge += dt;
      if (state.scan.bannerAge > 4.5) state.scan.bannerAge = 0.8;
    }
    state.ship.thrusting = state.shot === 'cover';
    return;
  }

  if (!state.demo) state.elapsed += dt;

  // Click: set a waypoint the nose swings toward.
  if (input.clicked) {
    input.clicked = false;
    state.ship.waypoint = screenToWorld(input.mouseX, input.mouseY);
  }

  deriveInput(input);

  // Thrust burns fuel; an empty tank means drifting only.
  const canThrust = state.fuel > 0;
  if (input.thrust && !canThrust) input.thrust = false;
  steerShip(state.ship, input, dt);
  if (input.thrust && state.fuel > 0 && !state.demo) {
    state.fuel = Math.max(0, state.fuel - BURN_RATE * dt);
  }
  setThrustSound(input.thrust && !state.demo);

  // Scanning: hold E (or the mouse) near a world.
  const wasProgress = state.scan.progress;
  const found = updateScan(state.scan, state, input.scan, dt);
  if (found) {
    playDiscovery();
    statusLine.textContent = `Discovered ${found.name}: ${found.text}`;
    if (state.planets.every((p) => state.scanned.has(p.id))) {
      state.phase = 'complete';
      playComplete();
    }
  } else if (state.scan.progress > wasProgress && state.scan.progress > 0 && Math.floor(state.scan.progress * 10) !== Math.floor(wasProgress * 10)) {
    playScanTick();
  }

  // Nearest body, for the hint line.
  const near = scannableBodies(state)[0];
  state.nearest = near && near.dist < 900 ? { id: near.body.id, name: near.body.name, dist: near.dist, radius: near.body.radius } : null;

  // Fuel caches: fly through one to pick it up.
  for (const cache of CACHES) {
    if (state.takenCaches.has(cache)) continue;
    if (Math.hypot(state.ship.x - cache.x, state.ship.y - cache.y) < 40) {
      state.takenCaches.add(cache);
      state.fuel = Math.min(WORLD.fuelMax, state.fuel + cache.fuel);
      playFuelPickup();
      state.log.unshift({
        time: state.elapsed,
        name: 'FUEL CACHE',
        kind: 'cache',
        text: `Recovered a drifting fuel cache.`,
        reward: `+${cache.fuel} FUEL`,
      });
    }
  }

  // Refuel at the dock: hold R, costs credits, fills the tank.
  const dockDist = Math.hypot(state.ship.x - DOCK.x, state.ship.y - DOCK.y);
  if (input.refuel && dockDist < DOCK.radius + 90 && state.credits >= WORLD.refuelCost && state.fuel < WORLD.fuelMax) {
    state.refuelHeld += dt;
    if (state.refuelHeld > 0.8) {
      state.refuelHeld = 0;
      state.credits -= WORLD.refuelCost;
      state.fuel = WORLD.fuelMax;
      playRefuel();
      state.log.unshift({
        time: state.elapsed,
        name: 'KESTREL DOCK',
        kind: 'dock',
        text: 'Tank filled at the dock. The Reach waits.',
        reward: `-${WORLD.refuelCost} CR  ·  FUEL FULL`,
      });
    }
  } else {
    state.refuelHeld = 0;
    if (input.refuel && dockDist < DOCK.radius + 90 && state.credits < WORLD.refuelCost) {
      playDenied();
      input.refuel = false;
    }
  }

  // Stranded: no fuel and barely moving, far from help.
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (state.fuel <= 0 && speed < 12 && dockDist > DOCK.radius + 90 && !state.demo) {
    state.phase = 'over';
    state.failReason = 'fuel';
  }

  // Time ran out.
  if (state.elapsed >= WORLD.missionSeconds && !state.demo) {
    state.phase = 'over';
    state.failReason = 'time';
  }
}

function render(time) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // The scene is drawn under the camera zoom; the HUD is drawn at 1:1.
  drawScene(ctx, state, w, h, time);
  if (state.phase === 'title' || state.phase === 'complete' || state.phase === 'over') {
    drawCentreScreen(ctx, state, w, h);
  } else {
    drawHud(ctx, state, w, h);
    if (!state.mapOpen) drawMinimap(ctx, state, w, h);
    if (state.mapOpen) drawStarMap(ctx, state, w, h);
  }
}

let last = performance.now();
function frame(now) {
  // Clamp the step: a rAF timestamp a hair before the last one must never
  // run the world backwards (it once made a scan ring radius negative).
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}

// Expose the state for playtesting and screenshot scripts.
window.__game = {
  get state() { return state; },
  demoMode,
};
requestAnimationFrame(frame);
