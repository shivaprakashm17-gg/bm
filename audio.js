/* Synthesized Web Audio SFX & Rhythm Engine for Filament Bolometer */
class LabAudio {
  constructor() {
    this.ctx = null;
    this.volume = 0.7;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  canPlay() {
    return this.ctx && !this.muted && this.volume > 0.001;
  }

  _tone(freq, dur, type = "sine", gainPeak = 0.15, endFreq = null, delay = 0) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, freq = 1200, gainPeak = 0.08) {
    if (!this.canPlay()) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playBeat(isAccent = false) {
    this._tone(isAccent ? 140 : 95, 0.09, "triangle", isAccent ? 0.14 : 0.08, 48);
    if (isAccent) {
      this._tone(680, 0.04, "sine", 0.035, 520);
    }
  }

  playClick() {
    this._tone(520, 0.045, "triangle", 0.08, 320);
  }

  playSwitch() {
    this._tone(360, 0.05, "square", 0.06, 620);
    this._tone(740, 0.06, "sine", 0.05, 880, 0.025);
  }

  playPerfect() {
    this._tone(587.33, 0.14, "triangle", 0.14);
    this._tone(880, 0.18, "sine", 0.12, 920, 0.04);
    this._tone(1174.66, 0.22, "sine", 0.08, null, 0.08);
  }

  playGood() {
    this._tone(440, 0.12, "triangle", 0.11);
    this._tone(554.37, 0.15, "sine", 0.08, null, 0.04);
  }

  playMiss() {
    this._tone(190, 0.2, "sawtooth", 0.1, 92);
    this._noise(0.14, 420, 0.05);
  }

  playReveal() {
    this._tone(330, 0.18, "sine", 0.08, 660);
  }

  playOverheatWarn() {
    this._noise(0.18, 2200, 0.06);
    this._tone(760, 0.12, "sawtooth", 0.06, 520);
  }

  playEmpWarn() {
    this._tone(980, 0.08, "square", 0.06, 720);
  }

  playEmpBlast() {
    this._tone(240, 0.45, "sawtooth", 0.18, 36);
    this._noise(0.32, 900, 0.12);
  }

  playVictory() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this._tone(n, 0.3, "triangle", 0.13, null, i * 0.09);
    });
  }

  playFailure() {
    const notes = [330, 277.18, 220, 164.81];
    notes.forEach((n, i) => {
      this._tone(n, 0.28, "sawtooth", 0.1, n * 0.94, i * 0.1);
    });
  }
}

window.LabAudio = LabAudio;
