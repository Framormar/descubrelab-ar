// A bounded teaching sequence. These times and positions are editorial choices,
// not nuclear parameters, probabilities, or a physical reaction model.
export const POSITIONS = [[0, .9, 1.25], [-1.35, .9, -.45], [1.35, .9, -.45],
  [-2.25, .9, -2.1], [-.75, .9, -2.1], [.75, .9, -2.1], [2.25, .9, -2.1]];
export const IMPACTS = [1.25, 3.7, 3.7, 6.15, 6.15, 6.15, 6.15];
export const PARENTS = [-1, 0, 0, 1, 1, 2, 2];
export const TOTALS = { single: 1, chain: 7 };

export class Sequence {
  constructor(mode = 'single') { this.reset(mode); }
  reset(mode = this.mode) {
    if (!(mode in TOTALS)) throw new Error('Modo desconocido');
    this.mode = mode;
    this.elapsed = 0;
    this.paused = false;
    this.phase = 'ready';
    return this.snapshot;
  }
  launch() {
    if (this.phase !== 'ready') return false;
    this.phase = 'running';
    return true;
  }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new Error('Tiempo no válido');
    if (this.phase === 'running' && !this.paused) {
      this.elapsed = Math.min(this.duration, this.elapsed + dt);
      if (this.elapsed >= this.duration) this.phase = 'complete';
    }
    return this.snapshot;
  }
  get duration() { return this.mode === 'chain' ? 8.8 : 4.2; }
  get snapshot() {
    const count = IMPACTS.slice(0, TOTALS[this.mode]).filter(t => t <= this.elapsed).length;
    return {
      mode: this.mode, phase: this.phase, paused: this.paused, elapsed: this.elapsed,
      count, total: TOTALS[this.mode], progress: this.elapsed / this.duration,
      stage: this.phase === 'ready' ? 'ready' : this.phase === 'complete' ? 'complete'
        : count === 0 ? 'incoming' : this.mode === 'chain' && count < 7 ? 'chain' : 'split'
    };
  }
}
