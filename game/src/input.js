// Keyboard and mouse, gathered in one place. The game reads held keys for sailing
// and consumes edge events (a fresh press) for firing, docking and menu keys.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', () => { this.mouse.down = true; this.mouse.clicked = true; });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  steer() {
    let s = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) s -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) s += 1;
    return s;
  }

  /** Sail trim as a held-key rate: W lets canvas out, S reefs it in. */
  sailRate() {
    let r = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) r += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) r -= 1;
    return r;
  }

  take(code) {
    const had = this.pressed.has(code);
    this.pressed.delete(code);
    return had;
  }

  takeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }

  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
