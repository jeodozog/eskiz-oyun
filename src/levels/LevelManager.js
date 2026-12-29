import world1Levels from './world1_eraser.json';

export class LevelManager {
  constructor() {
    this.levels = [...world1Levels];
    this.currentIndex = 0;
  }

  getCurrentLevel() {
    return structuredClone(this.levels[this.currentIndex]);
  }

  getLevelCount() {
    return this.levels.length;
  }

  getCurrentIndex() {
    return this.currentIndex;
  }

  goToIndex(index) {
    if (index < 0 || index >= this.levels.length) return false;
    this.currentIndex = index;
    return true;
  }

  nextLevel() {
    if (this.currentIndex + 1 < this.levels.length) {
      this.currentIndex += 1;
      return true;
    }
    return false;
  }

  hasNextLevel() {
    return this.currentIndex + 1 < this.levels.length;
  }
}