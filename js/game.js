class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.running = false;
    this.state = CONFIG.STATES.MENU;
    this.lastTime = 0;
    this.elapsedTime = 0;
    this.loop = this.loop.bind(this);
  }

  init() {
    if (!this.ctx) {
      throw new Error("2D canvas context is unavailable.");
    }
    Input.init();
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  loop(timestamp) {
    if (!this.running) {
      return;
    }

    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();
    Input.endFrame();

    requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.state === CONFIG.STATES.MENU) {
      if (Input.wasPressed("Enter")) {
        this.state = CONFIG.STATES.PLAYING;
        this.elapsedTime = 0;
      }
      return;
    }

    if (this.state === CONFIG.STATES.PLAYING) {
      if (Input.wasPressed("KeyP")) {
        this.state = CONFIG.STATES.PAUSED;
        return;
      }
      this.elapsedTime += dt;
      return;
    }

    if (this.state === CONFIG.STATES.PAUSED) {
      if (Input.wasPressed("KeyP")) {
        this.state = CONFIG.STATES.PLAYING;
      }
      return;
    }

    if (this.state === CONFIG.STATES.WIN || this.state === CONFIG.STATES.LOSE) {
      if (Input.wasPressed("Enter")) {
        this.state = CONFIG.STATES.MENU;
      }
    }
  }

  render() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    if (this.state === CONFIG.STATES.MENU) {
      this.renderCenteredScreen(
        CONFIG.TITLE,
        "Press ENTER to Start",
        "Controls: P to Pause"
      );
      return;
    }

    if (this.state === CONFIG.STATES.PLAYING) {
      this.renderPlayingScreen();
      return;
    }

    if (this.state === CONFIG.STATES.PAUSED) {
      this.renderPlayingScreen();
      ctx.fillStyle = CONFIG.COLORS.OVERLAY;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
      this.renderCenteredScreen("PAUSED", "Press P to Resume");
      return;
    }

    if (this.state === CONFIG.STATES.WIN) {
      this.renderCenteredScreen("YOU WIN!", "Press ENTER for Menu");
      return;
    }

    if (this.state === CONFIG.STATES.LOSE) {
      this.renderCenteredScreen("GAME OVER", "Press ENTER for Menu");
    }
  }

  renderPlayingScreen() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.COLORS.TITLE;
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "PLAYING",
      CONFIG.CANVAS_WIDTH / 2,
      CONFIG.CANVAS_HEIGHT / 2 - 20
    );

    ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `Time: ${this.elapsedTime.toFixed(1)}s  |  Press P to Pause`,
      CONFIG.CANVAS_WIDTH / 2,
      CONFIG.CANVAS_HEIGHT / 2 + 24
    );
  }

  renderCenteredScreen(title, subtitle, hint = "") {
    const { ctx } = this;
    const centerX = CONFIG.CANVAS_WIDTH / 2;
    const centerY = CONFIG.CANVAS_HEIGHT / 2;

    ctx.fillStyle = CONFIG.COLORS.TITLE;
    ctx.font = "bold 56px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, centerX, centerY - 24);

    ctx.fillStyle = CONFIG.COLORS.ACCENT;
    ctx.font = "24px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, centerX, centerY + 36);

    if (hint) {
      ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
      ctx.font = "16px system-ui, -apple-system, sans-serif";
      ctx.fillText(hint, centerX, centerY + 76);
    }
  }
}
