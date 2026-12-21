import type { Clef, StaffNote } from "../types/music";
import { mkNote } from "./musicTheory";

export interface IntervalQuestion {
  kind: "interval";
  notes: [StaffNote, StaffNote];
  answer: string;
  choices: string[];
  explain: string;
}

export interface ChordQuestion {
  kind: "chord";
  notes: StaffNote[];
  answer: string;
  choices: string[];
  explain: string;
  moodLabel: string;
}

export interface KeySigQuestion {
  kind: "keysig";
  clef: Clef;
  keySig: { type: "sharp" | "flat"; count: number };
  tonicMidis: number[];
  answer: string;
  choices: string[];
  explain: string;
}

export interface SymbolQuestion {
  kind: "symbols";
  symbolText: string;
  category: "셈여림" | "빠르기" | "연주법";
  demoKind: "pp" | "p" | "mp" | "mf" | "f" | "ff" | "cresc" | "dim" | "allegro" | "andante" | "adagio" | "moderato" | "staccato" | "legato" | "fermata" | "rit";
  answer: string;
  choices: string[];
  explain: string;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

const INTERVAL_NAMES: Record<number, { label: string; tip: string }> = {
  2: { label: "2도", tip: "바로 옆 계단! 줄↔칸 한 칸 차이예요." },
  3: { label: "3도", tip: "한 칸 건너뛰기! 줄→줄 또는 칸→칸이에요." },
  4: { label: "4도", tip: "아래·위 포함 네 계단(예: 도~파) 차이예요." },
  5: { label: "5도", tip: "다섯 계단(예: 도~솔)! 손가락 1번~5번 폭이에요." },
  6: { label: "6도", tip: "여섯 계단(예: 도~라) 차이의 넓은 간격이에요." },
  7: { label: "7도", tip: "옥타브보다 딱 한 계단 좁은 간격이에요." },
  8: { label: "8도 (옥타브)", tip: "같은 계이름이 한 옥타브 높게 울려요!" }
};

export function buildIntervalQuestions(tier: "basic" | "advanced"): IntervalQuestion[] {
  const allowed = tier === "basic" ? [2, 3, 4, 5, 8] : [2, 3, 4, 5, 6, 7, 8];
  const qs: IntervalQuestion[] = [];

  for (let i = 0; i < 10; i++) {
    const degree = allowed[Math.floor(Math.random() * allowed.length)];
    const maxStartOffset = Math.max(0, 9 - degree); // keep within C4..E5
    const startOffset = Math.floor(Math.random() * (maxStartOffset + 1));
    const s1 = startOffset % 7;
    const o1 = 4 + Math.floor(startOffset / 7);
    const endOffset = startOffset + (degree - 1);
    const s2 = endOffset % 7;
    const o2 = 4 + Math.floor(endOffset / 7);

    const n1 = mkNote(s1, o1, "treble");
    const n2 = mkNote(s2, o2, "treble");
    const info = INTERVAL_NAMES[degree];
    const distractors = shuffle(
      Object.entries(INTERVAL_NAMES)
        .filter(([k]) => Number(k) !== degree && (tier === "advanced" || allowed.includes(Number(k))))
        .map(([, v]) => v.label)
    ).slice(0, 3);

    qs.push({
      kind: "interval",
      notes: [n1, n2],
      answer: info.label,
      choices: shuffle([info.label, ...distractors]),
      explain: `${n1.name} → ${n2.name}: ${info.label}! ${info.tip}`
    });
  }
  return qs;
}

const CHORD_BASIC_DEFS: Array<{
  name: string;
  mood: string;
  notes: StaffNote[];
  tip: string;
}> = [
  {
    name: "장화음 (밝은 느낌)",
    mood: "☀️ 밝고 씩씩해요",
    notes: [mkNote(0, 4, "treble"), mkNote(2, 4, "treble"), mkNote(4, 4, "treble")],
    tip: "도·미·솔(C) 장화음! 햇살처럼 밝고 튼튼하게 들려요."
  },
  {
    name: "장화음 (밝은 느낌)",
    mood: "☀️ 밝고 씩씩해요",
    notes: [mkNote(3, 4, "treble"), mkNote(5, 4, "treble"), mkNote(0, 5, "treble")],
    tip: "파·라·도(F) 장화음! 맑고 시원한 느낌이에요."
  },
  {
    name: "장화음 (밝은 느낌)",
    mood: "☀️ 밝고 씩씩해요",
    notes: [mkNote(4, 4, "treble"), mkNote(6, 4, "treble"), mkNote(1, 5, "treble")],
    tip: "솔·시·레(G) 장화음! 기운차고 환하게 울려요."
  },
  {
    name: "단화음 (차분·슬픈 느낌)",
    mood: "🌙 차분하고 서정적이에요",
    notes: [mkNote(5, 4, "treble"), mkNote(0, 5, "treble"), mkNote(2, 5, "treble")],
    tip: "라·도·미(Am) 단화음! 가운데 음이 조금 낮아 차분해요."
  },
  {
    name: "단화음 (차분·슬픈 느낌)",
    mood: "🌙 차분하고 서정적이에요",
    notes: [mkNote(1, 4, "treble"), mkNote(3, 4, "treble"), mkNote(5, 4, "treble")],
    tip: "레·파·라(Dm) 단화음! 부드럽고 애잔하게 들려요."
  },
  {
    name: "단화음 (차분·슬픈 느낌)",
    mood: "🌙 차분하고 서정적이에요",
    notes: [mkNote(2, 4, "treble"), mkNote(4, 4, "treble"), mkNote(6, 4, "treble")],
    tip: "미·솔·시(Em) 단화음! 깊은 밤처럼 잔잔해요."
  },
  {
    name: "감화음 (긴장·깜짝 느낌)",
    mood: "⚡ 조마조마 긴장돼요",
    notes: [mkNote(6, 3, "treble"), mkNote(1, 4, "treble"), mkNote(3, 4, "treble")],
    tip: "시·레·파(Bdim) 감화음! 음들이 좁게 모여 긴장감이 느껴져요."
  },
  {
    name: "감화음 (긴장·깜짝 느낌)",
    mood: "⚡ 조마조마 긴장돼요",
    notes: [mkNote(3, 4, "treble", "sharp"), mkNote(5, 4, "treble"), mkNote(0, 5, "treble")],
    tip: "파♯·라·도(F♯dim) 감화음! 다음 화음으로 풀리고 싶어하는 소리예요."
  }
];

const CHORD_ADV_DEFS = [
  {
    answer: "C (도장화음)",
    notes: [mkNote(0, 4, "treble"), mkNote(2, 4, "treble"), mkNote(4, 4, "treble")],
    tip: "도·미·솔 = C 코드! 모든 곡의 기준이 되는 으뜸화음이에요."
  },
  {
    answer: "F (파장화음)",
    notes: [mkNote(3, 4, "treble"), mkNote(5, 4, "treble"), mkNote(0, 5, "treble")],
    tip: "파·라·도 = F 코드! 따뜻하게 넓어지는 버금딸림화음이에요."
  },
  {
    answer: "G (솔장화음)",
    notes: [mkNote(4, 4, "treble"), mkNote(6, 4, "treble"), mkNote(1, 5, "treble")],
    tip: "솔·시·레 = G 코드! 다시 C(도)로 돌아가고 싶은 딸림화음이에요."
  },
  {
    answer: "Am (라단화음)",
    notes: [mkNote(5, 4, "treble"), mkNote(0, 5, "treble"), mkNote(2, 5, "treble")],
    tip: "라·도·미 = Am 코드! 다장조와 친구인 차분한 단화음이에요."
  },
  {
    answer: "Dm (레단화음)",
    notes: [mkNote(1, 4, "treble"), mkNote(3, 4, "treble"), mkNote(5, 4, "treble")],
    tip: "레·파·라 = Dm 코드! 발라드에서 많이 쓰이는 예쁜 단화음이에요."
  },
  {
    answer: "Em (미단화음)",
    notes: [mkNote(2, 4, "treble"), mkNote(4, 4, "treble"), mkNote(6, 4, "treble")],
    tip: "미·솔·시 = Em 코드! 맑고 잔잔한 느낌의 단화음이에요."
  }
];

export function buildChordQuestions(tier: "basic" | "advanced"): ChordQuestion[] {
  const qs: ChordQuestion[] = [];
  if (tier === "basic") {
    const basicChoices = [
      "장화음 (밝은 느낌)",
      "단화음 (차분·슬픈 느낌)",
      "감화음 (긴장·깜짝 느낌)"
    ];
    for (let i = 0; i < 10; i++) {
      const def = CHORD_BASIC_DEFS[Math.floor(Math.random() * CHORD_BASIC_DEFS.length)];
      qs.push({
        kind: "chord",
        notes: def.notes,
        answer: def.name,
        choices: basicChoices,
        explain: def.tip,
        moodLabel: def.mood
      });
    }
  } else {
    const allNames = CHORD_ADV_DEFS.map((d) => d.answer);
    for (let i = 0; i < 10; i++) {
      const def = CHORD_ADV_DEFS[Math.floor(Math.random() * CHORD_ADV_DEFS.length)];
      const others = shuffle(allNames.filter((n) => n !== def.answer)).slice(0, 3);
      qs.push({
        kind: "chord",
        notes: def.notes,
        answer: def.answer,
        choices: shuffle([def.answer, ...others]),
        explain: def.tip,
        moodLabel: def.answer.includes("m") ? "🌙 단화음" : "☀️ 장화음"
      });
    }
  }
  return qs;
}

const KEY_SIG_DEFS: Array<{
  answer: string;
  keySig: { type: "sharp" | "flat"; count: number };
  tonicMidis: number[];
  tip: string;
}> = [
  {
    answer: "다장조 (C장조)",
    keySig: { type: "sharp", count: 0 },
    tonicMidis: [60, 64, 67],
    tip: "♯도 ♭도 없는 깨끗한 악보! 흰 건반 '도'부터 시작해요."
  },
  {
    answer: "사장조 (G장조)",
    keySig: { type: "sharp", count: 1 },
    tonicMidis: [67, 71, 74],
    tip: "♯ 1개(파♯)! 마지막 ♯ 바로 위 한 계단 = 솔(G)!"
  },
  {
    answer: "라장조 (D장조)",
    keySig: { type: "sharp", count: 2 },
    tonicMidis: [62, 66, 69],
    tip: "♯ 2개(파·도♯)! 마지막 도♯ 바로 위 = 레(D)!"
  },
  {
    answer: "가장조 (A장조)",
    keySig: { type: "sharp", count: 3 },
    tonicMidis: [69, 73, 76],
    tip: "♯ 3개(파·도·솔♯)! 마지막 솔♯ 바로 위 = 라(A)!"
  },
  {
    answer: "마장조 (E장조)",
    keySig: { type: "sharp", count: 4 },
    tonicMidis: [64, 68, 71],
    tip: "♯ 4개(파·도·솔·레♯)! 마지막 레♯ 바로 위 = 미(E)!"
  },
  {
    answer: "바장조 (F장조)",
    keySig: { type: "flat", count: 1 },
    tonicMidis: [65, 69, 72],
    tip: "♭ 1개(시♭)! 시♭ 하나만 기억하면 바장조(F)!"
  },
  {
    answer: "내림나장조 (B♭장조)",
    keySig: { type: "flat", count: 2 },
    tonicMidis: [70, 74, 77],
    tip: "♭ 2개(시·미♭)! 뒤에서 두 번째 ♭ = 시♭(B♭)!"
  },
  {
    answer: "내림마장조 (E♭장조)",
    keySig: { type: "flat", count: 3 },
    tonicMidis: [63, 67, 70],
    tip: "♭ 3개(시·미·라♭)! 뒤에서 두 번째 ♭ = 미♭(E♭)!"
  },
  {
    answer: "내림가장조 (A♭장조)",
    keySig: { type: "flat", count: 4 },
    tonicMidis: [68, 72, 75],
    tip: "♭ 4개(시·미·라·레♭)! 뒤에서 두 번째 ♭ = 라♭(A♭)!"
  }
];

export function buildKeySigQuestions(): KeySigQuestion[] {
  const allNames = KEY_SIG_DEFS.map((k) => k.answer);
  const qs: KeySigQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const def = KEY_SIG_DEFS[Math.floor(Math.random() * KEY_SIG_DEFS.length)];
    const others = shuffle(allNames.filter((n) => n !== def.answer)).slice(0, 3);
    qs.push({
      kind: "keysig",
      clef: "treble",
      keySig: def.keySig,
      tonicMidis: def.tonicMidis,
      answer: def.answer,
      choices: shuffle([def.answer, ...others]),
      explain: def.tip
    });
  }
  return qs;
}

const SYMBOL_DEFS: Array<{
  symbolText: string;
  category: "셈여림" | "빠르기" | "연주법";
  demoKind: SymbolQuestion["demoKind"];
  answer: string;
  explain: string;
}> = [
  { symbolText: "pp", category: "셈여림", demoKind: "pp", answer: "매우 여리게", explain: "피아니시모(pp) — 속삭이듯 아주 작게 연주해요." },
  { symbolText: "p", category: "셈여림", demoKind: "p", answer: "여리게", explain: "피아노(p) — 부드럽고 작게 연주해요." },
  { symbolText: "mp", category: "셈여림", demoKind: "mp", answer: "조금 여리게", explain: "메조피아노(mp) — p보다 조금 더 또렷하게!" },
  { symbolText: "mf", category: "셈여림", demoKind: "mf", answer: "조금 세게", explain: "메조포르테(mf) — 편안하고 보통보다 조금 힘 있게!" },
  { symbolText: "f", category: "셈여림", demoKind: "f", answer: "세게", explain: "포르테(f) — 씩씩하고 크게 울려요." },
  { symbolText: "ff", category: "셈여림", demoKind: "ff", answer: "매우 세게", explain: "포르티시모(ff) — 힘차고 웅장하게!" },
  { symbolText: "cresc. (<)", category: "셈여림", demoKind: "cresc", answer: "점점 세게", explain: "크레센도 — 소리가 점점 커지도록 연주해요." },
  { symbolText: "dim. (>)", category: "셈여림", demoKind: "dim", answer: "점점 여리게", explain: "디미누엔도 — 소리가 점점 작아지며 사라져요." },
  { symbolText: "Allegro", category: "빠르기", demoKind: "allegro", answer: "빠르게", explain: "알레그로 — 경쾌하고 빠른 속도로 연주해요." },
  { symbolText: "Moderato", category: "빠르기", demoKind: "moderato", answer: "보통 빠르게", explain: "모데라토 — 너무 빠르지도 느리지도 않은 보통 속도!" },
  { symbolText: "Andante", category: "빠르기", demoKind: "andante", answer: "느리게 (걸음걸이)", explain: "안단테 — 천천히 산책하듯 걷는 속도로!" },
  { symbolText: "Adagio", category: "빠르기", demoKind: "adagio", answer: "매우 느리게", explain: "아다지오 — 고요하고 차분하게 아주 천천히!" },
  { symbolText: "staccato (·)", category: "연주법", demoKind: "staccato", answer: "짧게 끊어서", explain: "스타카토 — 음표 위·아래 점! 톡톡 튀듯 짧게 떼어요." },
  { symbolText: "legato (⌒)", category: "연주법", demoKind: "legato", answer: "부드럽게 이어서", explain: "레가토 — 이음줄처럼 물 흐르듯 매끄럽게 연결해요." },
  { symbolText: "𝄐 (fermata)", category: "연주법", demoKind: "fermata", answer: "늘임표 (길게 유지)", explain: "페르마타 — 원래 박자보다 2배쯤 넉넉히 늘려줘요." },
  { symbolText: "rit.", category: "연주법", demoKind: "rit", answer: "점점 느리게", explain: "리타르단도 — 곡의 끝을 멋지게 점점 천천히!" }
];

export function buildSymbolQuestions(): SymbolQuestion[] {
  const qs: SymbolQuestion[] = [];
  const pool = shuffle(SYMBOL_DEFS).slice(0, 10);
  for (const item of pool) {
    const sameCat = SYMBOL_DEFS.filter((d) => d.category === item.category && d.answer !== item.answer);
    const othersPool = sameCat.length >= 3 ? sameCat : SYMBOL_DEFS.filter((d) => d.answer !== item.answer);
    const distractors = shuffle(othersPool)
      .slice(0, 3)
      .map((d) => d.answer);
    qs.push({
      kind: "symbols",
      symbolText: item.symbolText,
      category: item.category,
      demoKind: item.demoKind,
      answer: item.answer,
      choices: shuffle([item.answer, ...distractors]),
      explain: item.explain
    });
  }
  return qs;
}
