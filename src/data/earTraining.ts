import type { EarSkill, EarStageStat, EarTrack } from "../types/music";

/**
 * 소리 듣기(청음) 코너의 두 트랙 설계.
 *  - 단음(선율) 트랙: 1음 → 2음 → 3음 → 4음으로 들리는 음의 개수를 늘려 간다.
 *  - 화음(화성) 트랙: 2성부 음정 → 3성부 3화음 → 4성부 7화음으로 화음의 두께를 늘려 간다.
 * 판정은 '구성음(pitch class)' 기준이라, 한 옥타브 안 어느 건반을 눌러도 같은 음이면 정답이다.
 */

export const EAR_KB_LOW = 60; // 가온 도(C4)
export const EAR_KB_HIGH = 72; // 높은 도(C5)

export const PITCH_CLASS_NAMES = [
  "도",
  "도♯",
  "레",
  "레♯",
  "미",
  "파",
  "파♯",
  "솔",
  "솔♯",
  "라",
  "라♯",
  "시"
] as const;

/** 건반 이름: 같은 계이름이라도 한 옥타브 위는 '높은 도'처럼 읽어 준다. */
export function midiLabel(midi: number): string {
  const name = PITCH_CLASS_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  if (octave >= 5) return `높은 ${name}`;
  if (octave <= 3) return `낮은 ${name}`;
  return name;
}

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

export function chordNoteNames(midis: number[]): string {
  return midis.map((m) => PITCH_CLASS_NAMES[pitchClass(m)]).join("·");
}

export interface MelodyStageDef {
  id: string;
  track: "melody";
  label: string;
  sub: string;
  noteCount: number;
  /** 문제로 낼 수 있는 음(미디) 목록 */
  pool: number[];
  /** 선율 도약 한도(계이름 칸 수) */
  maxStep: number;
  desc: string;
  weight: number;
  tip: string;
}

const DIATONIC = [60, 62, 64, 65, 67, 69, 71, 72];
const CHROMATIC = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72];

export const EAR_MELODY_STAGES: MelodyStageDef[] = [
  {
    id: "m1",
    track: "melody",
    label: "1음 · 흰건반",
    sub: "한 음 찾기 (도~높은도)",
    noteCount: 1,
    pool: DIATONIC,
    maxStep: 0,
    weight: 1,
    desc: "한 음만 들려줘요. 들은 소리와 같은 흰건반을 눌러 보세요.",
    tip: "먼저 '기준음 도'를 듣고, 그 도에서 얼마나 높은지 생각해 보세요."
  },
  {
    id: "m2",
    track: "melody",
    label: "2음 · 검은건반",
    sub: "한 음 찾기 (도♯·레♯·파♯·솔♯·라♯ 포함)",
    noteCount: 1,
    pool: CHROMATIC,
    maxStep: 0,
    weight: 1.1,
    desc: "이번에는 검은 건반도 나와요. 한 음을 듣고 똑같은 건반을 찾아요.",
    tip: "검은 건반은 흰건반 사이에 살짝 끼어 있어요. 소리가 조금 더 '야릇'하게 들려요."
  },
  {
    id: "m3",
    track: "melody",
    label: "2음 선율",
    sub: "두 음을 순서대로 (순차 위주)",
    noteCount: 2,
    pool: DIATONIC,
    maxStep: 2,
    weight: 1.2,
    desc: "두 음이 차례로 들려요. 들은 순서 그대로 건반을 두 번 눌러요.",
    tip: "첫 음을 먼저 잡고, 두 번째 음이 위로 갔는지 아래로 갔는지 들어 보세요."
  },
  {
    id: "m4",
    track: "melody",
    label: "3음 선율",
    sub: "세 음을 순서대로 (도약 포함)",
    noteCount: 3,
    pool: DIATONIC,
    maxStep: 4,
    weight: 1.35,
    desc: "세 음 선율이에요. 중간에 건너뛰는 도약도 나와요!",
    tip: "도-미-솔처럼 세 칸씩 건너뛴 소리는 화음처럼 반짝여요."
  },
  {
    id: "m5",
    track: "melody",
    label: "4음 선율",
    sub: "네 음을 순서대로 (조성·도약)",
    noteCount: 4,
    pool: DIATONIC,
    maxStep: 6,
    weight: 1.5,
    desc: "네 음 선율! 도·미·솔처럼 조성의 뼈대와 큰 도약이 섞여 있어요.",
    tip: "네 음을 다 듣고 나서 마지막 음부터 거꾸로 흥얼거리면 더 잘 기억나요."
  }
];

export interface ChordSpec {
  id: string;
  name: string;
  short: string;
  midis: number[];
  tip: string;
}

export interface HarmonyStageDef {
  id: string;
  track: "harmony";
  label: string;
  sub: string;
  voices: number;
  chords: ChordSpec[];
  desc: string;
  hint: string;
  weight: number;
}

const H1_CHORDS: ChordSpec[] = [
  { id: "M3", name: "장3도 (도·미)", short: "장3도", midis: [60, 64], tip: "밝고 반짝이는 두 음, 4칸 반 차이예요." },
  { id: "m3", name: "단3도 (도·미♭)", short: "단3도", midis: [60, 63], tip: "장3도보다 살짝 좁고 포근한 소리예요." },
  { id: "P4", name: "완전4도 (도·파)", short: "완전4도", midis: [60, 65], tip: "'만세' 소리처럼 넓고 단단해요." },
  { id: "P5", name: "완전5도 (도·솔)", short: "완전5도", midis: [60, 67], tip: "가장 맑고 비어 있는 소리, 별빛 같아요." },
  { id: "M6", name: "장6도 (도·라)", short: "장6도", midis: [60, 69], tip: "완전5도보다 살짝 더 넓고 부드러워요." }
];

const H2_CHORDS: ChordSpec[] = [
  { id: "C", name: "장3화음 (도·미·솔)", short: "장3화음", midis: [60, 64, 67], tip: "으뜸 장3화음, 가장 밝고 씩씩해요." },
  { id: "Cm", name: "단3화음 (도·미♭·솔)", short: "단3화음", midis: [60, 63, 67], tip: "장3화음의 가운데 음을 반 칸 내리면 단3화음!" },
  { id: "F", name: "장3화음 (파·라·도)", short: "장3화음", midis: [65, 69, 72], tip: "파·라·도! 장3화음이에요." },
  { id: "Fm", name: "단3화음 (파·라♭·도)", short: "단3화음", midis: [65, 68, 72], tip: "라♭(솔♯)이 들어가면 단3화음이에요." },
  { id: "G", name: "장3화음 (솔·시·레)", short: "장3화음", midis: [62, 67, 71], tip: "솔·시·레! 딸림화음이에요." },
  { id: "Am", name: "단3화음 (라·도·미)", short: "단3화음", midis: [64, 69, 72], tip: "라·도·미, 조금 슬픈 단3화음이에요." },
  { id: "Dm", name: "단3화음 (레·파·라)", short: "단3화음", midis: [62, 65, 69], tip: "레·파·라! 단3화음이에요." }
];

const H3_CHORDS: ChordSpec[] = [
  { id: "Bdim", name: "감3화음 (시·레·파)", short: "감3화음", midis: [62, 65, 71], tip: "감3화음은 두 단3도를 쌓아요. 불안하고 긴장된 소리!" },
  { id: "Edim", name: "감3화음 (미·솔·시♭)", short: "감3화음", midis: [64, 67, 70], tip: "미·솔·시♭, 감3화음이에요." },
  { id: "F#dim", name: "감3화음 (파♯·라·도)", short: "감3화음", midis: [66, 69, 72], tip: "파♯·라·도, 감3화음이에요." },
  { id: "Caug", name: "증3화음 (도·미·솔♯)", short: "증3화음", midis: [60, 64, 68], tip: "증3화음은 두 장3도를 쌓아요. 둥둥 떠 있는 소리!" },
  { id: "Eaug", name: "증3화음 (미·솔♯·도)", short: "증3화음", midis: [64, 68, 72], tip: "미·솔♯·높은도, 증3화음이에요." }
];

const H4_CHORDS: ChordSpec[] = [
  { id: "Cmaj7", name: "장7화음 (도·미·솔·시)", short: "장7화음", midis: [60, 64, 67, 71], tip: "장3화음 + 시! 반짝이고 세련된 소리예요." },
  { id: "C7", name: "딸림7화음 (도·미·솔·시♭)", short: "딸림7화음", midis: [60, 64, 67, 70], tip: "시♭이 들어가면 딸림7화음, 다음 화음을 부르는 소리!" },
  { id: "Dm7", name: "단7화음 (레·파·라·도)", short: "단7화음", midis: [62, 65, 69, 72], tip: "레·파·라·도, 부드러운 단7화음이에요." },
  { id: "G7", name: "딸림7화음 (솔·시·레·파)", short: "딸림7화음", midis: [62, 65, 67, 71], tip: "솔·시·레·파! 도로 돌아가고 싶은 소리예요." },
  { id: "Am7", name: "단7화음 (라·도·미·솔)", short: "단7화음", midis: [64, 67, 69, 72], tip: "라·도·미·솔, 재즈 같은 단7화음이에요." },
  { id: "Bm7b5", name: "반감7화음 (시·레·파·라)", short: "반감7화음", midis: [62, 65, 69, 71], tip: "감3화음 + 라! 반감7화음이에요." },
  { id: "Bdim7", name: "감7화음 (시·레·파·라♭)", short: "감7화음", midis: [62, 65, 68, 71], tip: "단3도만 세 번 쌓은 감7화음, 아주 팽팽해요." }
];

export const EAR_HARMONY_STAGES: HarmonyStageDef[] = [
  {
    id: "h1",
    track: "harmony",
    label: "2성부 · 쉬운 음정",
    sub: "장3도·단3도·완전4도·완전5도·장6도",
    voices: 2,
    chords: H1_CHORDS,
    weight: 1.15,
    desc: "두 음이 동시에 울려요. 두 건반을 찾아 짚어 보세요.",
    hint: "장3도는 밝게, 단3도는 포근하게, 완전5도는 텅 빈 별빛처럼 들려요. (같은 음이 두 번 울리는 옥타브는 단음 트랙에서 익혀요)"
  },
  {
    id: "h2",
    track: "harmony",
    label: "3성부 · 3화음",
    sub: "장3화음·단3화음",
    voices: 3,
    chords: H2_CHORDS,
    weight: 1.3,
    desc: "세 음이 함께 울리는 3화음! 세 건반을 짚어요.",
    hint: "장3화음은 밝고 씩씩, 단3화음은 조금 슬프고 부드러워요."
  },
  {
    id: "h3",
    track: "harmony",
    label: "3성부 · 감3화음·증3화음",
    sub: "감3화음·증3화음 (긴장된 소리)",
    voices: 3,
    chords: H3_CHORDS,
    weight: 1.45,
    desc: "감3화음과 증3화음은 아주 팽팽하거나 둥둥 뜬 소리예요.",
    hint: "감3화음은 단3도 두 개(긴장), 증3화음은 장3도 두 개(붕 뜬 소리)!"
  },
  {
    id: "h4",
    track: "harmony",
    label: "4성부 · 7화음",
    sub: "딸림7·장7·단7·반감7·감7화음",
    voices: 4,
    chords: H4_CHORDS,
    weight: 1.6,
    desc: "네 음이 함께 울리는 7화음! 네 건반을 차분히 찾아요.",
    hint: "장7화음은 반짝, 딸림7화음은 '도로 가고 싶은' 느낌이에요."
  }
];

export const EAR_STAGES: Array<MelodyStageDef | HarmonyStageDef> = [
  ...EAR_MELODY_STAGES,
  ...EAR_HARMONY_STAGES
];

export function getEarStage(track: EarTrack, id: string): MelodyStageDef | HarmonyStageDef | null {
  const list: Array<MelodyStageDef | HarmonyStageDef> =
    track === "melody" ? EAR_MELODY_STAGES : EAR_HARMONY_STAGES;
  return list.find((s) => s.id === id) ?? list[0] ?? null;
}

export interface MelodyQuestion {
  kind: "melody";
  midis: number[];
}

export interface HarmonyQuestion {
  kind: "harmony";
  chord: ChordSpec;
}

export type EarQuestion = MelodyQuestion | HarmonyQuestion;

function randPick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** 선율 문제: 이전 문제와 똑같으면 한 번 다시 뽑는다. */
export function makeMelodyQuestion(def: MelodyStageDef, prev?: number[]): MelodyQuestion {
  for (let attempt = 0; attempt < 8; attempt++) {
    if (def.noteCount === 1) {
      const midi = randPick(def.pool);
      if (!prev || prev[0] !== midi) return { kind: "melody", midis: [midi] };
      continue;
    }
    const scale = DIATONIC;
    let idx = Math.floor(Math.random() * scale.length);
    const out: number[] = [scale[idx]];
    for (let i = 1; i < def.noteCount; i++) {
      const step = def.maxStep > 0 ? Math.max(1, Math.round(Math.random() * def.maxStep)) : 1;
      const dir = Math.random() < 0.5 ? -1 : 1;
      let next = idx + dir * step;
      if (next < 0) next = idx + step;
      if (next > scale.length - 1) next = idx - step;
      next = Math.max(0, Math.min(scale.length - 1, next));
      out.push(scale[next]);
      idx = next;
    }
    const same = prev && prev.length === out.length && prev.every((m, i) => m === out[i]);
    if (!same) return { kind: "melody", midis: out };
  }
  return { kind: "melody", midis: [randPick(def.pool)] };
}

/** 화음 문제: 직전 화음과 다른 화성을 고른다. */
export function makeHarmonyQuestion(def: HarmonyStageDef, prevId?: string): HarmonyQuestion {
  const candidates = def.chords.filter((c) => c.id !== prevId);
  const pool = candidates.length > 0 ? candidates : def.chords;
  return { kind: "harmony", chord: randPick(pool) };
}

export function emptyEarSkill(): EarSkill {
  return { melody: {}, harmony: {} };
}

export function emptyStageStat(): EarStageStat {
  return { rounds: 0, answered: 0, correct: 0, bestRound: 0, lastPlayed: 0 };
}

export interface EarSectionScore {
  key: string;
  label: string;
  track: EarTrack;
  /** 0~100 (시도한 문제가 없으면 0) */
  score: number;
  accuracyPct: number | null;
  answered: number;
  stageIds: string[];
}

export interface EarGrade {
  key: "none" | "d" | "c" | "b" | "a" | "s";
  label: string;
  emoji: string;
  comment: string;
}

export interface EarAbility {
  overall: number;
  grade: EarGrade;
  sections: EarSectionScore[];
  /** 도달한 단계 (멜로디·화음) */
  reach: { melody: string; harmony: string };
  strength: EarSectionScore | null;
  recommend: { text: string; track: EarTrack; stageId: string; label: string } | null;
  totalAnswered: number;
  totalCorrect: number;
  coveragePct: number;
}

const SECTION_GROUPS: Array<{
  key: string;
  label: string;
  track: EarTrack;
  stageIds: string[];
  nextStageId: string;
}> = [
  { key: "n1", label: "1음", track: "melody", stageIds: ["m1", "m2"], nextStageId: "m1" },
  { key: "n2", label: "2음 선율", track: "melody", stageIds: ["m3"], nextStageId: "m3" },
  { key: "n3", label: "3음 선율", track: "melody", stageIds: ["m4"], nextStageId: "m4" },
  { key: "n4", label: "4음 선율", track: "melody", stageIds: ["m5"], nextStageId: "m5" },
  { key: "h2v", label: "2성부 화음", track: "harmony", stageIds: ["h1"], nextStageId: "h1" },
  { key: "h3v", label: "3성부 화음", track: "harmony", stageIds: ["h2", "h3"], nextStageId: "h2" },
  { key: "h4v", label: "4성부 화음", track: "harmony", stageIds: ["h4"], nextStageId: "h4" }
];

function gradeFor(overall: number, totalAnswered: number): EarGrade {
  if (totalAnswered <= 0) {
    return {
      key: "none",
      label: "아직 기록 없음",
      emoji: "✨",
      comment: "한 판만 들어 봐도 귀의 힘이 측정돼요. 1음부터 시작해 볼까요?"
    };
  }
  if (overall >= 90) {
    return { key: "s", label: "청음 마에스트로", emoji: "🏆", comment: "거의 다 맞히는 절대음감급 귀이에요!" };
  }
  if (overall >= 80) {
    return { key: "a", label: "황금 귀", emoji: "🌟", comment: "높은 단계의 화음도 잘 듣고 있어요." };
  }
  if (overall >= 65) {
    return { key: "b", label: "튼튼한 귀", emoji: "🎧", comment: "기본기를 잘 다지고 있어요. 조금만 더!" };
  }
  if (overall >= 50) {
    return { key: "c", label: "자라는 귀", emoji: "🌱", comment: "귀가 열리는 중이에요. 자주 들으면 쑥쑥 자라요." };
  }
  return { key: "d", label: "새싹 귀", emoji: "🐣", comment: "천천히! 쉬운 단계부터 다시 들어 보면 금방 늘어요." };
}

/** 저장된 단음·화음 기록으로 청음 능력치(종합 등급 + 영역별 막대 + 추천)를 계산한다. */
export function computeEarAbility(skill: EarSkill | undefined): EarAbility {
  const safe: EarSkill = {
    melody: skill?.melody ?? {},
    harmony: skill?.harmony ?? {}
  };

  const allWeights = EAR_STAGES.reduce((acc, s) => acc + s.weight, 0);
  let weightedAcc = 0;
  let weightedDen = 0;
  let attemptedWeight = 0;
  let totalAnswered = 0;
  let totalCorrect = 0;

  for (const def of EAR_STAGES) {
    const st = safe[def.track][def.id];
    if (!st || st.answered <= 0) continue;
    const acc = st.correct / st.answered;
    weightedAcc += acc * def.weight * st.answered;
    weightedDen += def.weight * st.answered;
    attemptedWeight += def.weight;
    totalAnswered += st.answered;
    totalCorrect += st.correct;
  }

  const coverage = allWeights > 0 ? attemptedWeight / allWeights : 0;
  const rawAcc = weightedDen > 0 ? (weightedAcc / weightedDen) * 100 : 0;
  const overall = weightedDen > 0 ? Math.round(rawAcc * (0.55 + 0.45 * coverage)) : 0;

  const sections: EarSectionScore[] = SECTION_GROUPS.map((group) => {
    let answered = 0;
    let correct = 0;
    let wAcc = 0;
    let wDen = 0;
    for (const id of group.stageIds) {
      const st = safe[group.track][id];
      if (!st || st.answered <= 0) continue;
      const def = getEarStage(group.track, id);
      const w = def?.weight ?? 1;
      answered += st.answered;
      correct += st.correct;
      wAcc += (st.correct / st.answered) * w * st.answered;
      wDen += w * st.answered;
    }
    const accuracyPct = answered > 0 ? Math.round(wDen > 0 ? (wAcc / wDen) * 100 : 0) : null;
    return {
      key: group.key,
      label: group.label,
      track: group.track,
      score: accuracyPct ?? 0,
      accuracyPct,
      answered,
      stageIds: group.stageIds
    };
  });

  const attemptedSections = sections.filter((s) => s.answered > 0);
  const strength =
    attemptedSections.length > 0
      ? [...attemptedSections].sort((a, b) => b.score - a.score)[0]
      : null;

  // 추천: 시도한 영역 중 가장 약한 곳 → 아직 안 해 본 가장 쉬운 단계
  let recommend: EarAbility["recommend"] = null;
  if (attemptedSections.length > 0) {
    const weakest = [...attemptedSections].sort((a, b) => a.score - b.score)[0];
    const group = SECTION_GROUPS.find((g) => g.key === weakest.key);
    const def = group ? getEarStage(group.track, group.nextStageId) : null;
    if (group && def) {
      recommend = {
        text: `${weakest.label}이(가) ${weakest.score}%로 가장 약해요. '${def.label}'로 다시 들어 보세요.`,
        track: group.track,
        stageId: group.nextStageId,
        label: def.label
      };
    }
  }
  if (!recommend) {
    recommend = {
      text: "아직 기록이 없어요. 단음 1음 · 흰건반부터 시작해 보세요!",
      track: "melody",
      stageId: "m1",
      label: EAR_MELODY_STAGES[0].label
    };
  }

  const reachLabel = (list: Array<MelodyStageDef | HarmonyStageDef>, track: EarTrack) => {
    let best: Array<MelodyStageDef | HarmonyStageDef>[number] | null = null;
    for (const def of list) {
      const st = safe[track][def.id];
      if (st && st.answered > 0) best = def;
    }
    return best ? best.label : "아직 없음";
  };

  return {
    overall,
    grade: gradeFor(overall, totalAnswered),
    sections,
    reach: {
      melody: reachLabel(EAR_MELODY_STAGES, "melody"),
      harmony: reachLabel(EAR_HARMONY_STAGES, "harmony")
    },
    strength,
    recommend,
    totalAnswered,
    totalCorrect,
    coveragePct: Math.round(coverage * 100)
  };
}
