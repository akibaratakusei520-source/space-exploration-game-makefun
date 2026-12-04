// Starlight Cartographer — keyboard and mouse input.
// One clear job: turn raw DOM events into a small, testable input state.

/**
 * Tracks held keys, edge-triggered presses, and mouse clicks in canvas
 * coordinates. The game polls this each frame; nothing here knows about
 * ships, planets or the game loop.
 */
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.anyGesture = false; // first key/click: the moment audio may start
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      this.keys.add(event.code);
      this.pressed.add(event.code);
      this.anyGesture = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('mousedown', (event) => {
      this.mouse.down = true;
      this.anyGesture = true;
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  /** True while the key is held down. */
  held(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  /** True only on the frame the key went down; consumed by endFrame. */
  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  /** Thrust direction from WASD / arrows, as a unit-ish vector (0,0 when idle). */
  thrustVector() {
    let x = 0;
    let y = 0;
    if (this.held('KeyA', 'ArrowLeft')) x -= 1;
    if (this.held('KeyD', 'ArrowRight')) x += 1;
    if (this.held('KeyW', 'ArrowUp')) y -= 1;
    if (this.held('KeyS', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** True when a click happened since the last endFrame. */
  clickConsumed() {
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return clicked;
  }

  /** Clear edge-triggered state; call once per frame after the game reads it. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
