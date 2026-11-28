// Turkey Run — input: keyboard, mouse and touch, one tiny state.
// Jump, duck/hide, pause, mute, restart — each key reports its edge once.

const held = new Set();
const pressed = new Set();
let clickPoint = null;
let clicked = false;

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const DUCK_KEYS = ['ArrowDown', 'KeyS'];

export function bindInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    if (JUMP_KEYS.includes(e.code) || DUCK_KEYS.includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    clickPoint = point(e);
    clicked = true;
    held.add('Pointer');
    pressed.add('Pointer');
  });
  canvas.addEventListener('pointerup', () => held.delete('Pointer'));
}

export function jumpPressed() {
  return JUMP_KEYS.some((k) => pressed.has(k)) || pressed.has('Pointer');
}

export function duckHeld() {
  return DUCK_KEYS.some((k) => held.has(k));
}

export function keyPressed(code) {
  return pressed.has(code);
}

// The last click's canvas coordinates, or null when there was none.
export function takeClick() {
  if (!clicked) return null;
  clicked = false;
  const p = clickPoint;
  clickPoint = null;
  return p;
}

// Call once per frame after the game has read the edges.
export function endFrame() {
  pressed.clear();
}
