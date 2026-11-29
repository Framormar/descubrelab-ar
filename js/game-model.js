// Arcade pacing only: these distances/times/scores have no physical meaning.
export const GAME_TOTAL = 10;
export const SPAWN_INTERVAL = 2.5;
export const APPROACH_TIME = 8;
export const SHOT_COOLDOWN = .32;

export class GameRound {
  constructor() { this.reset(); }
  reset() {
    this.elapsed = 0; this.spawned = 0; this.hits = 0; this.escaped = 0;
    this.shots = 0; this.directHits = 0; this.score = 0; this.streak = 0; this.paused = false;
    this.phase = 'playing'; this.lastShot = -Infinity;
    this.resolved = new Set();
  }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new Error('Tiempo no válido');
    if (!this.paused) this.elapsed += dt;
  }
  nextSpawn() {
    if (this.paused || this.phase !== 'playing' || this.spawned >= GAME_TOTAL || this.elapsed < this.spawned * SPAWN_INTERVAL) return null;
    return this.spawned++;
  }
  fire() {
    if (this.paused || this.phase !== 'playing' || this.elapsed - this.lastShot < SHOT_COOLDOWN) return false;
    this.lastShot = this.elapsed; this.shots++;
    return true;
  }
  resolve(id, hit, chained = false) {
    if (!Number.isInteger(id) || id < 0 || id >= this.spawned || this.resolved.has(id) || this.phase !== 'playing') return false;
    this.resolved.add(id);
    if (hit) { this.hits++; if (!chained) this.directHits++; this.streak++; this.score += chained ? 75 : 100; }
    else { this.escaped++; this.streak = 0; }
    if (this.resolved.size === GAME_TOTAL) this.phase = 'complete';
    return true;
  }
  get snapshot() {
    return { phase:this.phase, paused:this.paused, elapsed:this.elapsed, hits:this.hits,
      escaped:this.escaped, score:this.score, shots:this.shots, streak:this.streak,
      spawned:this.spawned, total:GAME_TOTAL,
      accuracy:this.shots ? Math.round(Math.min(1, this.directHits / this.shots) * 100) : 0 };
  }
}
