const Input = {
  keys: Object.create(null),

  init() {
    window.addEventListener("keydown", (event) => {
      this.keys[event.code] = true;
    });

    window.addEventListener("keyup", (event) => {
      this.keys[event.code] = false;
    });
  },

  isDown(code) {
    return Boolean(this.keys[code]);
  }
};
