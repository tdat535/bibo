// Cozy Polyphonic Christmas Music Box & Warm Lo-Fi Café Piano (100% Offline Web Audio API)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverbIn = null;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.noteIdx = 0;
    this.trackIdx = 0;

    // Each step: [melodyHz, durationMs, optionalChordHzArray]
    this.tracks = [
      {
        name: "We Wish You a Merry Christmas 🎄",
        steps: [
          [392.0, 320, [196.0, 246.94, 293.66]],
          [523.25, 320, [261.63, 329.63, 392.0]],
          [523.25, 165], [587.33, 165], [523.25, 165], [493.88, 165],
          [440.0, 320, [220.0, 261.63, 329.63]], [440.0, 320], [440.0, 320],
          [587.33, 320, [293.66, 349.23, 440.0]],
          [587.33, 165], [659.25, 165], [587.33, 165], [523.25, 165],
          [493.88, 320, [196.0, 246.94, 293.66]], [392.0, 320], [392.0, 320],
          [659.25, 320, [261.63, 329.63, 392.0]],
          [659.25, 165], [698.46, 165], [659.25, 165], [587.33, 165],
          [523.25, 320, [220.0, 261.63, 329.63]], [440.0, 320],
          [392.0, 165], [392.0, 165],
          [440.0, 320, [174.61, 220.0, 261.63]],
          [587.33, 320, [196.0, 246.94, 293.66]],
          [493.88, 320],
          [523.25, 680, [261.63, 329.63, 392.0, 493.88]],
          [0, 320],
        ],
      },
      {
        name: "Jingle Bells (Café Lo-Fi) 🔔",
        steps: [
          [659.25, 250, [261.63, 329.63, 392.0]], [659.25, 250], [659.25, 500],
          [659.25, 250, [261.63, 329.63, 392.0]], [659.25, 250], [659.25, 500],
          [659.25, 250, [261.63, 329.63, 392.0]], [783.99, 250], [523.25, 360], [587.33, 140],
          [659.25, 760, [261.63, 329.63, 392.0, 493.88]],
          [698.46, 250, [174.61, 220.0, 261.63]], [698.46, 250], [698.46, 360], [698.46, 140],
          [698.46, 250, [261.63, 329.63, 392.0]], [659.25, 250], [659.25, 250], [659.25, 250],
          [587.33, 250, [196.0, 246.94, 293.66]], [587.33, 250], [659.25, 250], [587.33, 460],
          [783.99, 520, [196.0, 246.94, 349.23]],
          [0, 280],
        ],
      },
      {
        name: "Silent Night (Mơ Màng) ❄️",
        steps: [
          [392.0, 480, [196.0, 246.94, 293.66]], [440.0, 200], [392.0, 340],
          [329.63, 860, [196.0, 246.94, 293.66]],
          [392.0, 480, [196.0, 246.94, 293.66]], [440.0, 200], [392.0, 340],
          [329.63, 860, [196.0, 246.94, 293.66]],
          [587.33, 520, [293.66, 369.99, 440.0]], [587.33, 260],
          [493.88, 860, [196.0, 246.94, 293.66]],
          [523.25, 520, [261.63, 329.63, 392.0]], [523.25, 260],
          [392.0, 920, [196.0, 246.94, 293.66]],
          [0, 360],
        ],
      },
    ];
  }

  ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);

      // Warm cozy café reverb / echo bus
      const delay = this.ctx.createDelay();
      delay.delayTime.value = 0.24;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1800;

      this.reverbIn = this.ctx.createGain();
      this.reverbIn.gain.value = 0.35;
      this.reverbIn.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(this.master);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  }

  // Dreamy Celesta / Music Box voice (fundamental + soft harmonic overtone + gentle bell decay)
  playCelesta(freq, durMs) {
    if (!this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime;
    const release = Math.max(0.45, durMs / 1000 + 0.35);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.068, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0006, now + release);
    g.connect(this.master);
    g.connect(this.reverbIn);

    const osc1 = this.ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc1.connect(g);
    osc1.start(now);
    osc1.stop(now + release + 0.04);

    // Subtle bell shimmer overtone (2x frequency, quiet)
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0004, now);
    g2.gain.linearRampToValueAtTime(0.016, now + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0002, now + release * 0.55);
    g2.connect(this.master);

    const osc2 = this.ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.connect(g2);
    osc2.start(now);
    osc2.stop(now + release * 0.6);
  }

  // Warm soft Lo-Fi Rhodes chord pad underneath
  playWarmChord(freqs, durSec = 1.2) {
    if (!this.ctx || !freqs || !freqs.length) return;
    const now = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 950;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0006, now + durSec);

    lp.connect(g);
    g.connect(this.master);
    g.connect(this.reverbIn);

    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + durSec + 0.05);
    });
  }

  tone(freq, durMs, type = "triangle", vol = 0.045) {
    if (!this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durMs / 1000 + 0.14);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + durMs / 1000 + 0.16);
  }

  startBgm() {
    if (this.bgmPlaying || !this.ensure()) return;
    this.bgmPlaying = true;
    const loop = () => {
      if (!this.bgmPlaying) return;
      const steps = this.tracks[this.trackIdx].steps;
      const [freq, dur, chord] = steps[this.noteIdx % steps.length];
      if (chord) this.playWarmChord(chord, 1.35);
      if (freq > 0) this.playCelesta(freq, dur);
      this.noteIdx = (this.noteIdx + 1) % steps.length;
      this.bgmTimer = setTimeout(loop, dur);
    };
    loop();
  }

  stopBgm() {
    this.bgmPlaying = false;
    clearTimeout(this.bgmTimer);
  }

  cycleBgm() {
    if (!this.bgmPlaying) {
      this.noteIdx = 0;
      this.startBgm();
      return { playing: true, name: this.tracks[this.trackIdx].name };
    }
    this.trackIdx += 1;
    if (this.trackIdx >= this.tracks.length) {
      this.trackIdx = 0;
      this.stopBgm();
      return { playing: false, name: "Đã tắt nhạc" };
    }
    clearTimeout(this.bgmTimer);
    this.noteIdx = 0;
    this.bgmPlaying = false;
    this.startBgm();
    return { playing: true, name: this.tracks[this.trackIdx].name };
  }

  toggleBgm() {
    if (this.bgmPlaying) this.stopBgm();
    else this.startBgm();
    return this.bgmPlaying;
  }

  blip() {
    if (!this.ensure()) return;
    this.tone(620 + Math.random() * 140, 45, "sine", 0.03);
  }

  pickup() {
    if (!this.ensure()) return;
    this.playCelesta(659.25, 120);
    setTimeout(() => this.playCelesta(880, 140), 75);
    setTimeout(() => this.playCelesta(1046.5, 220), 150);
  }

  fanfare() {
    if (!this.ensure()) return;
    this.playWarmChord([261.63, 329.63, 392.0, 493.88], 1.6);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      setTimeout(() => this.playCelesta(n, 240), i * 105);
    });
  }

  _getNoiseBuffer() {
    if (this._noiseBuf) return this._noiseBuf;
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  pourStart() {
    if (!this.ensure() || this._pourNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer();
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this._pourNode = { src, filter, gain };
  }

  pourStop() {
    if (!this._pourNode) return;
    try {
      this._pourNode.src.stop();
      this._pourNode.src.disconnect();
      this._pourNode.filter.disconnect();
      this._pourNode.gain.disconnect();
    } catch {
      // ignore
    }
    this._pourNode = null;
  }

  shakeRattle() {
    if (!this.ensure()) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer();

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1500;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.085);
  }

  coin() {
    if (!this.ensure()) return;
    this.playCelesta(988, 90);
    setTimeout(() => this.playCelesta(1319, 160), 75);
  }

  star(i = 0) {
    if (!this.ensure()) return;
    this.playCelesta(523.25 * (1 + i * 0.25), 140);
  }

  door() {
    if (!this.ensure()) return;
    this.playCelesta(1568, 130);
    setTimeout(() => this.playCelesta(2093, 220), 110);
  }
}

export const sound = new SoundEngine();
