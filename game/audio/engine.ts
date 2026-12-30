type Wave = OscillatorType;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private world = 1;
  musicVol = 0.55;
  sfxVol = 0.8;

  private ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVol * 0.18;
    this.sfxGain.gain.value = this.sfxVol * 0.35;
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
    return this.ctx;
  }

  async unlock() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") await ctx.resume();
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.musicGain) this.musicGain.gain.value = music * 0.18;
    if (this.sfxGain) this.sfxGain.gain.value = sfx * 0.35;
  }

  private tone(freq: number, dur: number, type: Wave, gainNode: GainNode | null, slide = 0) {
    const ctx = this.ensure();
    if (!gainNode) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(gainNode);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  jump() {
    this.tone(420, 0.12, "square", this.sfxGain, 180);
  }
  doubleJump() {
    this.tone(560, 0.14, "triangle", this.sfxGain, 220);
  }
  coin() {
    this.tone(880, 0.08, "square", this.sfxGain);
    this.tone(1320, 0.12, "square", this.sfxGain);
  }
  hurt() {
    this.tone(180, 0.2, "sawtooth", this.sfxGain, -80);
  }
  enemy() {
    this.tone(240, 0.1, "square", this.sfxGain, -120);
  }
  checkpoint() {
    this.tone(520, 0.1, "triangle", this.sfxGain);
    this.tone(780, 0.16, "triangle", this.sfxGain);
  }
  win() {
    this.tone(523, 0.12, "triangle", this.sfxGain);
    this.tone(659, 0.12, "triangle", this.sfxGain);
    this.tone(784, 0.2, "triangle", this.sfxGain);
  }
  achievement() {
    this.tone(660, 0.1, "sine", this.sfxGain);
    this.tone(990, 0.18, "sine", this.sfxGain);
  }
  bossHit() {
    this.tone(140, 0.16, "sawtooth", this.sfxGain, -40);
  }

  startMusic(world: number) {
    this.world = world;
    this.stopMusic();
    this.ensure();
    const scales = [
      [262, 330, 392, 440, 392, 330],
      [196, 233, 294, 311, 294, 233],
      [330, 392, 494, 440, 392, 330],
      [147, 175, 196, 233, 196, 175],
      [110, 131, 147, 165, 147, 131],
    ];
    const notes = scales[Math.max(0, Math.min(4, world - 1))];
    this.musicTimer = window.setInterval(() => {
      const freq = notes[this.musicStep % notes.length];
      this.tone(freq, 0.28, world === 5 ? "sawtooth" : "triangle", this.musicGain);
      if (this.musicStep % 2 === 0) this.tone(freq / 2, 0.32, "sine", this.musicGain);
      this.musicStep += 1;
    }, 320);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

export const audioEngine = new AudioEngine();
