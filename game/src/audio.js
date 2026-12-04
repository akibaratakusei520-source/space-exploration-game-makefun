// Starlight Cartographer — synthesized sound effects.
// One clear job: all audio is WebAudio oscillators, no audio files, no network.

/** Lazy WebAudio synth: created on the first user gesture, silent otherwise. */
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.thrustOsc = null;
    this.thrustGain = null;
    this.muted = false;
  }

  /** Start the audio context. Safe to call repeatedly; does nothing twice. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  /** Mute or unmute every sound. Callers keep the game audible by default. */
  setMuted(muted) {
    this.muted = muted;
    if (muted) this.setThrust(false);
  }

  /** A short tone with an exponential decay. */
  tone(freq, duration, type, volume, when = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  /** Rising two-note ping while a scan runs. */
  scanTick() {
    this.tone(880, 0.12, 'sine', 0.25);
    this.tone(1318, 0.14, 'sine', 0.18, 0.09);
  }

  /** Discovery fanfare: a small major arpeggio. */
  discovery() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, 0.35, 'triangle', 0.3, i * 0.07));
  }

  /** Anomaly shimmer: a detuned pair that feels strange. */
  anomaly() {
    this.tone(415.3, 0.5, 'sine', 0.25);
    this.tone(622.25, 0.5, 'sine', 0.2, 0.05);
    this.tone(830.6, 0.6, 'sine', 0.15, 0.12);
  }

  /** Low-fuel alarm: two dull pulses. */
  alarm() {
    this.tone(220, 0.18, 'square', 0.12);
    this.tone(196, 0.22, 'square', 0.12, 0.2);
  }

  /** Win chord: a warm, resolved triad. */
  win() {
    [392, 493.88, 587.33, 784].forEach((freq, i) => this.tone(freq, 0.8, 'triangle', 0.25, i * 0.1));
  }

  /** Lose drone: a falling minor pair. */
  lose() {
    this.tone(311.13, 1.0, 'sine', 0.25);
    this.tone(233.08, 1.2, 'sine', 0.2, 0.25);
  }

  /** Continuous engine hum while thrusting; call every frame. */
  setThrust(active) {
    if (!this.ctx || !this.master) return;
    try {
      if (active && !this.thrustOsc) {
        this.thrustOsc = this.ctx.createOscillator();
        this.thrustGain = this.ctx.createGain();
        this.thrustOsc.type = 'sawtooth';
        this.thrustOsc.frequency.value = 68;
        this.thrustGain.gain.value = 0;
        this.thrustOsc.connect(this.thrustGain);
        this.thrustGain.connect(this.master);
        this.thrustOsc.start();
      }
      if (this.thrustOsc && this.thrustGain) {
        const target = active ? 0.16 : 0;
        this.thrustGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    } catch {
      // Never let the hum break the frame.
    }
  }
}
