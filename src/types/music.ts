export type GameMode = "mole" | "shoot" | "ear" | "song" | "rhythm" | "free";

export type Clef = "treble" | "bass";

export type InstrumentTimbre = "piano" | "marimba" | "organ";

export type ShootFireMode = "smart" | "auto" | "manual";

export type ShootLabelMode = "name" | "beat" | "hidden";

export type ThemeMode = "auto" | "light" | "dark";

export type BgmTrack = "mole" | "shoot" | "rhythm" | "rhythmBeat";

export type NoteSymbolId =
  | "whole"
  | "dottedHalf"
  | "half"
  | "quarter"
  | "eighth"
  | "sixteenth"
  | "wholeRest"
  | "halfRest"
  | "quarterRest"
  | "eighthRest";

export interface WhiteNote {
  index: number;
  name: string;
  en: string;
  freq: number;
  midi: number;
  dia: number;
  color: string;
}

export interface BlackKey {
  after: number;
  freq: number;
  midi: number;
  name: string;
}

export interface StaffNote {
  name: string;
  step: number;
  octave: number;
  clef: Clef;
  dia: number;
  midi: number;
}

export interface MoleLevel {
  level: number;
  badge: string;
  desc: string;
  pool: StaffNote[];
  moles: number;
  showMs: number;
  goal: number;
}

export interface NoteSymbolMeta {
  id: NoteSymbolId;
  kind: "note" | "rest";
  name: string;
  beatLabel: string;
  beats: number;
  color: string;
  freq: number;
  tip: string;
}

export interface ShootStage {
  stage: number;
  pool: NoteSymbolId[];
  goal: number;
  speed: number;
  spawnMs: number;
  chip: string;
  sub: string;
  desc: string;
}

export interface SongNote {
  note: number;
  beat: number;
}

export interface SongDef {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  timeSig: string;
  notes: SongNote[];
}

export interface ChordDef {
  id: string;
  label: string;
  sub: string;
  midis: number[];
  whiteKeys: number[];
  color: string;
}

export interface AppSettings {
  muted: boolean;
  volume: number;
  timbre: InstrumentTimbre;
  showKeyLabels: boolean;
  shootFireMode: ShootFireMode;
  theme: ThemeMode;
  bgmEnabled: boolean;
  bgmVolume: number;
  /** 유치부·입문용 연습 모드: 두더지·슈팅 게임이 느려지고 실수 패널티가 사라져요. */
  practiceMode: boolean;
  /** 동요 따라 치기의 '아무 건반 모드': 어떤 건반을 눌러도 차례 음이 연주되며 진행돼요. */
  anyKeyMode: boolean;
}

export interface MasteryEntry {
  correct: number;
  wrong: number;
  lastSeen: number;
}

export interface StreakState {
  current: number;
  best: number;
  lastActiveDate: string | null;
}

export interface DailyQuestProgress {
  date: string;
  counts: Record<string, number>;
  claimed: Record<string, boolean>;
}

export interface AppProgress {
  totalStars: number;
  moleCleared: Record<number, { bestScore: number; clears: number }>;
  shootCleared: Record<number, { bestScore: number; bestCombo: number }>;
  earBest: Record<"5" | "7" | "8", number>;
  songsCleared: Record<string, number>;
  rhythmBest: {
    challengeScore: number;
    challengeCombo: number;
    melodyClears: Record<string, number>;
    beatQuizBest: number;
    stageClears?: Record<number, { bestScore: number; bestAccuracy: number }>;
  };
  streak: StreakState;
  daily: DailyQuestProgress;
  mastery: {
    notes: Record<string, MasteryEntry>;
    symbols: Record<string, MasteryEntry>;
  };
  unlockedBadges: string[];
  settings: AppSettings;
}
