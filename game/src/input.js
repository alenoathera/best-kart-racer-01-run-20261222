import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';

export const TOUCH_BUTTONS = [
  { id: 'left', label: '<', x: 34, y: 616, w: 68, h: 68 },
  { id: 'right', label: '>', x: 114, y: 616, w: 68, h: 68 },
  { id: 'gas', label: 'GAS', x: 194, y: 616, w: 84, h: 68 },
  { id: 'drift', label: 'DRIFT', x: 1020, y: 616, w: 102, h: 68 },
  { id: 'item', label: 'ITEM', x: 1134, y: 616, w: 102, h: 68 },
];

export class InputManager {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.keys = new Set();
    this.pointers = new Map();
    this.touchState = { left: false, right: false, gas: false, drift: false, item: false };
    this.prevItem = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_HEIGHT,
    };
  }

  hitTestButtons(pt) {
    for (const btn of TOUCH_BUTTONS) {
      if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
        return btn.id;
      }
    }
    return null;
  }

  recomputeTouchState() {
    this.touchState = { left: false, right: false, gas: false, drift: false, item: false };
    for (const btnId of this.pointers.values()) {
      if (btnId && btnId in this.touchState) {
        this.touchState[btnId] = true;
      }
    }
  }

  handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      if (code === 'Enter') this.onAction('start');
      if (code === 'Space') this.onAction('useItem');
      if (code === 'KeyP' || code === 'Escape') this.onAction('pause');
      if (code === 'KeyR') this.onAction('restart');
      if (code === 'KeyM') this.onAction('mute');
    }
    this.keys.add(code);
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handlePointerDown(e) {
    const pt = this.toCanvasCoords(e.clientX, e.clientY);
    const btnId = this.hitTestButtons(pt);
    this.onAction('pointer', pt, btnId);
    if (btnId) {
      this.pointers.set(e.pointerId, btnId);
      this.recomputeTouchState();
      if (btnId === 'item') {
        this.onAction('useItem');
      }
    } else {
      this.pointers.set(e.pointerId, null);
    }
  }

  handlePointerMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const pt = this.toCanvasCoords(e.clientX, e.clientY);
    const btnId = this.hitTestButtons(pt);
    if (this.pointers.get(e.pointerId) !== null || btnId !== null) {
      this.pointers.set(e.pointerId, btnId);
      this.recomputeTouchState();
    }
  }

  handlePointerUp(e) {
    if (this.pointers.has(e.pointerId)) {
      this.pointers.delete(e.pointerId);
      this.recomputeTouchState();
    }
  }

  getDriveState() {
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touchState.gas;
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS');
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touchState.left;
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touchState.right;
    const drift = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchState.drift;
    return {
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      drift,
    };
  }
}
