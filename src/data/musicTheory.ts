import type {
  Accidental,
  BlackKey,
  ChordDef,
  Clef,
  MoleLevel,
  NoteSymbolId,
  NoteSymbolMeta,
  ShootStage,
  StaffNote,
  WhiteNote
} from "../types/music";

export const NOTE_NAMES = ["도", "레", "미", "파", "솔", "라", "시"] as const;
export const NOTE_EN_NAMES = ["C", "D", "E", "F", "G", "A", "B"] as const;

export const WHITE_NOTES: WhiteNote[] = [
  { index: 0, name: "도", en: "C", freq: 261.63, midi: 60, dia: 28, color: "#ff5d73" },
  { index: 1, name: "레", en: "D", freq: 293.66, midi: 62, dia: 29, color: "#ff8c42" },
  { index: 2, name: "미", en: "E", freq: 329.63, midi: 64, dia: 30, color: "#f4b400" },
  { index: 3, name: "파", en: "F", freq: 349.23, midi: 65, dia: 31, color: "#06b6a4" },
  { index: 4, name: "솔", en: "G", freq: 392.0, midi: 67, dia: 32, color: "#4361ee" },
  { index: 5, name: "라", en: "A", freq: 440.0, midi: 69, dia: 33, color: "#8338ec" },
  { index: 6, name: "시", en: "B", freq: 493.88, midi: 71, dia: 34, color: "#e5488c" },
  { index: 7, name: "도", en: "C", freq: 523.25, midi: 72, dia: 35, color: "#ff5d73" }
];

export const BLACK_KEYS: BlackKey[] = [
  { after: 0, freq: 277.18, midi: 61, name: "도♯" },
  { after: 1, freq: 311.13, midi: 63, name: "레♯" },
  { after: 3, freq: 369.99, midi: 66, name: "파♯" },
  { after: 4, freq: 415.3, midi: 68, name: "솔♯" },
  { after: 5, freq: 466.16, midi: 70, name: "라♯" }
];

export const CHORDS: ChordDef[] = [
  {
    id: "C",
    label: "도 화음 (C)",
    sub: "도 · 미 · 솔",
    midis: [60, 64, 67],
    whiteKeys: [0, 2, 4],
    color: "#ff5d73"
  },
  {
    id: "F",
    label: "파 화음 (F)",
    sub: "파 · 라 · 높은도",
    midis: [65, 69, 72],
    whiteKeys: [3, 5, 7],
    color: "#06b6a4"
  },
  {
    id: "G",
    label: "솔 화음 (G)",
    sub: "솔 · 시 · 높은레",
    midis: [67, 71, 74],
    whiteKeys: [4, 6],
    color: "#4361ee"
  },
  {
    id: "Am",
    label: "라 화음 (Am)",
    sub: "라 · 높은도 · 높은미",
    midis: [69, 72, 76],
    whiteKeys: [5, 7],
    color: "#8338ec"
  }
];

export function mkNote(step: number, octave: number, clef: Clef, accidental?: Accidental): StaffNote {
  const semis = [0, 2, 4, 5, 7, 9, 11][step];
  const accDelta = accidental === "sharp" ? 1 : accidental === "flat" ? -1 : 0;
  const accGlyph = accidental === "sharp" ? "♯" : accidental === "flat" ? "♭" : "";
  return {
    name: `${NOTE_NAMES[step]}${accGlyph}`,
    en: `${NOTE_EN_NAMES[step]}${accGlyph}`,
    step,
    octave,
    clef,
    dia: step + octave * 7,
    midi: 12 * (octave + 1) + semis + accDelta,
    accidental
  };
}

function noteRange(clef: Clef, fromStep: number, fromOct: number, count: number): StaffNote[] {
  const out: StaffNote[] = [];
  let s = fromStep;
  let o = fromOct;
  for (let i = 0; i < count; i++) {
    out.push(mkNote(s, o, clef));
    s++;
    if (s > 6) {
      s = 0;
      o++;
    }
  }
  return out;
}

const TREBLE_SHARP_EXTRAS: StaffNote[] = [
  mkNote(3, 4, "treble", "sharp"), // F#4
  mkNote(0, 5, "treble", "sharp"), // C#5
  mkNote(4, 4, "treble", "sharp") // G#4
];
const TREBLE_FLAT_EXTRAS: StaffNote[] = [
  mkNote(6, 4, "treble", "flat"), // Bb4
  mkNote(2, 5, "treble", "flat"), // Eb5
  mkNote(5, 4, "treble", "flat") // Ab4
];
const BASS_ACC_EXTRAS: StaffNote[] = [
  mkNote(3, 3, "bass", "sharp"), // F#3
  mkNote(6, 3, "bass", "flat"), // Bb3
  mkNote(2, 3, "bass", "flat") // Eb3
];
// 21–30단계 신화·무한 코스용 전체 임시표 (StaffCard 안전 범위 내: treble 25~42, bass 14~30)
const TREBLE_ALL_SHARPS: StaffNote[] = [
  mkNote(0, 4, "treble", "sharp"), // C#4
  mkNote(1, 4, "treble", "sharp"), // D#4
  mkNote(3, 4, "treble", "sharp"), // F#4
  mkNote(4, 4, "treble", "sharp"), // G#4
  mkNote(5, 4, "treble", "sharp"), // A#4
  mkNote(0, 5, "treble", "sharp"), // C#5
  mkNote(1, 5, "treble", "sharp"), // D#5
  mkNote(3, 5, "treble", "sharp") // F#5
];
const TREBLE_ALL_FLATS: StaffNote[] = [
  mkNote(6, 3, "treble", "flat"), // Bb3
  mkNote(1, 4, "treble", "flat"), // Db4
  mkNote(2, 4, "treble", "flat"), // Eb4
  mkNote(4, 4, "treble", "flat"), // Gb4
  mkNote(5, 4, "treble", "flat"), // Ab4
  mkNote(6, 4, "treble", "flat"), // Bb4
  mkNote(1, 5, "treble", "flat"), // Db5
  mkNote(2, 5, "treble", "flat") // Eb5
];
const BASS_ALL_SHARPS: StaffNote[] = [
  mkNote(3, 2, "bass", "sharp"), // F#2
  mkNote(0, 3, "bass", "sharp"), // C#3
  mkNote(1, 3, "bass", "sharp"), // D#3
  mkNote(3, 3, "bass", "sharp"), // F#3
  mkNote(4, 3, "bass", "sharp"), // G#3
  mkNote(5, 3, "bass", "sharp"), // A#3
  mkNote(0, 4, "bass", "sharp") // C#4
];
const BASS_ALL_FLATS: StaffNote[] = [
  mkNote(6, 2, "bass", "flat"), // Bb2
  mkNote(1, 3, "bass", "flat"), // Db3
  mkNote(2, 3, "bass", "flat"), // Eb3
  mkNote(4, 3, "bass", "flat"), // Gb3
  mkNote(5, 3, "bass", "flat"), // Ab3
  mkNote(6, 3, "bass", "flat"), // Bb3
  mkNote(2, 4, "bass", "flat") // Eb4
];
const MOLE_FULL_CHROMATIC_POOL: StaffNote[] = [
  ...noteRange("treble", 4, 3, 18),
  ...TREBLE_ALL_SHARPS,
  ...TREBLE_ALL_FLATS,
  ...noteRange("bass", 0, 2, 17),
  ...BASS_ALL_SHARPS,
  ...BASS_ALL_FLATS
];

export const MOLE_LEVELS: MoleLevel[] = [
  // Lv 1–5: 높은음 기초
  { level: 1, badge: "높은음", tier: "treble", desc: "도 · 레 · 미", pool: noteRange("treble", 0, 4, 3), moles: 3, showMs: 2700, goal: 8 },
  { level: 2, badge: "높은음", tier: "treble", desc: "도 ~ 파", pool: noteRange("treble", 0, 4, 4), moles: 3, showMs: 2550, goal: 8 },
  { level: 3, badge: "높은음", tier: "treble", desc: "도 ~ 솔", pool: noteRange("treble", 0, 4, 5), moles: 4, showMs: 2400, goal: 10 },
  { level: 4, badge: "높은음", tier: "treble", desc: "도 ~ 라", pool: noteRange("treble", 0, 4, 6), moles: 4, showMs: 2250, goal: 10 },
  { level: 5, badge: "높은음", tier: "treble", desc: "도 ~ 시", pool: noteRange("treble", 0, 4, 7), moles: 5, showMs: 2050, goal: 10 },
  // Lv 6–8: 높은음 확장 & 덧줄
  { level: 6, badge: "높은음+", tier: "ledger", desc: "가온 도 ~ 높은 도", pool: noteRange("treble", 0, 4, 8), moles: 5, showMs: 1950, goal: 12 },
  { level: 7, badge: "위덧줄", tier: "ledger", desc: "솔4 ~ 높은 라5 (위 덧줄)", pool: noteRange("treble", 4, 4, 9), moles: 6, showMs: 1850, goal: 12 },
  { level: 8, badge: "덧줄+", tier: "ledger", desc: "아래 라3 ~ 높은 도6", pool: noteRange("treble", 5, 3, 17), moles: 6, showMs: 1750, goal: 12 },
  // Lv 9–13: 낮은음 & 낮은음 덧줄
  { level: 9, badge: "낮은음", tier: "bass", desc: "낮은음 도 · 레 · 미", pool: noteRange("bass", 0, 3, 3), moles: 4, showMs: 2250, goal: 10 },
  { level: 10, badge: "낮은음", tier: "bass", desc: "낮은음 도 ~ 솔", pool: noteRange("bass", 0, 3, 5), moles: 5, showMs: 2100, goal: 10 },
  { level: 11, badge: "낮은음", tier: "bass", desc: "낮은음 도 ~ 시", pool: noteRange("bass", 0, 3, 7), moles: 6, showMs: 1950, goal: 12 },
  { level: 12, badge: "낮은음+", tier: "bass", desc: "낮은음 도 ~ 가온 도", pool: noteRange("bass", 0, 3, 8), moles: 6, showMs: 1800, goal: 12 },
  { level: 13, badge: "낮은덧줄", tier: "bass", desc: "낮은 미2 ~ 가온 미4", pool: noteRange("bass", 2, 2, 15), moles: 7, showMs: 1700, goal: 14 },
  // Lv 14–16: 임시표(♯/♭)
  {
    level: 14,
    badge: "올림표♯",
    tier: "accidental",
    desc: "높은음 + 파♯·도♯·솔♯",
    pool: [...noteRange("treble", 0, 4, 8), ...TREBLE_SHARP_EXTRAS],
    moles: 6,
    showMs: 1950,
    goal: 12
  },
  {
    level: 15,
    badge: "내림표♭",
    tier: "accidental",
    desc: "높은음 + 시♭·미♭·라♭",
    pool: [...noteRange("treble", 0, 4, 8), ...TREBLE_FLAT_EXTRAS],
    moles: 6,
    showMs: 1950,
    goal: 12
  },
  {
    level: 16,
    badge: "♯·♭종합",
    tier: "accidental",
    desc: "높은음+낮은음+임시표",
    pool: [
      ...noteRange("treble", 0, 4, 8),
      ...TREBLE_SHARP_EXTRAS,
      ...TREBLE_FLAT_EXTRAS,
      ...noteRange("bass", 0, 3, 6),
      ...BASS_ACC_EXTRAS
    ],
    moles: 7,
    showMs: 1800,
    goal: 14
  },
  // Lv 17–18: 영문 음이름 (C·D·E·F·G·A·B)
  {
    level: 17,
    badge: "영문높은",
    tier: "english",
    labelMode: "en",
    desc: "높은음 영문 (C ~ B)",
    pool: noteRange("treble", 0, 4, 10),
    moles: 6,
    showMs: 1850,
    goal: 12
  },
  {
    level: 18,
    badge: "영문낮은",
    tier: "english",
    labelMode: "en",
    desc: "낮은음 영문 (C ~ B)",
    pool: noteRange("bass", 0, 3, 10),
    moles: 6,
    showMs: 1750,
    goal: 12
  },
  // Lv 19–20: 초고속 마스터
  {
    level: 19,
    badge: "초고속",
    tier: "master",
    desc: "⚡ 높은음+낮은음 덧줄 번개",
    pool: [...noteRange("treble", 5, 3, 15), ...noteRange("bass", 2, 2, 13)],
    moles: 8,
    showMs: 1380,
    goal: 15
  },
  {
    level: 20,
    badge: "👑마스터",
    tier: "master",
    desc: "👑 전 범위+덧줄+♯/♭ 초고속!",
    pool: [
      ...noteRange("treble", 5, 3, 15),
      ...TREBLE_SHARP_EXTRAS,
      ...TREBLE_FLAT_EXTRAS,
      ...noteRange("bass", 2, 2, 13),
      ...BASS_ACC_EXTRAS
    ],
    moles: 8,
    showMs: 1320,
    goal: 16
  },
  // Lv 21–30: 신화·무한 초월 코스
  {
    level: 21,
    badge: "초덧줄",
    tier: "mythic",
    desc: "높은음 극한 덧줄 (솔3 ~ 높은 도6)",
    pool: noteRange("treble", 4, 3, 18),
    moles: 7,
    showMs: 1500,
    goal: 15
  },
  {
    level: 22,
    badge: "낮은초덧",
    tier: "mythic",
    desc: "낮은음 극한 덧줄 (낮은 도2 ~ 가온 미4)",
    pool: noteRange("bass", 0, 2, 17),
    moles: 7,
    showMs: 1480,
    goal: 15
  },
  {
    level: 23,
    badge: "영문덧줄",
    tier: "mythic",
    labelMode: "en",
    desc: "높은음+낮은음 덧줄 영문 (C ~ B)",
    pool: [...noteRange("treble", 4, 3, 18), ...noteRange("bass", 0, 2, 17)],
    moles: 7,
    showMs: 1520,
    goal: 16
  },
  {
    level: 24,
    badge: "전♯임시",
    tier: "mythic",
    desc: "높은음+낮은음 5개 올림표(♯) 완전정복",
    pool: [
      ...noteRange("treble", 0, 4, 10),
      ...TREBLE_ALL_SHARPS,
      ...noteRange("bass", 0, 3, 8),
      ...BASS_ALL_SHARPS
    ],
    moles: 8,
    showMs: 1480,
    goal: 16
  },
  {
    level: 25,
    badge: "전♭임시",
    tier: "mythic",
    desc: "높은음+낮은음 5개 내림표(♭) 완전정복",
    pool: [
      ...noteRange("treble", 0, 4, 10),
      ...TREBLE_ALL_FLATS,
      ...noteRange("bass", 0, 3, 8),
      ...BASS_ALL_FLATS
    ],
    moles: 8,
    showMs: 1460,
    goal: 16
  },
  {
    level: 26,
    badge: "영문♯·♭",
    tier: "mythic",
    labelMode: "en",
    desc: "영문 음이름 + 올림/내림표 (C♯·B♭ 등)",
    pool: [
      ...noteRange("treble", 0, 4, 10),
      ...TREBLE_ALL_SHARPS,
      ...TREBLE_ALL_FLATS,
      ...noteRange("bass", 0, 3, 8),
      ...BASS_ALL_SHARPS,
      ...BASS_ALL_FLATS
    ],
    moles: 9,
    showMs: 1450,
    minShowMs: 1180,
    goal: 17
  },
  {
    level: 27,
    badge: "대보표폭풍",
    tier: "mythic",
    desc: "높은음+낮은음 전체 덧줄+임시표 9구멍",
    pool: MOLE_FULL_CHROMATIC_POOL,
    moles: 9,
    showMs: 1360,
    minShowMs: 1120,
    goal: 18
  },
  {
    level: 28,
    badge: "광속한글",
    tier: "infinity",
    desc: "🔥 가속 광속! 전범위+덧줄+♯/♭ 19마리",
    pool: MOLE_FULL_CHROMATIC_POOL,
    moles: 9,
    showMs: 1300,
    minShowMs: 1080,
    goal: 19
  },
  {
    level: 29,
    badge: "광속영문",
    tier: "infinity",
    labelMode: "en",
    desc: "🔥 가속 영문 광속! 전범위+덧줄+♯/♭ 20마리",
    pool: MOLE_FULL_CHROMATIC_POOL,
    moles: 9,
    showMs: 1280,
    minShowMs: 1060,
    goal: 20
  },
  {
    level: 30,
    badge: "🌌신화30",
    tier: "infinity",
    desc: "🌌 30단계 초월 신화! 전범위+극한덧줄+10임시표 광속 가속",
    pool: MOLE_FULL_CHROMATIC_POOL,
    moles: 9,
    showMs: 1240,
    minShowMs: 1040,
    goal: 22
  }
];

export const NOTE_SYMBOLS: NoteSymbolMeta[] = [
  {
    id: "whole",
    kind: "note",
    name: "온음표",
    beatLabel: "4박",
    beats: 4,
    color: "#38bdf8",
    freq: 261.63,
    tip: "기둥 없이 동그랗게 비어 있어요 (4박)"
  },
  {
    id: "dottedHalf",
    kind: "note",
    name: "점2분음표",
    beatLabel: "3박",
    beats: 3,
    color: "#f472b6",
    freq: 293.66,
    tip: "하얀 음표에 점이 하나! (2박 + 1박 = 3박)"
  },
  {
    id: "half",
    kind: "note",
    name: "2분음표",
    beatLabel: "2박",
    beats: 2,
    color: "#a78bfa",
    freq: 329.63,
    tip: "속이 하얗고 기둥이 있어요 (2박)"
  },
  {
    id: "dottedQuarter",
    kind: "note",
    name: "점4분음표",
    beatLabel: "1½박",
    beats: 1.5,
    color: "#f97316",
    freq: 466.16,
    tip: "4분음표에 점이 하나! (1박 + 반 박 = 1½박)"
  },
  {
    id: "quarter",
    kind: "note",
    name: "4분음표",
    beatLabel: "1박",
    beats: 1,
    color: "#fbbf24",
    freq: 349.23,
    tip: "속이 까맣고 기둥이 있어요 (1박)"
  },
  {
    id: "eighth",
    kind: "note",
    name: "8분음표",
    beatLabel: "½박",
    beats: 0.5,
    color: "#34d399",
    freq: 392.0,
    tip: "꼬리(깃발)가 1개 달렸어요 (반 박)"
  },
  {
    id: "sixteenth",
    kind: "note",
    name: "16분음표",
    beatLabel: "¼박",
    beats: 0.25,
    color: "#fb7185",
    freq: 440.0,
    tip: "꼬리(깃발)가 2개 달렸어요 (¼박)"
  },
  {
    id: "triplet",
    kind: "note",
    name: "셋잇단음표",
    beatLabel: "1박 3등분",
    beats: 1,
    color: "#22d3ee",
    freq: 523.25,
    tip: "1박을 셋으로 똑같이 나눠 타-카-카! 위에 '3'이 붙어요"
  },
  {
    id: "tie",
    kind: "note",
    name: "붙임줄",
    beatLabel: "2박(이어짐)",
    beats: 2,
    color: "#c084fc",
    freq: 392.0,
    tip: "두 음표를 활처럼 이어 한 번에 길게 소리 내요 (당김음)"
  },
  {
    id: "wholeRest",
    kind: "rest",
    name: "온쉼표",
    beatLabel: "4박 쉬기",
    beats: 4,
    color: "#38bdf8",
    freq: 261.63,
    tip: "줄 아래에 거꾸로 매달린 모자 모양! (4박 쉬기)"
  },
  {
    id: "halfRest",
    kind: "rest",
    name: "2분쉼표",
    beatLabel: "2박 쉬기",
    beats: 2,
    color: "#a78bfa",
    freq: 293.66,
    tip: "줄 위에 똑바로 놓인 모자 모양! (2박 쉬기)"
  },
  {
    id: "quarterRest",
    kind: "rest",
    name: "4분쉼표",
    beatLabel: "1박 쉬기",
    beats: 1,
    color: "#fbbf24",
    freq: 349.23,
    tip: "번개처럼 지그재그 모양이에요 (1박 쉬기)"
  },
  {
    id: "eighthRest",
    kind: "rest",
    name: "8분쉼표",
    beatLabel: "½박 쉬기",
    beats: 0.5,
    color: "#34d399",
    freq: 392.0,
    tip: "작은 동그라미에 빗금이 내려가요 (반 박 쉬기)"
  },
  {
    id: "sixteenthRest",
    kind: "rest",
    name: "16분쉼표",
    beatLabel: "¼박 쉬기",
    beats: 0.25,
    color: "#fb7185",
    freq: 440.0,
    tip: "왼쪽에 동그라미 꼬리가 2개! 아주 짧게 ¼박만 쉬어요"
  }
];

export const SYMBOL_MAP: Record<NoteSymbolId, NoteSymbolMeta> = NOTE_SYMBOLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<NoteSymbolId, NoteSymbolMeta>
);

export function getSymbolMeta(id: NoteSymbolId): NoteSymbolMeta {
  return SYMBOL_MAP[id];
}

/** 같은 '박자 값'을 가지는 기호를 무기 목록에서 찾는다 (박자 계산 단계용). */
export function findSymbolByBeats(pool: NoteSymbolId[], beats: number): NoteSymbolId | null {
  return pool.find((id) => Math.abs(SYMBOL_MAP[id].beats - beats) < 1e-6) ?? null;
}

/** 박자 값을 사람이 읽기 좋은 문자열로. */
export function formatBeatAmount(beats: number): string {
  if (beats === 0.25) return "¼박";
  if (beats === 0.5) return "½박";
  if (beats === 1.5) return "1½박";
  if (beats === 2.5) return "2½박";
  if (beats === 3.5) return "3½박";
  return `${beats}박`;
}

// 21–30단계 4항 박자 암산 문제 (모든 합계가 pool [4, 3, 2, 1.5, 1, 0.5] 안에 존재)
const QUIZ_4_NOTES: NoteSymbolId[][] = [
  ["sixteenth", "sixteenth", "sixteenth", "sixteenth"], // 1
  ["sixteenth", "sixteenth", "eighth", "eighth"], // 1.5
  ["sixteenth", "sixteenth", "eighth", "quarter"], // 2
  ["eighth", "eighth", "eighth", "eighth"], // 2
  ["eighth", "eighth", "quarter", "quarter"], // 3
  ["eighth", "eighth", "quarter", "half"], // 4
  ["quarter", "quarter", "quarter", "quarter"], // 4
  ["dottedQuarter", "eighth", "eighth", "eighth"], // 3
  ["dottedQuarter", "eighth", "quarter", "quarter"] // 4
];

const QUIZ_4_MIXED: NoteSymbolId[][] = [
  ["sixteenth", "sixteenth", "sixteenthRest", "sixteenthRest"], // 1
  ["sixteenth", "sixteenth", "eighthRest", "eighth"], // 1.5
  ["sixteenthRest", "sixteenthRest", "eighth", "quarter"], // 2
  ["eighthRest", "eighth", "eighthRest", "eighth"], // 2
  ["eighthRest", "eighth", "quarterRest", "quarter"], // 3
  ["quarterRest", "quarter", "quarterRest", "quarter"], // 4
  ["halfRest", "quarter", "eighthRest", "eighth"], // 4
  ["dottedQuarter", "eighthRest", "quarterRest", "quarter"] // 4
];

export const SHOOT_STAGES: ShootStage[] = [
  {
    stage: 1,
    tier: "basic",
    pool: ["whole", "half", "quarter"],
    goal: 10,
    speed: 58,
    spawnMs: 1500,
    chip: "1단계",
    sub: "온·2분·4분",
    desc: "온음표, 2분음표, 4분음표가 내려와요. 같은 음표를 골라 10개를 맞혀보세요!"
  },
  {
    stage: 2,
    tier: "basic",
    pool: ["whole", "dottedHalf", "half", "quarter", "eighth"],
    goal: 12,
    speed: 74,
    spawnMs: 1340,
    chip: "2단계",
    sub: "점2분·8분",
    desc: "점2분음표(3박)와 깃발 1개 달린 8분음표가 새로 나와요. 12개 도전!"
  },
  {
    stage: 3,
    tier: "basic",
    pool: ["whole", "half", "quarter", "eighth", "sixteenth"],
    goal: 14,
    speed: 92,
    spawnMs: 1180,
    chip: "3단계",
    sub: "16분음표",
    desc: "깃발 2개 달린 16분음표까지 등장! 우주선 속도가 빨라져요. 14개 도전!"
  },
  {
    stage: 4,
    tier: "basic",
    pool: ["wholeRest", "halfRest", "quarterRest", "eighthRest"],
    goal: 12,
    speed: 72,
    spawnMs: 1380,
    chip: "4단계",
    sub: "쉼표 우주전",
    desc: "온쉼표(줄 아래), 2분쉼표(줄 위), 4분쉼표, 8분쉼표! 같은 쉼표를 골라 12개 맞히기!"
  },
  {
    stage: 5,
    tier: "advanced",
    pool: ["half", "quarter", "eighth", "sixteenth", "quarterRest", "eighthRest"],
    goal: 14,
    speed: 88,
    spawnMs: 1240,
    chip: "5단계",
    sub: "음표+쉼표",
    desc: "음표와 쉼표가 섞여서 내려와요. 모양이 닮은 4분쉼표·4분음표를 잘 구분해요!"
  },
  {
    stage: 6,
    tier: "advanced",
    pool: ["dottedHalf", "dottedQuarter", "half", "quarter", "eighth"],
    goal: 14,
    speed: 96,
    spawnMs: 1180,
    chip: "6단계",
    sub: "점4분·점2분",
    desc: "점이 붙은 음표가 등장! 점4분음표(1½박)와 점2분음표(3박)를 구분해 골라요."
  },
  {
    stage: 7,
    tier: "advanced",
    pool: ["eighth", "sixteenth", "eighthRest", "sixteenthRest", "quarterRest"],
    goal: 15,
    speed: 104,
    spawnMs: 1120,
    chip: "7단계",
    sub: "16분쉼표",
    desc: "왼쪽 꼬리 2개 16분쉼표까지! 8분·16분 음표와 쉼표를 빠르게 구분해요."
  },
  {
    stage: 8,
    tier: "advanced",
    pool: ["triplet", "tie", "quarter", "eighth", "dottedQuarter"],
    goal: 16,
    speed: 112,
    spawnMs: 1080,
    chip: "8단계",
    sub: "셋잇단·붙임줄",
    desc: "1박을 셋으로 나누는 셋잇단음표(3)와 두 음을 잇는 붙임줄까지! 16개 도전!"
  },
  {
    stage: 9,
    tier: "advanced",
    pool: ["wholeRest", "halfRest", "quarterRest", "eighthRest", "sixteenthRest", "whole"],
    goal: 16,
    speed: 116,
    spawnMs: 1140,
    chip: "9단계",
    sub: "복합 쉼표",
    desc: "온·2분·4분·8분·16분 쉼표가 총출동! 쉼표 모양을 눈으로 정확히 잡아내요."
  },
  {
    stage: 10,
    tier: "advanced",
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 14,
    speed: 112,
    spawnMs: 1340,
    chip: "10단계",
    sub: "박자 계산",
    desc: "두 기호를 더한 '총 박 수'를 계산해, 그 박자를 가진 무기를 골라 쏘는 관문!",
    quizPairs: [
      ["half", "quarter"],
      ["quarter", "eighth"],
      ["quarter", "quarter"],
      ["eighth", "eighth"],
      ["dottedQuarter", "eighth"],
      ["half", "half"],
      ["quarterRest", "half"],
      ["quarter", "quarterRest"],
      ["eighthRest", "eighth"]
    ],
    quizRate: 0.85
  },
  // 11–20단계: 테트리스 한계 돌파 코스
  {
    stage: 11,
    tier: "tetris",
    pool: ["whole", "half", "quarter", "eighth", "sixteenth", "sixteenthRest"],
    goal: 16,
    speed: 126,
    spawnMs: 1020,
    chip: "11단계",
    sub: "하이퍼 혼합",
    desc: "⚡ 테트리스 구간 진입! 속도가 부쩍 빨라진 음표·16분쉼표 혼합전 16개!"
  },
  {
    stage: 12,
    tier: "tetris",
    pool: ["dottedHalf", "dottedQuarter", "half", "quarter", "eighth", "sixteenth"],
    goal: 16,
    speed: 134,
    spawnMs: 980,
    chip: "12단계",
    sub: "점음표 고속",
    desc: "점2분·점4분음표와 16분음표가 폭포처럼 내려와요! 16개 연속 격파!"
  },
  {
    stage: 13,
    tier: "tetris",
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 16,
    speed: 130,
    spawnMs: 1160,
    chip: "13단계",
    sub: "16분 계산",
    desc: "16분음표가 섞인 박자 계산 고속전! 16분×2=½박, 16분×2+8분=1박을 암산해요!",
    quizPairs: [
      ["sixteenth", "sixteenth"],
      ["eighth", "eighth"],
      ["quarter", "eighth"],
      ["dottedQuarter", "eighth"],
      ["half", "quarter"],
      ["half", "half"],
      ["quarterRest", "half"],
      ["sixteenth", "sixteenth", "eighth"]
    ],
    quizRate: 0.9
  },
  {
    stage: 14,
    tier: "tetris",
    forceHiddenLabel: true,
    pool: ["half", "dottedQuarter", "quarter", "eighth", "sixteenth", "sixteenthRest"],
    goal: 18,
    speed: 144,
    spawnMs: 920,
    chip: "14단계",
    sub: "노라벨 암기",
    desc: "🙈 이름·박자 라벨이 숨겨져요! 기호 모양만 보고 순식간에 맞혀보세요."
  },
  {
    stage: 15,
    tier: "tetris",
    swayScale: 2.0,
    bossEvery: 5,
    pool: ["triplet", "tie", "dottedQuarter", "sixteenth", "eighthRest", "sixteenthRest"],
    goal: 18,
    speed: 156,
    spawnMs: 860,
    chip: "15단계",
    sub: "지그재그 폭풍",
    desc: "기호들이 크게 좌우로 흔들리고 5마리마다 큰 보스가 등장해요! 18개 도전!"
  },
  {
    stage: 16,
    tier: "tetris",
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 18,
    speed: 146,
    spawnMs: 1080,
    chip: "16단계",
    sub: "3항 암산",
    desc: "기호 3개를 한꺼번에 더하는 초고속 암산 우주전! 총 박 수를 빠르게 찾아요!",
    quizPairs: [
      ["sixteenth", "sixteenth", "eighth"],
      ["eighth", "eighth", "eighth"],
      ["quarter", "eighth", "eighth"],
      ["quarter", "quarter", "quarter"],
      ["half", "quarter", "quarter"],
      ["dottedQuarter", "eighth", "quarter"],
      ["eighthRest", "eighth", "quarter"],
      ["sixteenth", "sixteenth", "quarterRest"]
    ],
    quizRate: 0.92
  },
  {
    stage: 17,
    tier: "tetris",
    forceHiddenLabel: true,
    swayScale: 2.2,
    bossEvery: 4,
    pool: ["whole", "dottedQuarter", "quarter", "eighth", "sixteenth", "sixteenthRest"],
    goal: 20,
    speed: 174,
    spawnMs: 790,
    chip: "17단계",
    sub: "블라인드 마하",
    desc: "🙈 라벨 숨김 + 지그재그 + 4마리마다 보스! 마하 속도로 20개 격파!"
  },
  {
    stage: 18,
    tier: "legend",
    swayScale: 1.8,
    bossEvery: 4,
    bossHp: 3,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 20,
    speed: 168,
    spawnMs: 940,
    chip: "18단계",
    sub: "보스 계산 러시",
    desc: "🔥 체력 3 보스가 2~3항 박자 암산을 들고 내려와요! 전설의 계산 러시!" ,
    quizPairs: [
      ["sixteenth", "sixteenth"],
      ["eighth", "eighth"],
      ["quarter", "eighth"],
      ["dottedQuarter", "eighth"],
      ["half", "quarter"],
      ["half", "half"],
      ["quarterRest", "half"],
      ["sixteenth", "sixteenth", "eighth"],
      ["eighth", "eighth", "eighth"],
      ["quarter", "eighth", "eighth"],
      ["quarter", "quarter", "quarter"],
      ["half", "quarter", "quarter"],
      ["dottedQuarter", "eighth", "quarter"],
      ["eighthRest", "eighth", "quarter"],
      ["sixteenth", "sixteenth", "quarterRest"]
    ],
    quizRate: 0.9
  },
  {
    stage: 19,
    tier: "legend",
    forceHiddenLabel: true,
    swayScale: 2.4,
    bossEvery: 4,
    bossHp: 3,
    pool: ["dottedHalf", "dottedQuarter", "triplet", "tie", "sixteenth", "sixteenthRest"],
    goal: 22,
    speed: 196,
    spawnMs: 710,
    chip: "19단계",
    sub: "중력 폭주",
    desc: "🔥 테트리스 최고 레벨 직전! 노라벨·체력 3 보스·초고속 낙하 22개 생존전!"
  },
  {
    stage: 20,
    tier: "legend",
    forceHiddenLabel: true,
    swayScale: 2.6,
    bossEvery: 3,
    bossHp: 3,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 25,
    speed: 220,
    spawnMs: 640,
    chip: "20단계",
    sub: "👑 갓모드",
    desc: "👑 영원히 못 깰 것 같은 최후의 관문! 노라벨+2~3항 암산+체력 3 보스+220 스피드 25개!",
    quizPairs: [
      ["sixteenth", "sixteenth"],
      ["eighth", "eighth"],
      ["quarter", "eighth"],
      ["dottedQuarter", "eighth"],
      ["half", "quarter"],
      ["half", "half"],
      ["sixteenth", "sixteenth", "eighth"],
      ["eighth", "eighth", "eighth"],
      ["quarter", "eighth", "eighth"],
      ["quarter", "quarter", "quarter"],
      ["half", "quarter", "quarter"],
      ["dottedQuarter", "eighth", "quarter"],
      ["eighthRest", "eighth", "quarter"],
      ["sixteenth", "sixteenth", "quarterRest"]
    ],
    quizRate: 0.65
  },
  // 21–30단계: 신화·무한 초월 우주전
  {
    stage: 21,
    tier: "mythic",
    swayScale: 2.2,
    bossEvery: 4,
    bossHp: 3,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth", "sixteenth"],
    goal: 22,
    speed: 224,
    spawnMs: 660,
    chip: "21단계",
    sub: "신화 전초전",
    desc: "🌌 신화 구간 진입! 7종 음표가 거세게 흔들리며 22마리 쏟아져요!"
  },
  {
    stage: 22,
    tier: "mythic",
    forceHiddenLabel: true,
    swayScale: 2.3,
    bossEvery: 4,
    bossHp: 3,
    pool: ["wholeRest", "halfRest", "quarterRest", "eighthRest", "sixteenthRest", "eighth", "sixteenth"],
    goal: 22,
    speed: 230,
    spawnMs: 650,
    chip: "22단계",
    sub: "쉼표 극한",
    desc: "🙈 노라벨 쉼표 5종 + 8·16분음표 극한 구분전! 22개 도전!"
  },
  {
    stage: 23,
    tier: "mythic",
    swayScale: 1.9,
    bossEvery: 4,
    bossHp: 3,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 22,
    speed: 205,
    spawnMs: 820,
    chip: "23단계",
    sub: "4항 암산",
    desc: "기호 4개를 한꺼번에 더하는 2×2 초고속 암산 우주전! 총 박 수를 찾아요!",
    quizPairs: QUIZ_4_NOTES,
    quizRate: 0.9
  },
  {
    stage: 24,
    tier: "mythic",
    forceHiddenLabel: true,
    swayScale: 2.5,
    bossEvery: 4,
    bossHp: 3,
    speedAccel: 0.012,
    pool: ["whole", "dottedHalf", "dottedQuarter", "quarter", "eighth", "sixteenth", "triplet", "tie"],
    goal: 24,
    speed: 234,
    spawnMs: 620,
    chip: "24단계",
    sub: "노라벨 폭주",
    desc: "🙈 맞힐수록 점점 빨라지는 가속 폭주! 8종 음표 24개 생존전!"
  },
  {
    stage: 25,
    tier: "mythic",
    swayScale: 2.1,
    bossEvery: 4,
    bossHp: 3,
    speedAccel: 0.01,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 24,
    speed: 215,
    spawnMs: 780,
    chip: "25단계",
    sub: "쉼표4항암산",
    desc: "음표와 쉼표가 섞인 4항 박자 암산 가속전! 끝까지 침착하게!",
    quizPairs: QUIZ_4_MIXED,
    quizRate: 0.92
  },
  {
    stage: 26,
    tier: "mythic",
    forceHiddenLabel: true,
    swayScale: 2.9,
    bossEvery: 3,
    bossHp: 3,
    speedAccel: 0.014,
    pool: ["dottedQuarter", "quarter", "eighth", "sixteenth", "eighthRest", "sixteenthRest", "triplet"],
    goal: 25,
    speed: 244,
    spawnMs: 590,
    chip: "26단계",
    sub: "하이퍼 지그",
    desc: "🙈 극한의 좌우 지그재그(2.9배) + 노라벨 + 가속 25개 격파!"
  },
  {
    stage: 27,
    tier: "mythic",
    swayScale: 2.6,
    bossEvery: 3,
    bossHp: 4,
    speedAccel: 0.014,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth", "sixteenth", "sixteenthRest"],
    goal: 26,
    speed: 248,
    spawnMs: 580,
    chip: "27단계",
    sub: "HP4 거대보스",
    desc: "💥 체력 4 거대 보스가 3마리마다 등장! 8종 혼합 26개 격파!"
  },
  {
    stage: 28,
    tier: "infinity",
    forceHiddenLabel: true,
    swayScale: 2.5,
    bossEvery: 3,
    bossHp: 4,
    speedAccel: 0.014,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 26,
    speed: 232,
    spawnMs: 700,
    chip: "28단계",
    sub: "암흑4항암산",
    desc: "🔥 노라벨 + HP4 보스 + 가속 4항 음표·쉼표 암산 26개!",
    quizPairs: [...QUIZ_4_NOTES, ...QUIZ_4_MIXED],
    quizRate: 0.85
  },
  {
    stage: 29,
    tier: "infinity",
    forceHiddenLabel: true,
    swayScale: 3.0,
    bossEvery: 3,
    bossHp: 4,
    speedAccel: 0.016,
    pool: ["dottedHalf", "dottedQuarter", "triplet", "tie", "sixteenth", "quarterRest", "eighthRest", "sixteenthRest"],
    goal: 28,
    speed: 262,
    spawnMs: 540,
    chip: "29단계",
    sub: "초신성 광속",
    desc: "🔥 지그재그 3.0배 + 노라벨 + HP4 보스 + 초고속 가속 28개!"
  },
  {
    stage: 30,
    tier: "infinity",
    forceHiddenLabel: true,
    swayScale: 3.1,
    bossEvery: 3,
    bossHp: 4,
    speedAccel: 0.018,
    pool: ["whole", "dottedHalf", "half", "dottedQuarter", "quarter", "eighth"],
    goal: 30,
    speed: 270,
    spawnMs: 520,
    chip: "30단계",
    sub: "🌌 무한신화",
    desc: "🌌 최종 신화 관문! 노라벨+4항 암산+HP4 보스+270 광속 가속 30개!",
    quizPairs: [...QUIZ_4_NOTES, ...QUIZ_4_MIXED],
    quizRate: 0.75
  }
];
