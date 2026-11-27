// Retro comic sound synthesizer using Web Audio API (zero external files)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _tone(type, startFreq, endFreq, duration, volume = 0.14, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this._tone('triangle', 520, 740, 0.07, 0.12);
  }

  slash() {
    this._tone('sawtooth', 420, 140, 0.11, 0.13);
  }

  shoot() {
    this._tone('square', 680, 260, 0.09, 0.09);
  }

  block() {
    this._tone('triangle', 320, 880, 0.11, 0.14);
  }

  hit() {
    this._tone('sawtooth', 220, 90, 0.12, 0.15);
  }

  crateBreak() {
    this._tone('square', 300, 120, 0.1, 0.14);
    this._tone('triangle', 520, 980, 0.16, 0.14, 0.06);
  }

  hurt() {
    this._tone('sawtooth', 190, 75, 0.18, 0.16);
  }

  heal() {
    this._tone('sine', 520, 780, 0.1, 0.12);
    this._tone('sine', 780, 1040, 0.14, 0.12, 0.08);
  }

  bossGate() {
    this._tone('triangle', 220, 330, 0.14, 0.15);
    this._tone('triangle', 330, 440, 0.14, 0.15, 0.12);
    this._tone('triangle', 440, 660, 0.24, 0.16, 0.24);
  }

  alarm() {
    this._tone('sawtooth', 620, 420, 0.14, 0.14);
    this._tone('sawtooth', 620, 420, 0.14, 0.14, 0.18);
  }

  rage() {
    this._tone('sawtooth', 160, 520, 0.28, 0.16);
    this._tone('square', 240, 720, 0.22, 0.12, 0.14);
  }

  powerup() {
    this._tone('triangle', 480, 720, 0.1, 0.13);
    this._tone('triangle', 720, 1080, 0.15, 0.14, 0.08);
  }

  revive() {
    this._tone('sine', 440, 660, 0.12, 0.13);
    this._tone('sine', 660, 880, 0.16, 0.14, 0.1);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this._tone('triangle', n, n, 0.18, 0.15, i * 0.11));
  }

  defeat() {
    const notes = [360, 300, 240, 170];
    notes.forEach((n, i) => this._tone('sawtooth', n, n * 0.92, 0.18, 0.12, i * 0.13));
  }
}

export const sfx = new SoundFX();
