import { PHYSICS_CONFIG, aabbOverlap, resolvePlatformCollisions } from './Physics.js';
import { TimeManager } from './TimeManager.js';

export class Engine {
  constructor({ input, audio, levelManager, onRender, onLevelComplete }) {
    this.input = input;
    this.audio = audio;
    this.levelManager = levelManager;
    this.onRender = onRender;
    this.onLevelComplete = onLevelComplete;

    this.timeManager = new TimeManager(600);
    this.fixedDt = 1 / 60;
    this.accumulator = 0;
    this.lastTime = 0;
    this.rafId = null;
    this.running = false;
    this.elapsedTime = 0;

    this.level = null;
    this.player = null;
    this.keys = [];
    this.hazards = [];
    this.switches = [];
    this.gates = [];
    this.compassRing = { active: false, x: 0, y: 0, radius: 110 };

    this.loadCurrentLevel();
  }

  loadCurrentLevel() {
    this.level = this.levelManager.getCurrentLevel();
    this.timeManager.reset(this.level.timeMode || 'normal');
    this.elapsedTime = 0;
    this.compassRing.active = false;

    this.player = {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      w: 24,
      h: 40,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      fellOut: false,
      dead: false,
    };

    this.keys = (this.level.keys || []).map((k) => ({ ...k, w: 20, h: 20, collected: false }));
    this.hazards = (this.level.hazards || []).map((h) => ({
      ...h,
      baseX: h.x,
      w: 22,
      h: 20,
      phase: 0,
    }));
    this.switches = (this.level.switches || []).map((s) => ({ ...s, w: 30, h: 10, active: false }));
    this.gates = (this.level.gates || []).map((g) => ({ ...g, open: false }));

    this.timeManager.recordSnapshot(this._createSnapshot());
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.accumulator += dt;
      while (this.accumulator >= this.fixedDt) {
        this._step(this.fixedDt);
        this.accumulator -= this.fixedDt;
      }

      if (this.onRender) {
        this.onRender(this.getRenderState());
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  _step(dt) {
    const triggers = this.input.consumeEdgeTriggers();

    if (triggers.resetPressed) {
      this.loadCurrentLevel();
      return;
    }

    if (triggers.compassPressed) {
      this.compassRing.active = !this.compassRing.active;
      this.compassRing.x = this.player.x + this.player.w / 2;
      this.compassRing.y = this.player.y + this.player.h / 2;
      this.audio.playCompass();
    }

    // Geri sarma (Rewind)
    if (this.input.state.rewind && this.timeManager.canPopSnapshot()) {
      if (!this.timeManager.isRewinding) {
        this.timeManager.isRewinding = true;
        this.timeManager.rewindCount += 1;
      }
      const prev = this.timeManager.popSnapshot();
      if (prev) {
        this._applySnapshot(prev);
        this.audio.playRewindScrub();
      }
      return;
    } else {
      this.timeManager.isRewinding = false;
    }

    if (this.player.dead) return;

    const scale = this.timeManager.computeTimeScale(
      this.player.x,
      PHYSICS_CONFIG.worldWidth,
      this.compassRing
    );
    const scaledDt = dt * scale;
    this.elapsedTime += scaledDt;

    // Oyuncu hareketi
    if (this.input.state.left) {
      this.player.vx = -PHYSICS_CONFIG.moveSpeed;
      this.player.facing = -1;
    } else if (this.input.state.right) {
      this.player.vx = PHYSICS_CONFIG.moveSpeed;
      this.player.facing = 1;
    } else {
      this.player.vx = 0;
    }

    if (this.player.onGround) {
      this.player.coyoteTimer = PHYSICS_CONFIG.coyoteTime;
    } else {
      this.player.coyoteTimer = Math.max(0, this.player.coyoteTimer - dt);
    }

    if (triggers.jumpPressed) {
      this.player.jumpBufferTimer = PHYSICS_CONFIG.jumpBufferTime;
    } else {
      this.player.jumpBufferTimer = Math.max(0, this.player.jumpBufferTimer - dt);
    }

    if (this.player.jumpBufferTimer > 0 && this.player.coyoteTimer > 0) {
      this.player.vy = PHYSICS_CONFIG.jumpVelocity;
      this.player.onGround = false;
      this.player.coyoteTimer = 0;
      this.player.jumpBufferTimer = 0;
      this.audio.playJump();
    }

    this.player.vy = Math.min(
      PHYSICS_CONFIG.maxFallSpeed,
      this.player.vy + PHYSICS_CONFIG.gravity * dt
    );
    this.player.dt = dt;
    this.player.fellOut = false;

    resolvePlatformCollisions(this.player, this.level.platforms, this.gates);

    if (this.player.fellOut) {
      this.player.dead = true;
      this.audio.playHurt();
    }

    // Tehlikeler (Mürekkep damlaları)
    for (const h of this.hazards) {
      h.phase += scaledDt * (h.speed || 1);
      h.x = h.baseX + Math.sin(h.phase) * (h.range || 0);
      if (aabbOverlap(this.player, h)) {
        this.player.dead = true;
        this.audio.playHurt();
      }
    }

    // Anahtar toplama
    for (const k of this.keys) {
      if (!k.collected && aabbOverlap(this.player, k)) {
        k.collected = true;
        this.audio.playKey();
      }
    }

    // Kapı kontrolü
    const allKeysCollected = this.keys.every((k) => k.collected);
    const doorBox = { x: this.level.door.x, y: this.level.door.y, w: 36, h: 60 };
    if (allKeysCollected && aabbOverlap(this.player, doorBox)) {
      this.audio.playWin();
      if (this.onLevelComplete) {
        this.onLevelComplete({
          levelId: this.level.id,
          rewinds: this.timeManager.rewindCount,
          elapsedTime: this.elapsedTime,
        });
      }
      if (this.levelManager.nextLevel()) {
        this.loadCurrentLevel();
      } else {
        this.stop();
      }
      return;
    }

    this.timeManager.recordSnapshot(this._createSnapshot());
  }

  _createSnapshot() {
    return {
      player: {
        x: this.player.x,
        y: this.player.y,
        vx: this.player.vx,
        vy: this.player.vy,
        facing: this.player.facing,
        onGround: this.player.onGround,
        dead: this.player.dead,
      },
      keys: this.keys.map((k) => ({ id: k.id, collected: k.collected, immune: k.immune })),
      hazards: this.hazards.map((h) => ({ x: h.x, phase: h.phase })),
      elapsedTime: this.elapsedTime,
    };
  }

  _applySnapshot(snap) {
    Object.assign(this.player, snap.player);
    this.elapsedTime = snap.elapsedTime;
    snap.keys.forEach((sk) => {
      const target = this.keys.find((k) => k.id === sk.id);
      if (target && !target.immune) {
        target.collected = sk.collected;
      }
    });
    snap.hazards.forEach((sh, i) => {
      if (this.hazards[i]) {
        this.hazards[i].x = sh.x;
        this.hazards[i].phase = sh.phase;
      }
    });
  }

  getRenderState() {
    return {
      level: this.level,
      player: this.player,
      keys: this.keys,
      hazards: this.hazards,
      gates: this.gates,
      compassRing: this.compassRing,
      isRewinding: this.timeManager.isRewinding,
      rewindCount: this.timeManager.rewindCount,
      elapsedTime: this.elapsedTime,
    };
  }
}