export class InputManager {
  constructor() {
    this.state = {
      left: false,
      right: false,
      jumpPressed: false,
      jumpHeld: false,
      rewind: false,
      compassPressed: false,
      resetPressed: false,
    };

    this._bindKeyboard();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (code === 'ArrowLeft' || code === 'KeyA') this.state.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') this.state.right = true;

      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        if (!this.state.jumpHeld) this.state.jumpPressed = true;
        this.state.jumpHeld = true;
      }

      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyZ' || code === 'KeyX') {
        this.state.rewind = true;
      }

      if (code === 'KeyE' || code === 'KeyC') {
        if (!this._compassHeld) this.state.compassPressed = true;
        this._compassHeld = true;
      }

      if (code === 'KeyR') {
        this.state.resetPressed = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') this.state.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') this.state.right = false;

      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        this.state.jumpHeld = false;
      }

      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyZ' || code === 'KeyX') {
        this.state.rewind = false;
      }

      if (code === 'KeyE' || code === 'KeyC') {
        this._compassHeld = false;
      }
    });

    window.addEventListener('blur', () => this.clearAll());
  }

  setTouchControl(control, active) {
    if (control === 'left') this.state.left = active;
    if (control === 'right') this.state.right = active;
    if (control === 'rewind') this.state.rewind = active;

    if (control === 'jump') {
      if (active && !this.state.jumpHeld) this.state.jumpPressed = true;
      this.state.jumpHeld = active;
    }

    if (control === 'compass' && active) {
      this.state.compassPressed = true;
    }

    if (control === 'reset' && active) {
      this.state.resetPressed = true;
    }
  }

  consumeEdgeTriggers() {
    const triggers = {
      jumpPressed: this.state.jumpPressed,
      compassPressed: this.state.compassPressed,
      resetPressed: this.state.resetPressed,
    };
    this.state.jumpPressed = false;
    this.state.compassPressed = false;
    this.state.resetPressed = false;
    return triggers;
  }

  clearAll() {
    this.state.left = false;
    this.state.right = false;
    this.state.jumpPressed = false;
    this.state.jumpHeld = false;
    this.state.rewind = false;
    this.state.compassPressed = false;
    this.state.resetPressed = false;
    this._compassHeld = false;
  }
}