// ship.js — the survey vessel KESTREL-9: Newtonian flight, thrust and drift.
// The ship never stops on its own: thrust adds velocity, space keeps it.

export function createShip() {
  return {
    // World position, in chart units.
    x: 330,
    y: 380,
    // Velocity, in chart units per second.
    vx: 0,
    vy: 0,
    // Nose direction, radians. 0 points right, -PI/2 points up.
    angle: -Math.PI / 2,
    // Where the pilot last pointed the mouse (waypoint), or null.
    waypoint: null,
    // True while the main engine is firing this frame.
    thrusting: false,
    // True while the retro burn is firing this frame.
    braking: false,
    // Exhaust particles trailing the ship.
    exhaust: [],
  };
}

// Thrust power and how much fuel one second of full burn costs.
export const THRUST = 260;
export const BURN_RATE = 5.5;
export const MAX_SPEED = 420;
export const DRAG = 0.12;

export function steerShip(ship, input, dt) {
  const turning = 3.4 * dt;
  if (input.left) ship.angle -= turning;
  if (input.right) ship.angle += turning;

  // Mouse waypoint: the nose swings toward it on its own.
  if (ship.waypoint) {
    const want = Math.atan2(ship.waypoint.y - ship.y, ship.waypoint.x - ship.x);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-turning, Math.min(turning, diff));
  }

  ship.thrusting = false;
  ship.braking = false;
  if (input.thrust) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.thrusting = true;
  }
  if (input.brake) {
    ship.vx -= ship.vx * 1.6 * dt;
    ship.vy -= ship.vy * 1.6 * dt;
    ship.braking = true;
  }

  // A whisper of drag keeps the ship tame without killing the drift.
  ship.vx -= ship.vx * DRAG * dt;
  ship.vy -= ship.vy * DRAG * dt;

  // Cap the speed so the chart stays readable.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The edge of the chart pushes the ship gently back in.
  const dist = Math.hypot(ship.x, ship.y);
  if (dist > 3400) {
    const pull = (dist - 3400) * 0.02;
    ship.vx -= (ship.x / dist) * pull;
    ship.vy -= (ship.y / dist) * pull;
  }

  // Waypoint reached: stop pointing at it.
  if (ship.waypoint && Math.hypot(ship.waypoint.x - ship.x, ship.waypoint.y - ship.y) < 24) {
    ship.waypoint = null;
  }

  updateExhaust(ship, dt);
}

// Spawn and age the glowing exhaust motes behind the engine.
function updateExhaust(ship, dt) {
  if (ship.thrusting) {
    const tailX = ship.x - Math.cos(ship.angle) * 16;
    const tailY = ship.y - Math.sin(ship.angle) * 16;
    for (let i = 0; i < 3; i++) {
      ship.exhaust.push({
        x: tailX + (Math.random() - 0.5) * 6,
        y: tailY + (Math.random() - 0.5) * 6,
        vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
        vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
        life: 0.5 + Math.random() * 0.3,
        age: 0,
      });
    }
  }
  for (const mote of ship.exhaust) {
    mote.age += dt;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
  }
  ship.exhaust = ship.exhaust.filter((mote) => mote.age < mote.life);
}

// Where the ship will be in the next few seconds, for the dashed guide line.
export function predictedPath(ship, seconds, steps) {
  const points = [];
  let x = ship.x;
  let y = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  const step = seconds / steps;
  for (let i = 0; i < steps; i++) {
    vx -= vx * DRAG * step;
    vy -= vy * DRAG * step;
    x += vx * step;
    y += vy * step;
    points.push({ x, y });
  }
  return points;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
