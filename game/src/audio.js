export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.started = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started && this.ctx) {
      this.started = true;
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  updateEngine(speedRatio, drifting, active) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const baseFreq = 56 + speedRatio * 108 + (drifting ? 18 : 0);
    const vol = 0.025 + speedRatio * 0.035;
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.05);
  }

  playTone(freq, duration, type = 'triangle', volume = 0.12, slideTo = null) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playCountdown(go) {
    if (go) {
      this.playTone(880, 0.34, 'square', 0.11, 1040);
    } else {
      this.playTone(440, 0.16, 'triangle', 0.1);
    }
  }

  playPickup() {
    this.playTone(523.25, 0.1, 'sine', 0.12);
    setTimeout(() => this.playTone(659.25, 0.1, 'sine', 0.12), 55);
    setTimeout(() => this.playTone(783.99, 0.18, 'triangle', 0.13), 110);
  }

  playBoost() {
    this.playTone(260, 0.28, 'sawtooth', 0.11, 740);
  }

  playBump() {
    this.playTone(135, 0.14, 'square', 0.12, 55);
  }

  playShieldBlock() {
    this.playTone(620, 0.2, 'sine', 0.12, 310);
  }

  playFinishJingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.13), idx * 95);
    });
  }
}
