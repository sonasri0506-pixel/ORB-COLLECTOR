const Input = {
  keys: Object.create(null),
  pressed: Object.create(null),
  scrollBlockCodes: new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space"
  ]),

  init() {
    window.addEventListener("keydown", (event) => {
      if (this.scrollBlockCodes.has(event.code)) {
        event.preventDefault();
      }
      if (!this.keys[event.code]) {
        this.pressed[event.code] = true;
      }
      this.keys[event.code] = true;
    });

    window.addEventListener("keyup", (event) => {
      this.keys[event.code] = false;
    });

    window.addEventListener("blur", () => {
      this.clear();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.clear();
      }
    });
  },

  isDown(code) {
    return Boolean(this.keys[code]);
  },

  wasPressed(code) {
    return Boolean(this.pressed[code]);
  },

  clear() {
    for (const code in this.keys) {
      this.keys[code] = false;
    }
    for (const code in this.pressed) {
      this.pressed[code] = false;
    }
  },

  endFrame() {
    for (const code in this.pressed) {
      this.pressed[code] = false;
    }
  }
};
