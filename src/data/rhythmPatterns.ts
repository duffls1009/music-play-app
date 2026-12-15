import type { NoteSymbolId } from "../types/music";

export interface RhythmEvent {
  id: number;
  symbol: NoteSymbolId;
  kind: "tap" | "hold" | "rest";
  startBeat: number;
  beats: number;
  measure: number;
  syllable: string;
  groupTag?: "eighthPair" | "sixteenthQuad";
  groupPos?: number;
}

export interface RhythmStageDef {
  stage: number;
  title: string;
  sub: string;
  bpm: number;
  desc: string;
  measures: number;
  events: RhythmEvent[];
  totalBeats: number;
}

type AtomType =
  | "quarter"
  | "half"
  | "whole"
  | "eighthPair"
  | "eighthSingle"
  | "sixteenthQuad"
  | "quarterRest"
  | "halfRest"
  | "wholeRest"
  | "eighthRest";

function buildStageEvents(measures: AtomType[][]): RhythmEvent[] {
  const out: RhythmEvent[] = [];
  let id = 1;
  let beatCursor = 0;

  measures.forEach((atoms, mIdx) => {
    const measureNum = mIdx + 1;
    let measureBeat = 0;

    for (const atom of atoms) {
      if (atom === "quarter") {
        out.push({
          id: id++,
          symbol: "quarter",
          kind: "tap",
          startBeat: beatCursor,
          beats: 1,
          measure: measureNum,
          syllable: "타"
        });
        beatCursor += 1;
        measureBeat += 1;
      } else if (atom === "half") {
        out.push({
          id: id++,
          symbol: "half",
          kind: "hold",
          startBeat: beatCursor,
          beats: 2,
          measure: measureNum,
          syllable: "타-아"
        });
        beatCursor += 2;
        measureBeat += 2;
      } else if (atom === "whole") {
        out.push({
          id: id++,
          symbol: "whole",
          kind: "hold",
          startBeat: beatCursor,
          beats: 4,
          measure: measureNum,
          syllable: "타-아-아-아"
        });
        beatCursor += 4;
        measureBeat += 4;
      } else if (atom === "eighthPair") {
        const syllables = ["티", "티"];
        for (let p = 0; p < 2; p++) {
          out.push({
            id: id++,
            symbol: "eighth",
            kind: "tap",
            startBeat: beatCursor,
            beats: 0.5,
            measure: measureNum,
            syllable: syllables[p],
            groupTag: "eighthPair",
            groupPos: p
          });
          beatCursor += 0.5;
          measureBeat += 0.5;
        }
      } else if (atom === "eighthSingle") {
        out.push({
          id: id++,
          symbol: "eighth",
          kind: "tap",
          startBeat: beatCursor,
          beats: 0.5,
          measure: measureNum,
          syllable: "티"
        });
        beatCursor += 0.5;
        measureBeat += 0.5;
      } else if (atom === "sixteenthQuad") {
        const syllables = ["티", "카", "티", "카"];
        for (let p = 0; p < 4; p++) {
          out.push({
            id: id++,
            symbol: "sixteenth",
            kind: "tap",
            startBeat: beatCursor,
            beats: 0.25,
            measure: measureNum,
            syllable: syllables[p],
            groupTag: "sixteenthQuad",
            groupPos: p
          });
          beatCursor += 0.25;
          measureBeat += 0.25;
        }
      } else if (atom === "quarterRest") {
        out.push({
          id: id++,
          symbol: "quarterRest",
          kind: "rest",
          startBeat: beatCursor,
          beats: 1,
          measure: measureNum,
          syllable: "쉿!"
        });
        beatCursor += 1;
        measureBeat += 1;
      } else if (atom === "halfRest") {
        out.push({
          id: id++,
          symbol: "halfRest",
          kind: "rest",
          startBeat: beatCursor,
          beats: 2,
          measure: measureNum,
          syllable: "쉿-잇!"
        });
        beatCursor += 2;
        measureBeat += 2;
      } else if (atom === "wholeRest") {
        out.push({
          id: id++,
          symbol: "wholeRest",
          kind: "rest",
          startBeat: beatCursor,
          beats: 4,
          measure: measureNum,
          syllable: "쉿-4박!"
        });
        beatCursor += 4;
        measureBeat += 4;
      } else if (atom === "eighthRest") {
        out.push({
          id: id++,
          symbol: "eighthRest",
          kind: "rest",
          startBeat: beatCursor,
          beats: 0.5,
          measure: measureNum,
          syllable: "으"
        });
        beatCursor += 0.5;
        measureBeat += 0.5;
      }
    }

    if (Math.abs(measureBeat - 4) > 0.001) {
      throw new Error(`Measure ${measureNum} sums to ${measureBeat} beats instead of 4`);
    }
  });

  return out;
}

const STAGE_1_MEASURES: AtomType[][] = [
  ["quarter", "quarter", "quarter", "quarter"],
  ["half", "quarter", "quarter"],
  ["quarter", "quarterRest", "half"],
  ["whole"],
  ["quarter", "half", "quarter"],
  ["quarterRest", "quarter", "quarterRest", "quarter"],
  ["half", "quarterRest", "quarter"],
  ["half", "half"]
];

const STAGE_2_MEASURES: AtomType[][] = [
  ["quarter", "eighthPair", "quarter", "quarter"],
  ["eighthPair", "quarter", "half"],
  ["quarter", "eighthPair", "halfRest"],
  ["eighthPair", "eighthPair", "quarter", "quarterRest"],
  ["half", "eighthPair", "quarter"],
  ["quarterRest", "eighthPair", "quarter", "quarter"],
  ["halfRest", "eighthPair", "quarter"],
  ["eighthPair", "quarter", "half"]
];

const STAGE_3_MEASURES: AtomType[][] = [
  ["quarter", "quarter", "sixteenthQuad", "quarter"],
  ["eighthPair", "sixteenthQuad", "half"],
  ["quarter", "eighthRest", "eighthSingle", "sixteenthQuad", "quarter"],
  ["sixteenthQuad", "quarterRest", "eighthPair", "quarter"],
  ["half", "sixteenthQuad", "quarter"],
  ["eighthRest", "eighthSingle", "eighthRest", "eighthSingle", "sixteenthQuad", "quarter"],
  ["sixteenthQuad", "eighthPair", "halfRest"],
  ["sixteenthQuad", "quarter", "half"]
];

const STAGE_4_MEASURES: AtomType[][] = [
  ["quarter", "eighthPair", "sixteenthQuad", "quarter"],
  ["half", "eighthRest", "eighthSingle", "quarterRest"],
  ["whole"],
  ["wholeRest"],
  ["sixteenthQuad", "eighthPair", "half"],
  ["quarterRest", "sixteenthQuad", "eighthPair", "quarter"],
  ["eighthRest", "eighthSingle", "quarter", "halfRest"],
  ["quarter", "sixteenthQuad", "eighthPair", "quarter"],
  ["half", "sixteenthQuad", "eighthRest", "eighthSingle"],
  ["quarter", "quarter", "half"]
];

export const RHYTHM_STAGES: RhythmStageDef[] = [
  {
    stage: 1,
    title: "1단계 · 기본 박자",
    sub: "4분 · 2분 · 온음표 · 4분쉼표",
    bpm: 92,
    desc: "4분음표는 톡!, 2분·온음표는 길게 꾹~, 4분쉼표는 쉿! 쉬어요.",
    measures: STAGE_1_MEASURES.length,
    totalBeats: STAGE_1_MEASURES.length * 4,
    events: buildStageEvents(STAGE_1_MEASURES)
  },
  {
    stage: 2,
    title: "2단계 · 8분음표 리듬",
    sub: "+ 8분음표(티티) · 2분쉼표",
    bpm: 96,
    desc: "빠르게 두 번 치는 8분음표(티-티)와 2박 쉬는 2분쉼표가 나와요!",
    measures: STAGE_2_MEASURES.length,
    totalBeats: STAGE_2_MEASURES.length * 4,
    events: buildStageEvents(STAGE_2_MEASURES)
  },
  {
    stage: 3,
    title: "3단계 · 16분음표 스피드",
    sub: "+ 16분음표(티카티카) · 8분쉼표",
    bpm: 92,
    desc: "양손을 번갈아 4번 빠르게 치는 16분음표와 반 박 8분쉼표에 도전해요!",
    measures: STAGE_3_MEASURES.length,
    totalBeats: STAGE_3_MEASURES.length * 4,
    events: buildStageEvents(STAGE_3_MEASURES)
  },
  {
    stage: 4,
    title: "4단계 · 마스터 종합",
    sub: "모든 음표·쉼표 총출동!",
    bpm: 100,
    desc: "16분음표부터 온음표·온쉼표까지! 눈과 손의 박자 반사신경을 뽐내보세요.",
    measures: STAGE_4_MEASURES.length,
    totalBeats: STAGE_4_MEASURES.length * 4,
    events: buildStageEvents(STAGE_4_MEASURES)
  }
];
