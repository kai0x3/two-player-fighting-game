// Ember Clash — synthesized sound effects. One job: every sound the game
// makes, built from oscillators and filtered noise, so the game ships no
// audio files and makes no network request.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone({ freq = 440, to = null, type = 'square', dur = 0.08, vol = 0.12, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.08, vol = 0.15, freq = 1200, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  swing() { this.noise({ dur: 0.07, vol: 0.1, freq: 2400 }); }
  lightHit() { this.tone({ freq: 220, to: 90, type: 'square', dur: 0.09, vol: 0.16 }); this.noise({ dur: 0.06, vol: 0.14, freq: 900 }); }
  heavyHit() { this.tone({ freq: 140, to: 50, type: 'sawtooth', dur: 0.16, vol: 0.2 }); this.noise({ dur: 0.12, vol: 0.18, freq: 500 }); }
  block() { this.tone({ freq: 880, to: 660, type: 'triangle', dur: 0.07, vol: 0.12 }); }
  dash() { this.noise({ dur: 0.1, vol: 0.08, freq: 1800 }); }
  jump() { this.tone({ freq: 300, to: 520, type: 'sine', dur: 0.1, vol: 0.08 }); }
  special() { this.tone({ freq: 520, to: 1400, type: 'sawtooth', dur: 0.22, vol: 0.12 }); this.noise({ dur: 0.2, vol: 0.1, freq: 3000 }); }
  ko() { this.tone({ freq: 90, to: 32, type: 'sawtooth', dur: 0.6, vol: 0.24 }); this.noise({ dur: 0.4, vol: 0.2, freq: 300 }); }
  roundStart() { this.tone({ freq: 660, type: 'sine', dur: 0.12, vol: 0.14 }); this.tone({ freq: 990, type: 'sine', dur: 0.18, vol: 0.14, delay: 0.12 }); }
  roundWin() { [523, 659, 784, 1047].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.13, delay: i * 0.11 })); }
  select() { this.tone({ freq: 740, type: 'sine', dur: 0.06, vol: 0.1 }); }
}
