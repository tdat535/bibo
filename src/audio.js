// Cozy RPG Chiptune / Music Box Audio Engine (100% Offline Web Audio API)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.noteIdx = 0;

    this.trackIdx = 0;
    this.tracks = [
      {
        name: "We Wish You a Merry Christmas",
        notes: [
          [392.0, 260], [523.25, 260], [523.25, 140], [587.33, 140], [523.25, 140], [493.88, 140],
          [440.0, 260], [440.0, 260], [440.0, 260],
          [587.33, 260], [587.33, 140], [659.25, 140], [587.33, 140], [523.25, 140],
          [493.88, 260], [392.0, 260], [392.0, 260],
          [659.25, 260], [659.25, 140], [698.46, 140], [659.25, 140], [587.33, 140],
          [523.25, 260], [440.0, 260], [392.0, 140], [392.0, 140],
          [440.0, 260], [587.33, 260], [493.88, 260], [523.25, 520], [0, 280],
        ],
      },
      {
        name: "Jingle Bells",
        notes: [
          [659.25, 220], [659.25, 220], [659.25, 440],
          [659.25, 220], [659.25, 220], [659.25, 440],
          [659.25, 220], [783.99, 220], [523.25, 320], [587.33, 120], [659.25, 640],
          [698.46, 220], [698.46, 220], [698.46, 320], [698.46, 120],
          [698.46, 220], [659.25, 220], [659.25, 220], [659.25, 220],
          [587.33, 220], [587.33, 220], [659.25, 220], [587.33, 440], [783.99, 440], [0, 280],
        ],
      },
      {
        name: "Silent Night",
        notes: [
          [392.0, 420], [440.0, 180], [392.0, 320], [329.63, 700],
          [392.0, 420], [440.0, 180], [392.0, 320], [329.63, 700],
          [587.33, 460], [587.33, 260], [493.88, 700],
          [523.25, 460], [523.25, 260], [392.0, 700], [0, 320],
        ],
      },
    ];
  }

  ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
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
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durMs / 1000 + 0.16);
  }

  startBgm() {
    if (this.bgmPlaying || !this.ensure()) return;
    this.bgmPlaying = true;
    const loop = () => {
      if (!this.bgmPlaying) return;
      const notes = this.tracks[this.trackIdx].notes;
      const [f, d] = notes[this.noteIdx % notes.length];
      this.tone(f, d, "triangle", 0.036);
      this.noteIdx = (this.noteIdx + 1) % notes.length;
      this.bgmTimer = setTimeout(loop, d);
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
    this.tone(659.25, 110, "sine", 0.06);
    setTimeout(() => this.tone(880, 120, "sine", 0.06), 75);
    setTimeout(() => this.tone(1046.5, 200, "triangle", 0.06), 150);
  }

  fanfare() {
    if (!this.ensure()) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      setTimeout(() => this.tone(n, 240, "triangle", 0.065), i * 110);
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
    gain.connect(this.ctx.destination);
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
      // ignore if already stopped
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
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.085);
  }

  coin() {
    if (!this.ensure()) return;
    this.tone(988, 80, "square", 0.03);
    setTimeout(() => this.tone(1319, 140, "square", 0.03), 75);
  }

  star(i = 0) {
    if (!this.ensure()) return;
    this.tone(523.25 * (1 + i * 0.25), 120, "triangle", 0.055);
  }

  door() {
    if (!this.ensure()) return;
    this.tone(1568, 120, "sine", 0.05);
    setTimeout(() => this.tone(2093, 200, "sine", 0.05), 110);
  }
}

export const sound = new SoundEngine();
