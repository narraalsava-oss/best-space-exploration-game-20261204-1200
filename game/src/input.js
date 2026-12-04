// input.js — keyboard and mouse: thrust, steering, scan, star map, dock.
// One object holds the whole control state so the loop never reads the DOM.

export function createInput() {
  return {
    // Held keys.
    up: false,
    down: false,
    left: false,
    right: false,
    // Derived each frame in main.js.
    thrust: false,
    brake: false,
    // Hold to scan the nearest body.
    scan: false,
    // Hold to refuel at the dock.
    refuel: false,
    // Mouse position in screen pixels (for waypoint clicks).
    mouseX: 0,
    mouseY: 0,
    // A click that has not been consumed yet.
    clicked: false,
    // One-shot actions, consumed by the loop.
    toggleMap: false,
    restart: false,
    start: false,
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'scan',
  KeyR: 'refuel',
  Space: 'down', // Space is also a retro burn: it maps to the same key as S.
};

export function bindInput(input, canvas, onFirstGesture) {
  const key = (event, value) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = value;
      event.preventDefault();
    }
    if (event.code === 'KeyM' && value) input.toggleMap = true;
    if (event.code === 'Enter' && value) input.start = true;
    if (event.code === 'KeyR' && value) input.restart = true;
  };
  window.addEventListener('keydown', (event) => {
    if (!event.repeat) onFirstGesture();
    key(event, true);
  });
  window.addEventListener('keyup', (event) => key(event, false));
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.scan = input.refuel = input.brake = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    onFirstGesture();
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.clicked = true;
    // Mouse held down also scans, so a click-and-hold charts a world.
    input.scan = true;
  });
  canvas.addEventListener('pointerup', () => {
    input.scan = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

// Derive thrust/brake from the held movement keys each frame.
export function deriveInput(input) {
  input.thrust = input.up;
  input.brake = input.down;
}
