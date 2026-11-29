export class LabAudio {
  constructor() { this.enabled = false; }
  async toggle() {
    this.unavailable = false;
    this.enabled = !this.enabled;
    let timer;
    if (this.enabled) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('Audio no disponible');
        this.context ??= new AudioContext();
        await Promise.race([
          this.context.resume(),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Audio no disponible')), 2000); })
        ]);
        if (this.context.state !== 'running') throw new Error('Audio suspendido');
        this.play();
      } catch {
        this.enabled = false; this.unavailable = true;
        this.context?.close().catch(() => {});
        this.context = undefined;
      } finally { clearTimeout(timer); }
    }
    return this.enabled;
  }
  play() {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    const oscillator = this.context.createOscillator(), gain = this.context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(480, this.context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(180, this.context.currentTime + .25);
    gain.gain.setValueAtTime(.045, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, this.context.currentTime + .3);
    oscillator.connect(gain); gain.connect(this.context.destination);
    oscillator.start(); oscillator.stop(this.context.currentTime + .31);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}
