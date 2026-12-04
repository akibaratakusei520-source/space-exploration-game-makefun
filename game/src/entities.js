// Starlight Cartographer — the survey ship and its fuel economy.
// One clear job: ship physics (thrust, drift, autopilot), fuel, and scanning.

import { FUEL, HOME, SCAN, SHIP } from './config.js';

/** A single thrust-exhaust particle, spawned while the engine burns. */
export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 1 - 1.6 * dt;
    this.vy *= 1 - 1.6 * dt;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }
}

/** The player's survey ship. Position and velocity live in world space. */
export class Ship {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = HOME.x;
    this.y = HOME.y + 90;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.fuel = FUEL.start;
    this.credits = 40;
    this.thrusting = false;
    this.boostTimer = 0;
    this.target = null; // autopilot destination {x, y, label} or null
    this.scan = null; // active scan {body, progress} or null
    this.strandedTimer = 0;
    this.particles = [];
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get canThrust() {
    return this.fuel > 0;
  }

  /** Steer the nose toward a heading, limited by the turn rate. */
  steerToward(heading, dt) {
    let diff = heading - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const step = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
    this.angle += step;
  }

  applyThrust(dirX, dirY, dt) {
    if (!this.canThrust) return;
    const boost = this.boostTimer > 0 ? 1.5 : 1;
    const accel = SHIP.thrust * boost;
    this.vx += dirX * accel * dt;
    this.vy += dirY * accel * dt;
    const speed = this.speed;
    if (speed > SHIP.maxSpeed * boost) {
      this.vx = (this.vx / speed) * SHIP.maxSpeed * boost;
      this.vy = (this.vy / speed) * SHIP.maxSpeed * boost;
    }
    this.fuel = Math.max(0, this.fuel - FUEL.burnPerSecond * dt);
    this.thrusting = true;
    this.steerToward(Math.atan2(dirY, dirX), dt);
    this.spawnExhaust(dirX, dirY);
  }

  spawnExhaust(dirX, dirY) {
    const backX = this.x - Math.cos(this.angle) * SHIP.radius;
    const backY = this.y - Math.sin(this.angle) * SHIP.radius;
    const spread = 0.5;
    for (let i = 0; i < 2; i++) {
      const a = this.angle + Math.PI + (Math.random() - 0.5) * spread;
      const sp = 90 + Math.random() * 90;
      this.particles.push(
        new Particle(
          backX + (Math.random() - 0.5) * 6,
          backY + (Math.random() - 0.5) * 6,
          Math.cos(a) * sp - dirX * 40,
          Math.sin(a) * sp - dirY * 40,
          0.35 + Math.random() * 0.25,
          2 + Math.random() * 2.5,
          Math.random() < 0.5 ? '#ffb347' : '#5df2ff',
        ),
      );
    }
  }

  /** Autopilot: burn toward the clicked destination, coast in close. */
  runAutopilot(dt) {
    if (!this.target) return;
    if (!this.canThrust) {
      this.target = null; // no fuel, no course: drift and wait for rescue
      return;
    }
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 46) {
      this.target = null;
      return;
    }
    if (this.speed < 150 || dist > 320) {
      this.applyThrust(dx / dist, dy / dist, dt);
    } else {
      this.steerToward(Math.atan2(dy, dx), dt);
    }
  }

  /** Begin a scan of a body in range. Returns false when nothing is in range. */
  startScan(body) {
    if (this.scan) return false;
    if (this.fuel < FUEL.scanCost) return false;
    this.fuel -= FUEL.scanCost;
    this.scan = { body, progress: 0 };
    return true;
  }

  /** Advance an active scan; returns the finished body once, else null. */
  updateScan(dt) {
    if (!this.scan) return null;
    const body = this.scan.body;
    const dist = Math.hypot(body.x - this.x, body.y - this.y);
    if (dist > SCAN.range + body.radius + 40) {
      this.scan = null; // drifted out of range: scan aborts
      return null;
    }
    this.scan.progress += dt / SCAN.duration;
    if (this.scan.progress >= 1) {
      this.scan = null;
      return body;
    }
    return null;
  }

  update(dt, thrust) {
    this.thrusting = false;
    if (this.boostTimer > 0) this.boostTimer -= dt;
    if (thrust.x !== 0 || thrust.y !== 0) {
      this.target = null; // manual thrust cancels the autopilot
      this.applyThrust(thrust.x, thrust.y, dt);
    } else {
      this.runAutopilot(dt);
    }
    // Drift: velocity decays slowly, so coasting is free but sluggish.
    const damp = Math.exp(-SHIP.drag * dt);
    this.vx *= damp;
    this.vy *= damp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(40, Math.min(3560, this.x));
    this.y = Math.max(40, Math.min(2560, this.y));
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);

    // Stranded: no fuel and barely moving means the mission is over.
    if (this.fuel <= 0 && this.speed < 6) {
      this.strandedTimer += dt;
    } else {
      this.strandedTimer = 0;
    }
  }

  get stranded() {
    return this.strandedTimer > 3;
  }
}
