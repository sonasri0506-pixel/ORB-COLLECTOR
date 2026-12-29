const Sound = {
  ctx: null,

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  playTone(freq, duration, type = "sine", volume = 0.12) {
    try {
      const ctx = this.ensureContext();
      if (!ctx) {
        return;
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (error) {
      // Ignore audio errors if blocked by browser autoplay policy.
    }
  },

  action() {
    this.playTone(440, 0.08, "triangle", 0.1);
  },

  success() {
    this.playTone(660, 0.1, "sine", 0.12);
  },

  damage() {
    this.playTone(160, 0.2, "sawtooth", 0.14);
  },

  win() {
    this.playTone(523.25, 0.12, "triangle", 0.12);
    setTimeout(() => this.playTone(659.25, 0.14, "triangle", 0.12), 90);
    setTimeout(() => this.playTone(783.99, 0.2, "triangle", 0.12), 180);
  }
};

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
    this.particles = [];
    this.stars = this.createStars();
    this.unlockedLevel = 1;
    this.bestScores = {};
    this.loadProgress();
    this.loop = this.loop.bind(this);
  }

  createStars() {
    const stars = [];
    for (let i = 0; i < CONFIG.VISUALS.STAR_COUNT; i++) {
      stars.push({
        x: Math.random() * CONFIG.CANVAS_WIDTH,
        y: Math.random() * CONFIG.CANVAS_HEIGHT,
        radius: 0.8 + Math.random() * 1.4,
        alpha: 0.25 + Math.random() * 0.55
      });
    }
    return stars;
  }

  spawnCollectionParticles(x, y) {
    const count = CONFIG.VISUALS.PARTICLES_PER_ORB;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= CONFIG.VISUALS.MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 55 + Math.random() * 95;
      this.particles.push(
        new Particle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          0.45 + Math.random() * 0.25,
          CONFIG.COLORS.ORB_CORE
        )
      );
    }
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
    this.particles = [];
    this.state = CONFIG.STATES.PLAYING;
  }

  update(dt) {
    if (this.state === CONFIG.STATES.MENU) {
      if (Input.wasPressed("KeyH")) {
        Sound.action();
        this.state = CONFIG.STATES.HELP;
        return;
      }
      if (Input.wasPressed("Enter")) {
        Sound.action();
        this.startLevel(1, true);
        return;
      }
      for (let i = 1; i <= CONFIG.TOTAL_LEVELS; i++) {
        if (Input.wasPressed(`Digit${i}`) && i <= this.unlockedLevel) {
          Sound.action();
          this.startLevel(i, true);
          return;
        }
      }
      return;
    }

    if (this.state === CONFIG.STATES.HELP) {
      if (Input.wasPressed("KeyH") || Input.wasPressed("Escape") || Input.wasPressed("Enter")) {
        Sound.action();
        this.state = CONFIG.STATES.MENU;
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
          Sound.success();
          this.floatingTexts.push(
            new FloatingText(orb.x, orb.y, `+${CONFIG.ORB.POINTS}`)
          );
          this.spawnCollectionParticles(orb.x, orb.y);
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

      for (const particle of this.particles) {
        particle.update(dt);
      }
      this.particles = this.particles.filter((particle) => !particle.isExpired());

      if (!this.player.isInvulnerable() && this.hazard.collidesWith(this.player)) {
        Sound.damage();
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
          Sound.win();
          this.recordLevelWin();
          this.state = CONFIG.STATES.WIN;
        }
      }
      return;
    }

    if (this.state === CONFIG.STATES.PAUSED) {
      if (Input.wasPressed("KeyP")) {
        this.state = CONFIG.STATES.PLAYING;
        return;
      }
      if (Input.wasPressed("Escape")) {
        Sound.action();
        this.state = CONFIG.STATES.MENU;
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
      if (Input.wasPressed("Enter") || Input.wasPressed("Escape")) {
        Sound.action();
        this.state = CONFIG.STATES.MENU;
      }
    }
  }

  render() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    this.renderStars(ctx);

    if (this.state === CONFIG.STATES.MENU) {
      this.renderMenuScreen();
      return;
    }

    if (this.state === CONFIG.STATES.HELP) {
      this.renderHelpScreen();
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

  renderStars(ctx) {
    ctx.save();
    for (const star of this.stars) {
      ctx.fillStyle = `rgba(232, 238, 252, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
    ctx.fillText("Move: WASD / Arrows  |  Pause: P  |  Help: H", centerX, 510);
  }

  renderHelpScreen() {
    const { ctx } = this;
    const centerX = CONFIG.CANVAS_WIDTH / 2;

    ctx.fillStyle = CONFIG.COLORS.TITLE;
    ctx.font = "bold 44px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOW TO PLAY", centerX, 110);

    const lines = [
      "Move: WASD or Arrow Keys",
      "Pause / Resume: P   |   Restart Level: R",
      "Collect all orbiting orbs before the timer runs out.",
      "Avoid the central hazard — you have 3 lives per level.",
      "Linked pairs (Levels 2 & 5) must be collected within 4s.",
      "Complete a level to unlock the next one (Keys 1-5)."
    ];

    ctx.fillStyle = CONFIG.COLORS.SUBTEXT;
    ctx.font = "20px system-ui, -apple-system, sans-serif";
    lines.forEach((line, index) => {
      ctx.fillText(line, centerX, 200 + index * 42);
    });

    ctx.fillStyle = CONFIG.COLORS.ACCENT;
    ctx.font = "20px system-ui, -apple-system, sans-serif";
    ctx.fillText("Press H, ENTER, or ESC to Return", centerX, 500);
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
    for (const particle of this.particles) {
      particle.render(ctx);
    }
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
