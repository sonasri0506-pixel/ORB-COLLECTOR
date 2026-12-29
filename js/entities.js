class PlayerShip {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.PLAYER.RADIUS;
    this.speed = CONFIG.PLAYER.SPEED;
    this.angle = -Math.PI / 2;
    this.invulnerableTimer = 0;
    this.trail = [];
  }

  reset(x, y, invulnerableDuration = 0) {
    this.x = x;
    this.y = y;
    this.angle = -Math.PI / 2;
    this.invulnerableTimer = invulnerableDuration;
    this.trail = [];
  }

  isInvulnerable() {
    return this.invulnerableTimer > 0;
  }

  update(dt, walls = []) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }

    let dx = 0;
    let dy = 0;

    if (Input.isDown("KeyA") || Input.isDown("ArrowLeft")) {
      dx -= 1;
    }
    if (Input.isDown("KeyD") || Input.isDown("ArrowRight")) {
      dx += 1;
    }
    if (Input.isDown("KeyW") || Input.isDown("ArrowUp")) {
      dy -= 1;
    }
    if (Input.isDown("KeyS") || Input.isDown("ArrowDown")) {
      dy += 1;
    }

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;

      this.x += dx * this.speed * dt;
      this.resolveWallsX(walls);

      this.y += dy * this.speed * dt;
      this.resolveWallsY(walls);

      this.angle = Math.atan2(dy, dx);
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > CONFIG.VISUALS.TRAIL_LENGTH) {
        this.trail.shift();
      }
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }

    this.x = Math.max(
      this.radius,
      Math.min(CONFIG.CANVAS_WIDTH - this.radius, this.x)
    );
    this.y = Math.max(
      this.radius,
      Math.min(CONFIG.CANVAS_HEIGHT - this.radius, this.y)
    );
  }

  resolveWallsX(walls) {
    for (const wall of walls) {
      if (!wall.intersectsCircle(this.x, this.y, this.radius)) {
        continue;
      }
      const closestY = Math.max(wall.y, Math.min(this.y, wall.y + wall.height));
      const dy = this.y - closestY;
      const maxDx = Math.sqrt(Math.max(0, this.radius * this.radius - dy * dy));
      const wallCenterX = wall.x + wall.width / 2;

      if (this.x < wallCenterX) {
        this.x = wall.x - maxDx;
      } else {
        this.x = wall.x + wall.width + maxDx;
      }
    }
  }

  resolveWallsY(walls) {
    for (const wall of walls) {
      if (!wall.intersectsCircle(this.x, this.y, this.radius)) {
        continue;
      }
      const closestX = Math.max(wall.x, Math.min(this.x, wall.x + wall.width));
      const dx = this.x - closestX;
      const maxDy = Math.sqrt(Math.max(0, this.radius * this.radius - dx * dx));
      const wallCenterY = wall.y + wall.height / 2;

      if (this.y < wallCenterY) {
        this.y = wall.y - maxDy;
      } else {
        this.y = wall.y + wall.height + maxDy;
      }
    }
  }

  render(ctx) {
    if (this.collected) {
      return;
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    ctx.beginPath();
    ctx.moveTo(this.radius, 0);
    ctx.lineTo(-this.radius * 0.8, -this.radius * 0.75);
    ctx.lineTo(-this.radius * 0.45, 0);
    ctx.lineTo(-this.radius * 0.8, this.radius * 0.75);
    ctx.closePath();

    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = CONFIG.COLORS.PLAYER_OUTLINE;
    ctx.stroke();

    ctx.restore();
  }
}

class Hazard {
  constructor(x, y, radius = CONFIG.HAZARD.RADIUS) {
    this.x = x;
    this.y = y;
    this.baseRadius = radius;
    this.radius = radius;
    this.pulseTimer = 0;
    this.cycleConfig = null;
    this.cycleTime = 0;
    this.showWarningRing = false;
  }

  configure(cycleConfig = null) {
    this.cycleConfig = cycleConfig;
    this.reset();
  }

  reset() {
    this.pulseTimer = 0;
    this.cycleTime = 0;
    this.showWarningRing = false;
    this.radius = this.cycleConfig ? this.cycleConfig.minRadius : this.baseRadius;
  }

  update(dt) {
    this.pulseTimer += dt * CONFIG.HAZARD.PULSE_SPEED;

    if (!this.cycleConfig) {
      this.radius = this.baseRadius;
      this.showWarningRing = false;
      return;
    }

    const { minRadius, maxRadius, cycleDuration, warningDuration } =
      this.cycleConfig;
    this.cycleTime = (this.cycleTime + dt) % cycleDuration;

    const halfCycle = cycleDuration / 2;
    const growStart = halfCycle - warningDuration;

    if (this.cycleTime < growStart) {
      this.radius = minRadius;
      this.showWarningRing = false;
    } else if (this.cycleTime < halfCycle) {
      this.radius = minRadius;
      this.showWarningRing = true;
    } else {
      const expandProgress = (this.cycleTime - halfCycle) / halfCycle;
      const wave = Math.sin(expandProgress * Math.PI);
      this.radius = minRadius + (maxRadius - minRadius) * wave;
      this.showWarningRing = false;
    }
  }

  collidesWith(entity) {
    const dx = entity.x - this.x;
    const dy = entity.y - this.y;
    const combinedRadius = this.radius + entity.radius;
    return dx * dx + dy * dy <= combinedRadius * combinedRadius;
  }

  render(ctx) {
    const pulseOffset = Math.sin(this.pulseTimer) * CONFIG.HAZARD.PULSE_AMPLITUDE;
    const visualRadius = this.radius + pulseOffset;

    ctx.save();
    if (this.showWarningRing && this.cycleConfig) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.cycleConfig.maxRadius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(this.x, this.y, visualRadius + 8, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.HAZARD_GLOW;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, visualRadius, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.HAZARD_CORE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffd6de";
    ctx.stroke();
    ctx.restore();
  }
}

class Orb {
  constructor(centerX, centerY, orbitRadius, angle, angularSpeed) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.orbitRadius = orbitRadius;
    this.angle = angle;
    this.angularSpeed = angularSpeed;
    this.radius = CONFIG.ORB.RADIUS;
    this.collected = false;
    this.x = centerX + Math.cos(angle) * orbitRadius;
    this.y = centerY + Math.sin(angle) * orbitRadius;
  }

  update(dt) {
    if (this.collected) {
      return;
    }
    this.angle += this.angularSpeed * dt;
    this.x = this.centerX + Math.cos(this.angle) * this.orbitRadius;
    this.y = this.centerY + Math.sin(this.angle) * this.orbitRadius;
  }

  collidesWith(entity) {
    if (this.collected) {
      return false;
    }
    const dx = entity.x - this.x;
    const dy = entity.y - this.y;
    const combinedRadius = this.radius + entity.radius;
    return dx * dx + dy * dy <= combinedRadius * combinedRadius;
  }

  renderOrbitRing(ctx) {
    if (this.collected) {
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, this.orbitRadius, 0, Math.PI * 2);
    ctx.strokeStyle = CONFIG.COLORS.ORBIT_RING;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  render(ctx) {
    if (this.collected) {
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.ORB_GLOW;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.ORB_CORE;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fff3cc";
    ctx.stroke();
    ctx.restore();
  }
}

class FloatingText {
  constructor(x, y, text) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.life = CONFIG.FLOATING_TEXT.DURATION;
    this.maxLife = CONFIG.FLOATING_TEXT.DURATION;
  }

  update(dt) {
    this.life -= dt;
    this.y -= CONFIG.FLOATING_TEXT.RISE_SPEED * dt;
  }

  isExpired() {
    return this.life <= 0;
  }

  render(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = CONFIG.COLORS.ORB_CORE;
    ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class Wall {
  constructor(x, y, width, height) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  intersectsCircle(cx, cy, radius) {
    const closestX = Math.max(this.x, Math.min(cx, this.x + this.width));
    const closestY = Math.max(this.y, Math.min(cy, this.y + this.height));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < radius * radius;
  }

  render(ctx) {
    if (this.trail.length > 1) {
      ctx.save();
      for (let i = 0; i < this.trail.length; i++) {
        const point = this.trail[i];
        const ratio = (i + 1) / this.trail.length;
        ctx.beginPath();
        ctx.arc(point.x, point.y, this.radius * 0.45 * ratio, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(92, 225, 230, ${ratio * 0.35})`;
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.isInvulnerable() && Math.floor(this.invulnerableTimer * 12) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.fillStyle = CONFIG.COLORS.WALL_FILL;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = CONFIG.COLORS.WALL_STROKE;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
    ctx.restore();
  }
}

class MovingBlocker extends Wall {
  constructor(x, y, width, height, vx, vy, minX, maxX, minY, maxY) {
    super(x, y, width, height);
    this.vx = vx;
    this.vy = vy;
    this.minX = minX;
    this.maxX = maxX;
    this.minY = minY;
    this.maxY = maxY;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < this.minX) {
      this.x = this.minX;
      this.vx = Math.abs(this.vx);
    } else if (this.x + this.width > this.maxX) {
      this.x = this.maxX - this.width;
      this.vx = -Math.abs(this.vx);
    }

    if (this.y < this.minY) {
      this.y = this.minY;
      this.vy = Math.abs(this.vy);
    } else if (this.y + this.height > this.maxY) {
      this.y = this.maxY - this.height;
      this.vy = -Math.abs(this.vy);
    }
  }

  renderPath(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(159, 179, 217, 0.3)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    if (this.vx !== 0) {
      const centerY = this.y + this.height / 2;
      ctx.moveTo(this.minX, centerY);
      ctx.lineTo(this.maxX, centerY);
    } else {
      const centerX = this.x + this.width / 2;
      ctx.moveTo(centerX, this.minY);
      ctx.lineTo(centerX, this.maxY);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

class Particle {
  constructor(x, y, vx, vy, life, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.color = color;
    this.radius = 2.5;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  isExpired() {
    return this.life <= 0;
  }

  render(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const Entities = {
  PlayerShip,
  Hazard,
  Orb,
  FloatingText,
  Wall,
  MovingBlocker,
  Particle
};
