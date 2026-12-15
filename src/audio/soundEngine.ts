import { WHITE_NOTES } from "../data/musicTheory";
import type { InstrumentTimbre, NoteSymbolId } from "../types/music";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private muted = false;
  private volume = 0.85;
  private timbre: InstrumentTimbre = "piano";

  public configure(opts: { muted?: boolean; volume?: number; timbre?: InstrumentTimbre }) {
    if (typeof opts.muted === "boolean") this.muted = opts.muted;
    if (typeof opts.volume === "number") this.volume = Math.max(0, Math.min(1, opts.volume));
    if (opts.timbre) this.timbre = opts.timbre;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  public ensureAudio(): boolean {
    if (typeof window === "undefined") return false;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return true;
  }

  public getBgmTarget(): { ctx: AudioContext; destination: AudioNode } | null {
    if (!this.ensureAudio() || !this.ctx || !this.compressor) return null;
    return { ctx: this.ctx, destination: this.compressor };
  }

  public getCurrentTime(): number {
    this.ensureAudio();
    return this.ctx?.currentTime ?? 0;
  }

  public midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public playTone(
    freq: number,
    when = 0,
    dur = 1.4,
    vol = 0.5,
    timbreOverride?: InstrumentTimbre
  ) {
    if (this.muted || !this.ensureAudio() || !this.ctx || !this.compressor) return;
    const t = this.ctx.currentTime + Math.max(0, when);
    const activeTimbre = timbreOverride ?? this.timbre;
    const safeDur = Math.max(0.08, dur);

    const env = this.ctx.createGain();
    env.connect(this.compressor);

    if (activeTimbre === "marimba") {
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol * 1.05, t + 0.005);
      env.gain.exponentialRampToValueAtTime(vol * 0.25, t + Math.min(0.18, safeDur * 0.4));
      env.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.85, safeDur));

      const partials: Array<[number, OscillatorType, number]> = [
        [1, "sine", 1],
        [4, "sine", 0.28],
        [2, "triangle", 0.12]
      ];
      for (const [mult, type, amp] of partials) {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, t);
        const pg = this.ctx.createGain();
        pg.gain.value = amp;
        osc.connect(pg);
        pg.connect(env);
        osc.start(t);
        osc.stop(t + Math.min(0.9, safeDur + 0.05));
      }
      return;
    }

    if (activeTimbre === "organ") {
      const hold = Math.max(0.15, safeDur * 0.65);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol * 0.65, t + 0.025);
      env.gain.setValueAtTime(vol * 0.55, t + hold);
      env.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

      const partials: Array<[number, OscillatorType, number]> = [
        [1, "sine", 1],
        [2, "sine", 0.52],
        [3, "sine", 0.22],
        [0.5, "sine", 0.28]
      ];
      for (const [mult, type, amp] of partials) {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, t);
        const pg = this.ctx.createGain();
        pg.gain.value = amp;
        osc.connect(pg);
        pg.connect(env);
        osc.start(t);
        osc.stop(t + safeDur + 0.05);
      }
      return;
    }

    // Default: warm electric/acoustic piano
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.012);
    env.gain.exponentialRampToValueAtTime(vol * 0.35, t + Math.min(0.35, safeDur * 0.5));
    env.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    const partials: Array<[number, OscillatorType, number]> = [
      [1, "triangle", 1],
      [2, "sine", 0.42],
      [3, "sine", 0.15],
      [4, "sine", 0.05]
    ];
    for (const [mult, type, amp] of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mult, t);
      const pg = this.ctx.createGain();
      pg.gain.value = amp;
      osc.connect(pg);
      pg.connect(env);
      osc.start(t);
      osc.stop(t + safeDur + 0.05);
    }
  }

  public playWhiteNote(index: number, when = 0, dur = 1.45) {
    const note = WHITE_NOTES[index];
    if (!note) return;
    this.playTone(note.freq, when, dur, 0.52);
  }

  public playMidi(midi: number, when = 0, dur = 1.3, vol = 0.5) {
    this.playTone(this.midiToFreq(midi), when, dur, vol);
  }

  public playChordMidis(midis: number[]) {
    midis.forEach((m, idx) => {
      this.playMidi(m, idx * 0.085, 1.35, 0.44);
    });
    midis.forEach((m) => {
      this.playMidi(m, 0.42, 1.5, 0.36);
    });
  }

  public playFanfare() {
    [0, 2, 4, 7].forEach((n, idx) => {
      this.playWhiteNote(n, idx * 0.11, 1.1);
    });
    this.playTone(1046.5, 0.46, 1.2, 0.32, "piano");
  }

  public playWrong() {
    this.playTone(196, 0, 0.32, 0.18, "piano");
  }

  public playPew() {
    if (this.muted || !this.ensureAudio() || !this.ctx || !this.compressor) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.085);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playMetronome(accent: boolean, when = 0) {
    if (this.muted || !this.ensureAudio() || !this.ctx || !this.compressor) return;
    const t = this.ctx.currentTime + Math.max(0, when);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(accent ? 1200 : 840, t);
    osc.frequency.exponentialRampToValueAtTime(accent ? 520 : 380, t + 0.045);
    g.gain.setValueAtTime(accent ? 0.24 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playRhythmTap(symbol: NoteSymbolId) {
    if (symbol === "sixteenth") {
      this.playTone(783.99, 0, 0.2, 0.42, "marimba");
    } else if (symbol === "eighth") {
      this.playTone(659.25, 0, 0.28, 0.45, "marimba");
    } else {
      this.playTone(523.25, 0, 0.38, 0.48, "marimba");
    }
  }

  public startHoldTone(symbol: NoteSymbolId): () => void {
    if (this.muted || !this.ensureAudio() || !this.ctx || !this.compressor) {
      return () => {};
    }
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 0.018);
    gain.connect(this.compressor);

    const freqs = symbol === "whole" ? [523.25, 659.25, 783.99] : [523.25, 783.99];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, t);
      const pg = ctx.createGain();
      pg.gain.value = idx === 0 ? 1 : 0.5;
      osc.connect(pg);
      pg.connect(gain);
      osc.start(t);
      return osc;
    });

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      for (const osc of oscs) {
        try {
          osc.stop(now + 0.08);
        } catch {
          // ignore already stopped
        }
      }
    };
  }

  public playRestSuccess() {
    this.playTone(1046.5, 0, 0.16, 0.14, "marimba");
    this.playTone(1318.5, 0.045, 0.18, 0.12, "marimba");
  }

  public playRestFail() {
    this.playTone(155.56, 0, 0.24, 0.2, "piano");
  }
}

export const soundEngine = new SoundEngine();
