import type { BgmTrack } from "../types/music";
import { soundEngine } from "./soundEngine";

interface TrackDef {
  bpm: number;
  melody: Array<number | null>;
  bass: Array<number | null>;
  drums: string[]; // 'K' kick, 'S' snare/clap, 'H' hat, 'W' woodblock, combinations allowed
  synth: "marimba" | "arcade" | "pop" | "percOnly";
}

// 32 eighth-note steps (4 bars of 4/4) per track
const TRACKS: Record<BgmTrack, TrackDef> = {
  mole: {
    bpm: 122,
    synth: "marimba",
    melody: [
      72, null, 76, 79, 76, null, 79, null,
      81, null, 79, 77, 76, 74, 72, null,
      81, null, 79, 76, 77, null, 76, 74,
      79, null, 77, 74, 72, null, null, null
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      53, null, 55, null, 48, null, 55, null,
      57, null, 52, null, 53, null, 55, null,
      55, null, 55, null, 48, null, 55, null
    ],
    drums: [
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "W"
    ]
  },
  shoot: {
    bpm: 132,
    synth: "arcade",
    melody: [
      72, 76, 79, 84, 79, 76, 79, null,
      71, 74, 79, 83, 79, 74, 79, null,
      69, 72, 76, 81, 79, 76, 74, 72,
      77, 76, 74, 72, 74, 79, 76, null
    ],
    bass: [
      48, 48, 60, null, 48, 48, 60, null,
      43, 43, 55, null, 43, 43, 55, null,
      45, 45, 57, null, 45, 45, 57, null,
      53, 53, 55, 55, 48, null, 55, null
    ],
    drums: [
      "K", "H", "S", "H", "K", "H", "S", "H",
      "K", "H", "S", "H", "K", "H", "S", "HH",
      "K", "H", "S", "H", "K", "H", "S", "H",
      "K", "H", "S", "H", "K", "S", "K", "S"
    ]
  },
  rhythm: {
    bpm: 118,
    synth: "pop",
    melody: [
      79, null, 76, 79, 81, null, 79, null,
      77, null, 81, 79, 76, null, 74, null,
      74, 77, 81, 79, 77, 76, 74, null,
      76, 79, 84, null, 79, null, null, null
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      53, null, 60, null, 48, null, 55, null,
      50, null, 57, null, 55, null, 55, null,
      48, null, 55, null, 48, null, 55, null
    ],
    drums: [
      "K", "H", "SW", "H", "K", "H", "SW", "H",
      "K", "H", "SW", "H", "K", "H", "SW", "H",
      "K", "H", "SW", "H", "K", "H", "SW", "H",
      "K", "H", "SW", "H", "K", "W", "S", "H"
    ]
  },
  rhythmBeat: {
    bpm: 100,
    synth: "percOnly",
    melody: Array(32).fill(null),
    bass: Array(32).fill(null),
    drums: [
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "H",
      "K", "H", "W", "H", "K", "H", "W", "W"
    ]
  }
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class BgmPlayer {
  private bgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private volume = 0.45;
  private muted = false;

  private desiredTrack: BgmTrack | null = null;
  private desiredBpmOverride: number | undefined = undefined;

  private isPlaying = false;
  private step = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private duckUntil = 0;
  private listenersBound = false;

  private ensureTarget(): { ctx: AudioContext; gain: GainNode } | null {
    const target = soundEngine.getBgmTarget();
    if (!target) return null;
    const { ctx, destination } = target;

    if (!this.bgmGain) {
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = 0;
      this.bgmGain.connect(destination);
    }

    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (!this.listenersBound && typeof document !== "undefined") {
      this.listenersBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.pauseLoop();
        } else if (this.desiredTrack && this.shouldBeAudible()) {
          this.startLoop();
        }
      });
    }

    return { ctx, gain: this.bgmGain };
  }

  private shouldBeAudible(): boolean {
    return this.enabled && !this.muted && this.volume > 0.005;
  }

  private targetGainValue(ctx: AudioContext): number {
    if (!this.shouldBeAudible() || !this.desiredTrack) return 0;
    const base = this.volume * 0.55; // keep comfortable headroom beneath foreground SFX/piano
    return ctx.currentTime < this.duckUntil ? base * 0.25 : base;
  }

  private syncGain(rampSec = 0.04) {
    if (!this.bgmGain) return;
    const target = soundEngine.getBgmTarget();
    if (!target) return;
    const { ctx } = target;
    this.bgmGain.gain.setTargetAtTime(this.targetGainValue(ctx), ctx.currentTime, rampSec);
  }

  public configure(opts: { enabled?: boolean; volume?: number; muted?: boolean }) {
    if (typeof opts.enabled === "boolean") this.enabled = opts.enabled;
    if (typeof opts.volume === "number") this.volume = Math.max(0, Math.min(1, opts.volume));
    if (typeof opts.muted === "boolean") this.muted = opts.muted;

    if (!this.shouldBeAudible()) {
      this.pauseLoop();
      this.syncGain(0.03);
      return;
    }

    if (this.desiredTrack && !this.isPlaying && (typeof document === "undefined" || !document.hidden)) {
      this.startLoop();
    } else {
      this.syncGain(0.04);
    }
  }

  public play(track: BgmTrack, bpmOverride?: number) {
    const changedTrack = this.desiredTrack !== track || this.desiredBpmOverride !== bpmOverride;
    this.desiredTrack = track;
    this.desiredBpmOverride = bpmOverride;

    if (!this.shouldBeAudible()) {
      this.pauseLoop();
      return;
    }
    if (typeof document !== "undefined" && document.hidden) return;

    if (changedTrack) {
      this.step = 0;
    }

    if (!this.isPlaying) {
      this.startLoop();
    } else {
      this.syncGain(0.05);
    }
  }

  public playSynced(track: BgmTrack, bpm: number, startAudioTime: number) {
    this.desiredTrack = track;
    this.desiredBpmOverride = bpm;
    this.step = 0;

    if (!this.shouldBeAudible()) {
      this.pauseLoop();
      return;
    }
    if (typeof document !== "undefined" && document.hidden) return;

    this.startLoop(startAudioTime);
  }

  public stop() {
    this.desiredTrack = null;
    this.desiredBpmOverride = undefined;
    this.pauseLoop();
  }

  public duck(durationSec = 0.85) {
    const target = this.ensureTarget();
    if (!target || !this.isPlaying) return;
    const { ctx, gain } = target;
    this.duckUntil = ctx.currentTime + durationSec;
    gain.gain.setTargetAtTime(this.targetGainValue(ctx), ctx.currentTime, 0.03);
    window.setTimeout(() => {
      if (this.isPlaying) {
        this.syncGain(0.08);
      }
    }, Math.round(durationSec * 1000) + 20);
  }

  private startLoop(syncStartTime?: number) {
    const target = this.ensureTarget();
    if (!target || !this.desiredTrack) return;
    const { ctx, gain } = target;

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    this.isPlaying = true;
    this.nextNoteTime =
      typeof syncStartTime === "number"
        ? Math.max(ctx.currentTime + 0.005, syncStartTime)
        : ctx.currentTime + 0.04;
    gain.gain.setTargetAtTime(this.targetGainValue(ctx), ctx.currentTime, 0.06);

    this.scheduleAhead(ctx, gain);
    this.timerId = window.setInterval(() => {
      if (!this.isPlaying || !this.desiredTrack) return;
      this.scheduleAhead(ctx, gain);
    }, 35);
  }

  private pauseLoop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.bgmGain) {
      const target = soundEngine.getBgmTarget();
      if (target) {
        this.bgmGain.gain.setTargetAtTime(0, target.ctx.currentTime, 0.03);
      }
    }
  }

  private scheduleAhead(ctx: AudioContext, dest: GainNode) {
    if (!this.desiredTrack) return;
    const def = TRACKS[this.desiredTrack];
    const bpm = this.desiredBpmOverride ?? def.bpm;
    const stepSec = 60 / bpm / 2; // eighth-note step

    // If tab resumed or audio context jumped ahead, realign cleanly
    if (this.nextNoteTime < ctx.currentTime - 0.25) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < ctx.currentTime + 0.16) {
      this.triggerStep(ctx, dest, def, this.step, this.nextNoteTime, stepSec);
      this.nextNoteTime += stepSec;
      this.step = (this.step + 1) % 32;
    }
  }

  private triggerStep(
    ctx: AudioContext,
    dest: GainNode,
    def: TrackDef,
    stepIdx: number,
    time: number,
    stepSec: number
  ) {
    const mel = def.melody[stepIdx];
    const bass = def.bass[stepIdx];
    const drum = def.drums[stepIdx];

    if (mel !== null) {
      const freq = midiToFreq(mel);
      if (def.synth === "marimba") {
        this.playMarimbaNote(ctx, dest, freq, time, Math.min(0.45, stepSec * 1.4), 0.28);
      } else if (def.synth === "arcade") {
        this.playArcadeLead(ctx, dest, freq, time, Math.min(0.32, stepSec * 0.92), 0.2);
      } else if (def.synth === "pop") {
        this.playPopBell(ctx, dest, freq, time, Math.min(0.48, stepSec * 1.5), 0.24);
      }
    }

    if (bass !== null) {
      this.playBassNote(ctx, dest, midiToFreq(bass), time, Math.min(0.36, stepSec * 1.25), 0.24);
    }

    if (drum) {
      if (drum.includes("K")) this.playKick(ctx, dest, time, 0.26);
      if (drum.includes("S")) this.playSnare(ctx, dest, time, 0.14);
      if (drum.includes("H")) this.playHat(ctx, dest, time, drum === "HH" ? 0.09 : 0.055);
      if (drum.includes("W")) this.playWoodblock(ctx, dest, time, 0.11);
    }
  }

  private playMarimbaNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vol: number
  ) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);

    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.setValueAtTime(freq, t);
    o1.connect(g);
    o1.start(t);
    o1.stop(t + dur + 0.02);

    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = "triangle";
    o2.frequency.setValueAtTime(freq * 2, t);
    g2.gain.value = 0.22;
    o2.connect(g2);
    g2.connect(g);
    o2.start(t);
    o2.stop(t + dur + 0.02);
  }

  private playArcadeLead(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vol: number
  ) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    filter.connect(g);
    g.connect(dest);

    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    o.connect(filter);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private playPopBell(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vol: number
  ) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);

    const o1 = ctx.createOscillator();
    o1.type = "triangle";
    o1.frequency.setValueAtTime(freq, t);
    o1.connect(g);
    o1.start(t);
    o1.stop(t + dur + 0.02);

    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = "sine";
    o2.frequency.setValueAtTime(freq * 3, t);
    g2.gain.value = 0.14;
    o2.connect(g2);
    g2.connect(g);
    o2.start(t);
    o2.stop(t + dur + 0.02);
  }

  private playBassNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vol: number
  ) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);

    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private playKick(ctx: AudioContext, dest: AudioNode, t: number, vol: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    g.connect(dest);

    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(135, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.12);
  }

  private playSnare(ctx: AudioContext, dest: AudioNode, t: number, vol: number) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, t);
    filter.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.09);
  }

  private playHat(ctx: AudioContext, dest: AudioNode, t: number, vol: number) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6500, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.04);
  }

  private playWoodblock(ctx: AudioContext, dest: AudioNode, t: number, vol: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    g.connect(dest);

    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(980, t);
    o.frequency.exponentialRampToValueAtTime(760, t + 0.04);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.055);
  }
}

export const bgmPlayer = new BgmPlayer();
