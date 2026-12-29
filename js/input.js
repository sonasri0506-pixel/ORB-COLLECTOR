const Input = {
  keys: Object.create(null),
  pressed: Object.create(null),

  init() {
    window.addEventListener("keydown", (event) => {
      if (!this.keys[event.code]) {
        this.pressed[event.code] = true;
      }
      this.keys[event.code] = true;
    });

    window.addEventListener("keyup", (event) => {
      this.keys[event.code] = false;
    });
  },

  isDown(code) {
    return Boolean(this.keys[code]);
  },

  wasPressed(code) {
    return Boolean(this.pressed[code]);
  },

  endFrame() {
    for (const code in this.pressed) {
      this.pressed[code] = false;
    }
  }
};
