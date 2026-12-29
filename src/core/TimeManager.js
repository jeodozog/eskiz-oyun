export class TimeManager {
  constructor(maxFrames = 600) {
    this.maxFrames = maxFrames;
    this.history = [];
    this.cloneRecording = [];
    this.clonePlayback = null;
    this.isRewinding = false;
    this.rewindCount = 0;
    this.mode = 'normal'; // 'normal' | 'position' | 'reverse'
    this.timeScale = 1;
  }

  reset(mode = 'normal') {
    this.history = [];
    this.cloneRecording = [];
    this.clonePlayback = null;
    this.isRewinding = false;
    this.mode = mode;
    this.timeScale = 1;
  }

  recordSnapshot(snapshot) {
    this.history.push(structuredClone(snapshot));
    if (this.history.length > this.maxFrames) {
      this.history.shift();
    }
  }

  canPopSnapshot() {
    return this.history.length > 1;
  }

  popSnapshot() {
    if (this.history.length <= 1) return null;
    return this.history.pop();
  }

  recordCloneFrame(frame) {
    this.cloneRecording.push({
      x: frame.x,
      y: frame.y,
      facing: frame.facing,
      onGround: frame.onGround,
    });
  }

  promoteRecordingToClone() {
    if (this.cloneRecording.length === 0) return;
    this.clonePlayback = {
      frames: [...this.cloneRecording],
      index: 0,
      done: false,
    };
    this.cloneRecording = [];
  }

  computeTimeScale(playerX, worldWidth, compassRing) {
    if (this.mode === 'position') {
      const ratio = Math.max(0.15, Math.min(1.6, playerX / worldWidth));
      this.timeScale = ratio;
      return this.timeScale;
    }

    if (compassRing && compassRing.active) {
      const dx = (playerX - compassRing.x) / compassRing.radius;
      const dy = (compassRing.y - compassRing.y) / compassRing.radius;
      const dist = Math.hypot(dx, dy);
      this.timeScale = dist <= 1 ? 0.25 : 1;
      return this.timeScale;
    }

    this.timeScale = 1;
    return this.timeScale;
  }
}