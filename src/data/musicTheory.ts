import type {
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
  { after: 0, freq: 277.18, midi: 61, name: "도#" },
  { after: 1, freq: 311.13, midi: 63, name: "레#" },
  { after: 3, freq: 369.99, midi: 66, name: "파#" },
  { after: 4, freq: 415.3, midi: 68, name: "솔#" },
  { after: 5, freq: 466.16, midi: 70, name: "라#" }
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

function mkNote(step: number, octave: number, clef: Clef): StaffNote {
  const semis = [0, 2, 4, 5, 7, 9, 11][step];
  return {
    name: NOTE_NAMES[step],
    step,
    octave,
    clef,
    dia: step + octave * 7,
    midi: 12 * (octave + 1) + semis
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

export const MOLE_LEVELS: MoleLevel[] = [
  { level: 1, badge: "높은음", desc: "도 · 레 · 미", pool: noteRange("treble", 0, 4, 3), moles: 3, showMs: 2800, goal: 8 },
  { level: 2, badge: "높은음", desc: "도 ~ 파", pool: noteRange("treble", 0, 4, 4), moles: 3, showMs: 2600, goal: 8 },
  { level: 3, badge: "높은음", desc: "도 ~ 솔", pool: noteRange("treble", 0, 4, 5), moles: 4, showMs: 2450, goal: 10 },
  { level: 4, badge: "높은음", desc: "도 ~ 라", pool: noteRange("treble", 0, 4, 6), moles: 4, showMs: 2300, goal: 10 },
  { level: 5, badge: "높은음", desc: "도 ~ 시", pool: noteRange("treble", 0, 4, 7), moles: 5, showMs: 2150, goal: 10 },
  {
    level: 6,
    badge: "높은음+",
    desc: "높은음 도 ~ 높은 미",
    pool: noteRange("treble", 0, 4, 10),
    moles: 5,
    showMs: 2050,
    goal: 12
  },
  { level: 7, badge: "낮은음", desc: "낮은음자리표 도 · 레 · 미", pool: noteRange("bass", 0, 3, 3), moles: 4, showMs: 2450, goal: 10 },
  { level: 8, badge: "낮은음", desc: "낮은음자리표 도 ~ 솔", pool: noteRange("bass", 0, 3, 5), moles: 5, showMs: 2250, goal: 10 },
  { level: 9, badge: "낮은음", desc: "낮은음자리표 도 ~ 시", pool: noteRange("bass", 0, 3, 7), moles: 6, showMs: 2050, goal: 12 },
  { level: 10, badge: "낮은음", desc: "낮은음자리표 도 ~ 높은 도", pool: noteRange("bass", 0, 3, 8), moles: 6, showMs: 1900, goal: 12 },
  {
    level: 11,
    badge: "낮은음+",
    desc: "낮은음 낮은 솔 ~ 가온 도",
    pool: noteRange("bass", 4, 2, 11),
    moles: 7,
    showMs: 1750,
    goal: 14
  },
  {
    level: 12,
    badge: "마스터",
    desc: "높은음 + 낮은음 종합!",
    pool: [...noteRange("treble", 0, 4, 8), ...noteRange("bass", 0, 3, 8)],
    moles: 7,
    showMs: 1800,
    goal: 15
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

export const SHOOT_STAGES: ShootStage[] = [
  {
    stage: 1,
    pool: ["whole", "half", "quarter"],
    goal: 10,
    speed: 58,
    spawnMs: 1500,
    chip: "1단계",
    sub: "온 · 2분 · 4분음표",
    desc: "온음표, 2분음표, 4분음표가 내려와요. 같은 음표를 골라 10개를 맞혀보세요!"
  },
  {
    stage: 2,
    pool: ["whole", "dottedHalf", "half", "quarter", "eighth"],
    goal: 12,
    speed: 74,
    spawnMs: 1340,
    chip: "2단계",
    sub: "점2분 · 8분음표 추가",
    desc: "점2분음표(3박)와 깃발 1개 달린 8분음표가 새로 나와요. 12개 도전!"
  },
  {
    stage: 3,
    pool: ["whole", "half", "quarter", "eighth", "sixteenth"],
    goal: 14,
    speed: 92,
    spawnMs: 1180,
    chip: "3단계",
    sub: "16분음표 · 빠르게",
    desc: "깃발 2개 달린 16분음표까지 등장! 우주선 속도가 빨라져요. 14개 도전!"
  },
  {
    stage: 4,
    pool: ["wholeRest", "halfRest", "quarterRest", "eighthRest"],
    goal: 12,
    speed: 72,
    spawnMs: 1380,
    chip: "4단계",
    sub: "쉼표 우주전 ★",
    desc: "온쉼표(줄 아래), 2분쉼표(줄 위), 4분쉼표, 8분쉼표! 같은 쉼표를 골라 12개 맞히기!"
  }
];
