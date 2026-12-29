class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.running = false;
    this.state = CONFIG.STATES.MENU;
    this.lastTime = 0;
    this.timeLeft = CONFIG.LEVEL_TIME_LIMIT;
    this.level = 1;
    this.score = 0;
    this.levelStartScore = 0;
    this.lives = CONFIG.PLAYER.LIVES;
    this.currentStepIndex = 0;
    this.levelConfig = Levels[0];
    this.pairTimer = null;
    this.player = new PlayerShip(
      CONFIG.PLAYER.START_X,
      CONFIG.PLAYER.START_Y
    );
    this.hazard = new Hazard(
      CONFIG.CANVAS_WIDTH / 2,
      CONFIG.CANVAS_HEIGHT / 2,
      CONFIG.HAZARD.RADIUS
    );
    this.orbs = [];
    this.walls = [];
    this.floatingTexts = [];
    this.unlockedLevel = 1;
    this.bestScores = {};
    this.loadProgress();
    this.loop = this.loop.bind(this);
  }

  loadProgress() {
    try {
      const raw = window.localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) {
        return;
      }
      const data = JSON.parse(raw);
      if (
        typeof data.unlockedLevel === "number" &&
        data.unlockedLevel >= 1 &&
        data.unlockedLevel <= CONFIG.TOTAL_LEVELS
      ) {
        this.unlockedLevel = data.unlockedLevel;
      }
      if (data.bestScores && typeof data.bestScores === "object") {
        this.bestScores = data.bestScores;
      }
    } catch (error) {
      this.unlockedLevel = 1;
      this.bestScores = {};
    }
  }

  saveProgress() {
    try {
      const payload = JSON.stringify({
        unlockedLevel: this.unlockedLevel,
        bestScores: this.bestScores
      });
      window.localStorage.setItem(CONFIG.STORAGE_KEY, payload);
    } catch (error) {
      // Ignore storage errors when localStorage is unavailable.
    }
  }

  recordLevelWin() {
    const prevBest = this.bestScores[this.level] || 0;
    if (this.score > prevBest) {
      this.bestScores[this.level] = this.score;
    }
    if (this.level >= this.unlockedLevel && this.level < CONFIG.TOTAL_LEVELS) {
      this.unlockedLevel = this.level + 1;
    }
    this.saveProgress();
  }

  getLevelConfig(levelNumber) {
    return Levels[levelNumber - 1] || Levels[0];
  }

  createOrbsFromStep(stepOrbs) {
    const centerX = CONFIG.CANVAS_WIDTH / 2;
    const centerY = CONFIG.CANVAS_HEIGHT / 2;
    return stepOrbs.map(
      (orbData) =>
        new Orb(
          centerX,
          centerY,
          orbData.orbitRadius,
          orbData.angle,
          orbData.angularSpeed
        )
    );
  }

  createWallsFromLevel(levelConfig) {
    const staticWalls = (levelConfig.walls || []).map(
      (w) => new Wall(w.x, w.y, w.width, w.height)
    );
    const movingBlockers = (levelConfig.movingBlockers || []).map(
      (b) =>
        new MovingBlocker(
          b.x,
          b.y,
          b.width,
          b.height,
          b.vx,
          b.vy,
          b.minX,
          b.maxX,
          b.minY,
          b.maxY
        )
    );
    return staticWalls.concat(movingBlockers);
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

  startLevel(levelNumber, resetScore = false) {
    this.level = levelNumber;
    this.levelConfig = this.getLevelConfig(levelNumber);
    this.currentStepIndex = 0;
    this.pairTimer = null;

    if (resetScore) {
      this.score = 0;
      this.levelStartScore = 0;
    } else {
      this.score = this.levelStartScore;
    }
    this.timeLeft = this.levelConfig.timeLimit || CONFIG.LEVEL_TIME_LIMIT;
    this.lives = CONFIG.PLAYER.LIVES;
    this.player.reset(CONFIG.PLAYER.START_X, CONFIG.PLAYER.START_Y, 0);
    this.hazard.configure(this.levelConfig.hazard || null);
    this.orbs = this.createOrbsFromStep(this.levelConfig.steps[0]);
    this.walls = this.createWallsFromLevel(this.levelConfig);
    this.floatingTexts = [];
    this.state = CONFIG.STATES.PLAYING;
  }

  update(dt) {
    if (this.state === CONFIG.STATES.MENU) {
      if (Input.wasPressed("Enter")) {
        this.startLevel(1, true);
        return;
      }
      for (let i = 1; i <= CONFIG.TOTAL_LEVELS; i++) {
        if (Input.wasPressed(`Digit${i}`) && i <= this.unlockedLevel) {
          this.startLevel(i, true);
          return;
        }
      }
      return;
    }

    if (this.state === CONFIG.STATES.PLAYING) {
      if (Input.wasPressed("KeyP")) {
        this.state = CONFIG.STATES.PAUSED;
        return;
      }
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.state = CONFIG.STATES.LOSE;
        return;
      }
      for (const wall of this.walls) {
        if (typeof wall.update === "function") {
          wall.update(dt);
        }
      }
      this.player.update(dt, this.walls);
      this.hazard.update(dt);
      for (const orb of this.orbs) {
        orb.update(dt);
        if (orb.collidesWith(this.player)) {
          orb.collected = true;
          this.score += CONFIG.ORB.POINTS;
          this.floatingTexts.push(
            new FloatingText(orb.x, orb.y, `+${CONFIG.ORB.POINTS}`)
          );
          if (this.levelConfig.dualTargetWindow && this.pairTimer === null) {
            this.pairTimer = this.levelConfig.dualTargetWindow;
          }
        }
      }

      if (this.levelConfig.dualTargetWindow && this.pairTimer !== null) {
        const anyCollected = this.orbs.some((orb) => orb.collected);
        const allCollected = this.orbs.every((orb) => orb.collected);
        if (anyCollected && !allCollected) {
          this.pairTimer -= dt;
          if (this.pairTimer <= 0) {
            this.pairTimer = null;
            for (const orb of this.orbs) {
              orb.collected = false;
            }
            this.floatingTexts.push(
              new FloatingText(
                CONFIG.CANVAS_WIDTH / 2,
                CONFIG.CANVAS_HEIGHT / 2 - 65,
                "PAIR RESPAWNED!"
              )
            );
          }
        } else {
          this.pairTimer = null;
        }
      }

      for (const text of this.floatingTexts) {
        text.update(dt);
      }
      this.floatingTexts = this.floatingTexts.filter((text) => !text.isExpired());

      if (!this.player.isInvulnerable() && this.hazard.collidesWith(this.player)) {
        this.lives -= 1;
        if (this.lives <= 0) {
          this.lives = 0;
          this.state = CONFIG.STATES.LOSE;
          return;
        }
        this.player.reset(
          CONFIG.PLAYER.START_X,
          CONFIG.PLAYER.START_Y,
          CONFIG.PLAYER.INVULNERABILITY_DURATION
        );
      }

      if (this.orbs.every((orb) => orb.collected)) {
        this.pairTimer = null;
        if (this.currentStepIndex + 1 < this.levelConfig.steps.length) {
          this.currentStepIndex += 1;
          this.orbs = this.createOrbsFromStep(
            this.levelConfig.steps[this.currentStepIndex]
          );
        } else {
          this.recordLevelWin();
          this.state = CONFIG.STATES.WIN;
        }
      }
      return;
    }

    if (this.state === CONFIG.STATES.PAUSED) {
      if (Input.wasPressed("KeyP")) {
        this.state = CONFIG.STATES.PLAYING;
      }
      return;
    }

    if (this.state === CONFIG.STATES.WIN) {
      if (Input.wasPressed("KeyR")) {
        this.startLevel(this.level, false);
        return;
      }
      if (Input.wasPressed("Enter")) {
        if (this.level < CONFIG.TOTAL_LEVELS) {
          this.levelStartScore = this.score;
          this.startLevel(this.level + 1, false);
        } else {
          this.state = CONFIG.STATES.MENU;
        }
      }
      return;
    }

    if (this.state === CONFIG.STATES.LOSE) {
      if (Input.wasPressed("KeyR")) {
        this.startLevel(this.level, false);
        return;
      }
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
      this.renderMenuScreen();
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
      this.renderPlayingScreen();
      ctx.fillStyle = CONFIG.COLORS.OVERLAY;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
      const nextAction =
        this.level < CONFIG.TOTAL_LEVELS
          ? "Press ENTER for Next Level"
          : "All Levels Complete! Press ENTER for Menu";
      this.renderCenteredScreen(
        `LEVEL ${this.level} CLEAR!`,
        nextAction,
        `Score: ${this.score}  |  Press R to Restart Level`
      );
      return;
    }

    if (this.state === CONFIG.STATES.LOSE) {
      this.renderPlayingScreen();
      ctx.fillStyle = CONFIG.COLORS.OVERLAY;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
      this.renderCenteredScreen(
        "GAME OVER",
        "Press R to Restart Level",
        `Score: ${this.score}  |  Press ENTER for Menu`
      );
    }
  }

  renderMenuScreen() {
    const { ctx } = this;
    const centerX = CONFIG.CANVAS_WIDTH / 2;

    ctx.fillStyle = CONFIG.COLORS.TITLE;
    ctx.font = "bold 52px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CONFIG.TITLE, centerX, 130);

    ctx.fillStyle = CONFIG.COLORS.ACCENT;
    ctx.font = "22px system-ui, -apple-system, sans-serif";
    ctx.fillText("Press ENTER for Level 1  |  Keys 1-5 to Select Level", centerX, 190);

    ctx.font = "18px system-ui, -apple-system, sans-serif";
    for (let i = 1; i <= CONFIG.TOTAL_LEVELS; i++) {
      const unlocked = i <= this.unlockedLevel;
      const best = this.bestScores[i] || 0;
      const label = unlocked
        ? `[${i}] Level ${i}  —  Best: ${best}`
        : `[${i}] Level ${i}  —  LOCKED`;
      ctx.fillStyle = unlocked ? CONFIG.COLORS.TITLE : CONFIG.COLORS.SUBTEXT;
      ctx.fillText(label, centerX, 260 + (i - 1) * 38);
    }

    ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
    ctx.font = "15px system-ui, -apple-system, sans-serif";
    ctx.fillText("Move: WASD / Arrows  |  Pause: P", centerX, 510);
  }

  renderPlayingScreen() {
    const { ctx } = this;
    for (const orb of this.orbs) {
      orb.renderOrbitRing(ctx);
    }
    for (const wall of this.walls) {
      if (typeof wall.renderPath === "function") {
        wall.renderPath(ctx);
      }
    }
    for (const wall of this.walls) {
      wall.render(ctx);
    }
    this.hazard.render(ctx);
    for (const orb of this.orbs) {
      orb.render(ctx);
    }
    this.player.render(ctx);
    for (const text of this.floatingTexts) {
      text.render(ctx);
    }

    let orbsLeft = this.orbs.filter((orb) => !orb.collected).length;
    for (let s = this.currentStepIndex + 1; s < this.levelConfig.steps.length; s++) {
      orbsLeft += this.levelConfig.steps[s].length;
    }

    const pairStatus =
      this.pairTimer !== null ? `  |  Pair: ${this.pairTimer.toFixed(1)}s` : "";

    ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
    ctx.font = "16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(
      `Level: ${this.level}/${CONFIG.TOTAL_LEVELS}  |  Score: ${this.score}  |  Orbs Left: ${orbsLeft}  |  Lives: ${this.lives}  |  Time: ${Math.ceil(this.timeLeft)}s${pairStatus}`,
      16,
      16
    );

    const hintText =
      this.currentStepIndex > 0 && this.levelConfig.step2Hint
        ? this.levelConfig.step2Hint
        : this.levelConfig.hint;
    if (hintText) {
      ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
      ctx.font = "14px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(hintText, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT - 14);
    }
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
