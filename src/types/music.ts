export type GameMode = "mole" | "shoot" | "ear" | "song" | "rhythm" | "free" | "challenge";

export type Clef = "treble" | "bass";

export type Accidental = "sharp" | "flat";

export type ChallengeKind = "interval" | "chord" | "keysig" | "symbols";

export type InstrumentTimbre = "piano" | "marimba" | "organ";

export type ShootFireMode = "smart" | "auto" | "manual";

export type ShootLabelMode = "name" | "beat" | "hidden";

export type ThemeMode = "auto" | "light" | "dark";

export type BgmTrack = "mole" | "shoot" | "rhythm" | "rhythmBeat";

export type NoteSymbolId =
  | "whole"
  | "dottedHalf"
  | "half"
  | "dottedQuarter"
  | "quarter"
  | "eighth"
  | "sixteenth"
  | "triplet"
  | "tie"
  | "wholeRest"
  | "halfRest"
  | "quarterRest"
  | "eighthRest"
  | "sixteenthRest";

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
  en?: string;
  step: number;
  octave: number;
  clef: Clef;
  dia: number;
  midi: number;
  accidental?: Accidental;
}

export interface MoleLevel {
  level: number;
  badge: string;
  desc: string;
  pool: StaffNote[];
  moles: number;
  showMs: number;
  /** 진행도에 따라 점점 빨라질 때의 최저 표시 시간(ms). */
  minShowMs?: number;
  goal: number;
  tier?: "treble" | "ledger" | "bass" | "accidental" | "english" | "master" | "mythic" | "infinity";
  labelMode?: "ko" | "en";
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

export type SongCategory = "children" | "gugak" | "classic" | "pop" | "kpop";

export interface ShootStage {
  stage: number;
  pool: NoteSymbolId[];
  goal: number;
  speed: number;
  spawnMs: number;
  chip: string;
  sub: string;
  desc: string;
  tier?: "basic" | "advanced" | "tetris" | "legend" | "mythic" | "infinity";
  /** 블라인드 단계: 연습 모드가 아닐 때 기호 이름/박자 라벨을 강제로 숨겨요. */
  forceHiddenLabel?: boolean;
  /** 좌우 흔들림 배율 (기본 1). */
  swayScale?: number;
  /** 보스(큰 기호) 등장 주기 (기본 7마리마다). */
  bossEvery?: number;
  /** 보스 체력 (기본 2). */
  bossHp?: number;
  /** 격파 수(hits)당 적 낙하 속도 가속 비율 (예: 0.012). */
  speedAccel?: number;
  /**
   * 박자 계산(총 박 수) 문제로 내려올 두 기호 또는 세 기호 조합.
   * 이 값이 있으면 화면에는 기호들이 함께 그려지고,
   * 같은 '박자 값'을 가진 무기를 골라야 맞힐 수 있어요.
   */
  quizPairs?: NoteSymbolId[][];
  /** 이 단계에서 박자 계산 문제가 나올 확률(0~1). 없으면 0. */
  quizRate?: number;
}

export interface SongNote {
  note: number;
  beat: number;
}

export interface SongDef {
  id: string;
  category: SongCategory;
  title: string;
  subtitle: string;
  originNote?: string;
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

export type EarTrack = "melody" | "harmony";

/** 단음·화음 청음 단계 하나의 누적 기록. */
export interface EarStageStat {
  /** 완주한 판(라운드) 수 */
  rounds: number;
  /** 시도한 문제 수 */
  answered: number;
  /** 맞힌 문제 수 */
  correct: number;
  /** 한 판(10문제) 최고 정답 수 */
  bestRound: number;
  /** 마지막으로 푼 시각(ms) */
  lastPlayed: number;
}

export interface EarSkill {
  melody: Record<string, EarStageStat>;
  harmony: Record<string, EarStageStat>;
}

export interface AppProgress {
  totalStars: number;
  moleCleared: Record<number, { bestScore: number; clears: number }>;
  shootCleared: Record<number, { bestScore: number; bestCombo: number }>;
  earBest: Record<"5" | "7" | "8", number>;
  /** 단음(선율)·화음(화성) 청음 능력치 기록 */
  earSkill: EarSkill;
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
  challengeBest: Record<ChallengeKind, number>;
  settings: AppSettings;
}
