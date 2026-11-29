// Ember Clash — keyboard and mouse input. One job: turn raw key and mouse
// events into per-player intents (left, right, jump, block, light, heavy,
// special, dash) and edge-triggered presses for menus.
export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  light: ['KeyF'],
  heavy: ['KeyG'],
  special: ['KeyH'],
  dash: ['KeyR'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  light: ['Comma'],
  heavy: ['Period'],
  special: ['Slash'],
  dash: ['ShiftRight'],
};

const ALL_KEYS = [...Object.values(P1_KEYS), ...Object.values(P2_KEYS)].flat();

function emptyIntent() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
}

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 };
    this.onKeyDown = (event) => {
      if (ALL_KEYS.includes(event.code) || event.code === 'Enter' || event.code === 'Escape' || event.code === 'Space') {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this.onKeyUp = (event) => this.down.delete(event.code);
    this.onMouseMove = (event) => {
      const rect = event.target.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
    };
    this.onMouseDown = (event) => {
      const rect = event.target.getBoundingClientRect();
      this.mouse.clicked = true;
      this.mouse.clickedX = event.clientX - rect.left;
      this.mouse.clickedY = event.clientY - rect.top;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  intentFor(mapping) {
    const intent = emptyIntent();
    for (const [action, codes] of Object.entries(mapping)) {
      intent[action] = codes.some((code) => this.down.has(code));
    }
    return intent;
  }

  pressedFor(mapping) {
    const intent = emptyIntent();
    for (const [action, codes] of Object.entries(mapping)) {
      intent[action] = codes.some((code) => this.pressed.has(code));
    }
    return intent;
  }

  get player1() { return this.intentFor(P1_KEYS); }
  get player2() { return this.intentFor(P2_KEYS); }
  get player1Pressed() { return this.pressedFor(P1_KEYS); }
  get player2Pressed() { return this.pressedFor(P2_KEYS); }

  get enterPressed() { return this.pressed.has('Enter') || this.pressed.has('Space'); }
  get escapePressed() { return this.pressed.has('Escape'); }

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickedX, y: this.mouse.clickedY };
  }

  // Called at the end of every frame: edge-triggered presses live one frame.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
