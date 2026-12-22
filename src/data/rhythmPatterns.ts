import type { NoteSymbolId } from "../types/music";

export interface RhythmEvent {
  id: number;
  symbol: NoteSymbolId;
  kind: "tap" | "hold" | "rest";
  startBeat: number;
  beats: number;
  measure: number;
  syllable: string;
  groupTag?: "eighthPair" | "sixteenthQuad" | "sixteenthPair" | "triplet";
  groupPos?: number;
}

export interface RhythmStageDef {
  stage: number;
  title: string;
  sub: string;
  bpm: number;
  tier?: "basic" | "advanced" | "tetris" | "legend";
  desc: string;
  measures: number;
  events: RhythmEvent[];
  totalBeats: number;
}

type AtomType =
  | "quarter"
  | "half"
  | "whole"
  | "dottedQuarter"
  | "eighthPair"
  | "eighthSingle"
  | "sixteenthQuad"
  | "sixteenthPair"
  | "triplet"
  | "quarterRest"
  | "halfRest"
  | "wholeRest"
  | "eighthRest"
  | "sixteenthRest";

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
      } else if (atom === "dottedQuarter") {
        out.push({
          id: id++,
          symbol: "dottedQuarter",
          kind: "hold",
          startBeat: beatCursor,
          beats: 1.5,
          measure: measureNum,
          syllable: "타-아"
        });
        beatCursor += 1.5;
        measureBeat += 1.5;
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
      } else if (atom === "sixteenthPair") {
        const syllables = ["티", "카"];
        for (let p = 0; p < 2; p++) {
          out.push({
            id: id++,
            symbol: "sixteenth",
            kind: "tap",
            startBeat: beatCursor,
            beats: 0.25,
            measure: measureNum,
            syllable: syllables[p],
            groupTag: "sixteenthPair",
            groupPos: p
          });
          beatCursor += 0.25;
          measureBeat += 0.25;
        }
      } else if (atom === "triplet") {
        const syllables = ["타", "카", "카"];
        for (let p = 0; p < 3; p++) {
          out.push({
            id: id++,
            symbol: "triplet",
            kind: "tap",
            startBeat: beatCursor,
            beats: 1 / 3,
            measure: measureNum,
            syllable: syllables[p],
            groupTag: "triplet",
            groupPos: p
          });
          beatCursor += 1 / 3;
          measureBeat += 1 / 3;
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
      } else if (atom === "sixteenthRest") {
        out.push({
          id: id++,
          symbol: "sixteenthRest",
          kind: "rest",
          startBeat: beatCursor,
          beats: 0.25,
          measure: measureNum,
          syllable: "으"
        });
        beatCursor += 0.25;
        measureBeat += 0.25;
      }
    }

    // 셋잇단음표(1/3박)는 부동소수 오차가 있어 조금 넉넉하게 본다.
    if (Math.abs(measureBeat - 4) > 0.02) {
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

const STAGE_5_MEASURES: AtomType[][] = [
  ["dottedQuarter", "eighthSingle", "dottedQuarter", "eighthSingle"],
  ["dottedQuarter", "eighthSingle", "half"],
  ["quarter", "quarter", "dottedQuarter", "eighthSingle"],
  ["half", "dottedQuarter", "eighthSingle"],
  ["dottedQuarter", "dottedQuarter", "quarter"],
  ["dottedQuarter", "eighthSingle", "quarter", "quarter"],
  ["quarterRest", "dottedQuarter", "eighthSingle", "quarter"],
  ["quarter", "dottedQuarter", "eighthSingle", "quarter"]
];

const STAGE_6_MEASURES: AtomType[][] = [
  ["eighthPair", "eighthRest", "eighthSingle", "sixteenthQuad", "quarter"],
  ["sixteenthPair", "eighthSingle", "sixteenthQuad", "quarter", "quarter"],
  ["quarter", "eighthRest", "eighthSingle", "eighthPair", "quarter"],
  ["half", "sixteenthQuad", "quarterRest"],
  ["eighthRest", "eighthSingle", "quarter", "eighthPair", "quarter"],
  ["sixteenthQuad", "sixteenthQuad", "half"],
  ["quarter", "sixteenthPair", "eighthSingle", "halfRest"],
  ["eighthPair", "eighthPair", "half"]
];

const STAGE_7_MEASURES: AtomType[][] = [
  ["quarter", "triplet", "quarter", "triplet"],
  ["triplet", "triplet", "half"],
  ["half", "triplet", "quarter"],
  ["triplet", "quarter", "quarter", "triplet"],
  ["quarter", "quarter", "triplet", "quarter"],
  ["triplet", "triplet", "triplet", "quarter"],
  ["half", "quarter", "triplet"],
  ["quarter", "triplet", "triplet", "quarter"]
];

const STAGE_8_MEASURES: AtomType[][] = [
  ["eighthRest", "quarter", "eighthSingle", "quarter", "quarter"],
  ["quarter", "eighthRest", "quarter", "eighthSingle", "quarter"],
  ["eighthSingle", "quarter", "eighthSingle", "half"],
  ["half", "eighthRest", "quarter", "eighthSingle"],
  ["eighthPair", "eighthRest", "quarter", "eighthSingle", "quarter"],
  ["dottedQuarter", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["quarter", "eighthSingle", "quarter", "eighthSingle", "quarter"],
  ["eighthRest", "eighthSingle", "eighthRest", "eighthSingle", "half"]
];

const STAGE_9_MEASURES: AtomType[][] = [
  ["quarterRest", "sixteenthQuad", "half"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "quarter", "half"],
  ["eighthRest", "eighthSingle", "quarter", "half"],
  ["sixteenthQuad", "sixteenthRest", "sixteenthRest", "eighthSingle", "half"],
  ["halfRest", "quarter", "quarter"],
  ["wholeRest"],
  ["quarter", "quarterRest", "eighthRest", "eighthSingle", "quarter"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "quarter", "quarter", "quarter"],
  ["half", "quarterRest", "quarter"],
  ["whole"]
];

const STAGE_10_MEASURES: AtomType[][] = [
  ["quarter", "eighthPair", "sixteenthQuad", "quarter"],
  ["dottedQuarter", "eighthSingle", "quarter", "quarter"],
  ["eighthRest", "quarter", "eighthSingle", "quarter", "quarter"],
  ["triplet", "triplet", "half"],
  ["half", "sixteenthQuad", "quarter"],
  ["eighthPair", "eighthPair", "half"],
  ["quarter", "sixteenthPair", "eighthSingle", "halfRest"],
  ["dottedQuarter", "eighthSingle", "eighthPair", "quarter"],
  ["sixteenthQuad", "sixteenthQuad", "quarter", "quarter"],
  ["quarterRest", "eighthRest", "eighthSingle", "quarter", "quarter"]
];

// 11–20단계: 테트리스 한계 돌파 코스
const STAGE_11_MEASURES: AtomType[][] = [
  ["sixteenthQuad", "sixteenthQuad", "eighthPair", "quarter"],
  ["sixteenthPair", "eighthSingle", "sixteenthQuad", "sixteenthPair", "eighthSingle", "quarter"],
  ["quarter", "sixteenthQuad", "sixteenthQuad", "quarter"],
  ["eighthPair", "sixteenthQuad", "sixteenthPair", "eighthSingle", "quarter"],
  ["sixteenthQuad", "eighthRest", "eighthSingle", "sixteenthQuad", "quarter"],
  ["sixteenthPair", "eighthSingle", "sixteenthPair", "eighthSingle", "half"],
  ["half", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "quarterRest", "sixteenthQuad", "eighthPair"],
  ["sixteenthQuad", "sixteenthQuad", "quarterRest", "quarter"],
  ["sixteenthPair", "eighthSingle", "sixteenthQuad", "half"]
];

const STAGE_12_MEASURES: AtomType[][] = [
  ["dottedQuarter", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["eighthRest", "dottedQuarter", "eighthSingle", "eighthSingle", "quarter"],
  ["dottedQuarter", "eighthSingle", "dottedQuarter", "eighthSingle"],
  ["eighthRest", "eighthSingle", "dottedQuarter", "eighthSingle", "quarter"],
  ["dottedQuarter", "eighthSingle", "sixteenthQuad", "quarter"],
  ["eighthSingle", "quarter", "eighthSingle", "dottedQuarter", "eighthSingle"],
  ["dottedQuarter", "dottedQuarter", "eighthPair"],
  ["quarterRest", "dottedQuarter", "eighthSingle", "eighthPair"],
  ["dottedQuarter", "eighthSingle", "eighthRest", "sixteenthQuad", "eighthSingle"],
  ["dottedQuarter", "eighthSingle", "quarter", "quarterRest"]
];

const STAGE_13_MEASURES: AtomType[][] = [
  ["triplet", "sixteenthQuad", "triplet", "quarter"],
  ["sixteenthQuad", "triplet", "sixteenthQuad", "quarter"],
  ["triplet", "triplet", "sixteenthQuad", "quarter"],
  ["quarter", "triplet", "sixteenthQuad", "triplet"],
  ["sixteenthQuad", "sixteenthQuad", "triplet", "triplet"],
  ["triplet", "eighthPair", "triplet", "eighthPair"],
  ["triplet", "sixteenthPair", "eighthSingle", "triplet", "quarter"],
  ["eighthRest", "eighthSingle", "triplet", "sixteenthQuad", "triplet"],
  ["triplet", "triplet", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "triplet", "quarter", "triplet"]
];

const STAGE_14_MEASURES: AtomType[][] = [
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "quarter", "sixteenthQuad", "quarter"],
  ["sixteenthQuad", "sixteenthRest", "sixteenthRest", "eighthSingle", "quarterRest", "quarter"],
  ["eighthRest", "eighthSingle", "sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad", "quarter"],
  ["quarterRest", "sixteenthRest", "sixteenthRest", "eighthSingle", "eighthPair", "quarter"],
  ["sixteenthPair", "eighthSingle", "sixteenthRest", "sixteenthRest", "eighthSingle", "quarter", "quarter"],
  ["sixteenthRest", "sixteenthRest", "sixteenthPair", "quarter", "sixteenthQuad", "quarter"],
  ["quarter", "sixteenthRest", "sixteenthRest", "eighthSingle", "eighthRest", "eighthSingle", "quarter"],
  ["sixteenthQuad", "eighthRest", "eighthSingle", "sixteenthRest", "sixteenthRest", "eighthSingle", "quarter"],
  ["halfRest", "sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad", "eighthPair", "quarter"]
];

const STAGE_15_MEASURES: AtomType[][] = [
  ["eighthRest", "quarter", "eighthSingle", "sixteenthPair", "eighthSingle", "quarter"],
  ["quarter", "eighthRest", "quarter", "eighthSingle", "sixteenthQuad"],
  ["eighthSingle", "quarter", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["sixteenthPair", "eighthSingle", "eighthRest", "quarter", "eighthSingle", "quarter"],
  ["dottedQuarter", "eighthSingle", "eighthRest", "sixteenthQuad", "eighthSingle"],
  ["eighthRest", "eighthSingle", "quarter", "eighthRest", "eighthSingle", "sixteenthQuad"],
  ["quarter", "sixteenthPair", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["eighthRest", "quarter", "eighthRest", "quarter", "quarter"],
  ["sixteenthQuad", "eighthRest", "quarter", "eighthSingle", "quarter"],
  ["eighthSingle", "quarter", "eighthSingle", "sixteenthPair", "eighthSingle", "quarter"],
  ["dottedQuarter", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["eighthRest", "sixteenthPair", "eighthSingle", "eighthSingle", "half"]
];

const STAGE_16_MEASURES: AtomType[][] = [
  ["sixteenthQuad", "sixteenthQuad", "sixteenthQuad", "quarter"],
  ["quarter", "sixteenthQuad", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "eighthPair", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "sixteenthPair", "eighthSingle", "quarter"],
  ["sixteenthQuad", "sixteenthQuad", "quarterRest", "sixteenthQuad"],
  ["sixteenthPair", "eighthSingle", "sixteenthQuad", "sixteenthQuad", "quarter"],
  ["sixteenthQuad", "sixteenthQuad", "sixteenthQuad", "eighthPair"],
  ["eighthRest", "eighthSingle", "sixteenthQuad", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "dottedQuarter", "eighthSingle"],
  ["sixteenthQuad", "quarter", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "eighthRest", "eighthSingle", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "sixteenthQuad", "quarterRest"]
];

const STAGE_17_MEASURES: AtomType[][] = [
  ["triplet", "sixteenthQuad", "triplet", "sixteenthQuad"],
  ["sixteenthQuad", "triplet", "sixteenthQuad", "triplet"],
  ["triplet", "triplet", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "triplet", "triplet"],
  ["triplet", "sixteenthPair", "eighthSingle", "triplet", "sixteenthQuad"],
  ["dottedQuarter", "eighthSingle", "triplet", "sixteenthQuad"],
  ["eighthRest", "eighthSingle", "triplet", "sixteenthQuad", "triplet"],
  ["triplet", "quarterRest", "sixteenthQuad", "triplet"],
  ["sixteenthQuad", "triplet", "sixteenthPair", "eighthSingle", "triplet"],
  ["triplet", "triplet", "sixteenthPair", "eighthSingle", "sixteenthQuad"],
  ["sixteenthQuad", "eighthPair", "triplet", "sixteenthQuad"],
  ["triplet", "sixteenthQuad", "triplet", "quarter"]
];

const STAGE_18_MEASURES: AtomType[][] = [
  ["sixteenthQuad", "quarterRest", "sixteenthQuad", "quarterRest"],
  ["quarterRest", "triplet", "eighthRest", "eighthSingle", "quarterRest"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "quarterRest", "sixteenthQuad", "quarterRest"],
  ["eighthRest", "eighthSingle", "quarterRest", "sixteenthQuad", "quarterRest"],
  ["sixteenthQuad", "halfRest", "sixteenthRest", "sixteenthRest", "eighthSingle"],
  ["quarterRest", "sixteenthQuad", "sixteenthRest", "sixteenthRest", "eighthSingle", "quarterRest"],
  ["dottedQuarter", "eighthSingle", "quarterRest", "sixteenthRest", "sixteenthRest", "eighthSingle"],
  ["eighthRest", "quarter", "eighthSingle", "halfRest"],
  ["sixteenthQuad", "quarterRest", "sixteenthRest", "sixteenthRest", "eighthSingle", "quarter"],
  ["quarterRest", "eighthRest", "eighthSingle", "quarterRest", "sixteenthQuad"],
  ["halfRest", "sixteenthQuad", "sixteenthQuad"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "quarterRest", "quarterRest", "quarter"]
];

const STAGE_19_MEASURES: AtomType[][] = [
  ["sixteenthQuad", "triplet", "sixteenthQuad", "eighthPair"],
  ["dottedQuarter", "eighthSingle", "sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad"],
  ["eighthRest", "quarter", "eighthSingle", "sixteenthQuad", "triplet"],
  ["sixteenthQuad", "sixteenthQuad", "triplet", "quarterRest"],
  ["triplet", "sixteenthPair", "eighthSingle", "eighthRest", "quarter", "eighthSingle"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad", "triplet", "sixteenthQuad"],
  ["quarter", "sixteenthQuad", "eighthRest", "quarter", "eighthSingle"],
  ["sixteenthQuad", "dottedQuarter", "eighthSingle", "triplet"],
  ["triplet", "triplet", "sixteenthQuad", "sixteenthQuad"],
  ["eighthRest", "eighthSingle", "sixteenthQuad", "sixteenthPair", "eighthSingle", "quarterRest"],
  ["sixteenthQuad", "eighthRest", "quarter", "eighthSingle", "sixteenthQuad"],
  ["triplet", "sixteenthQuad", "sixteenthRest", "sixteenthRest", "eighthSingle", "triplet"],
  ["sixteenthQuad", "sixteenthQuad", "dottedQuarter", "eighthSingle"],
  ["quarterRest", "sixteenthQuad", "triplet", "quarter"]
];

const STAGE_20_MEASURES: AtomType[][] = [
  ["sixteenthQuad", "sixteenthQuad", "triplet", "sixteenthQuad"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad", "eighthRest", "quarter", "eighthSingle"],
  ["triplet", "sixteenthQuad", "sixteenthQuad", "triplet"],
  ["dottedQuarter", "eighthSingle", "sixteenthQuad", "sixteenthPair", "eighthSingle"],
  ["sixteenthQuad", "quarterRest", "sixteenthQuad", "sixteenthQuad"],
  ["eighthRest", "quarter", "eighthSingle", "triplet", "sixteenthQuad"],
  ["sixteenthQuad", "triplet", "sixteenthRest", "sixteenthRest", "eighthSingle", "sixteenthQuad"],
  ["triplet", "triplet", "triplet", "sixteenthQuad"],
  ["sixteenthQuad", "sixteenthQuad", "eighthRest", "eighthSingle", "sixteenthQuad"],
  ["sixteenthPair", "eighthSingle", "sixteenthQuad", "triplet", "quarterRest"],
  ["eighthRest", "eighthSingle", "sixteenthQuad", "dottedQuarter", "eighthSingle"],
  ["sixteenthQuad", "sixteenthQuad", "sixteenthQuad", "triplet"],
  ["sixteenthRest", "sixteenthRest", "eighthSingle", "triplet", "sixteenthQuad", "quarterRest"],
  ["triplet", "sixteenthQuad", "eighthRest", "quarter", "eighthSingle"],
  ["sixteenthQuad", "sixteenthQuad", "sixteenthQuad", "sixteenthQuad"],
  ["triplet", "sixteenthQuad", "quarter", "quarter"]
];

export const RHYTHM_STAGES: RhythmStageDef[] = [
  {
    stage: 1,
    tier: "basic",
    title: "1단계 · 기본 박자",
    sub: "4분·2분·온음표",
    bpm: 92,
    desc: "4분음표는 톡!, 2분·온음표는 길게 꾹~, 4분쉼표는 쉿! 쉬어요.",
    measures: STAGE_1_MEASURES.length,
    totalBeats: STAGE_1_MEASURES.length * 4,
    events: buildStageEvents(STAGE_1_MEASURES)
  },
  {
    stage: 2,
    tier: "basic",
    title: "2단계 · 8분음표",
    sub: "8분음표·2분쉼표",
    bpm: 96,
    desc: "빠르게 두 번 치는 8분음표(티-티)와 2박 쉬는 2분쉼표가 나와요!",
    measures: STAGE_2_MEASURES.length,
    totalBeats: STAGE_2_MEASURES.length * 4,
    events: buildStageEvents(STAGE_2_MEASURES)
  },
  {
    stage: 3,
    tier: "basic",
    title: "3단계 · 16분음표",
    sub: "16분·8분쉼표",
    bpm: 92,
    desc: "양손을 번갈아 4번 빠르게 치는 16분음표와 반 박 8분쉼표에 도전해요!",
    measures: STAGE_3_MEASURES.length,
    totalBeats: STAGE_3_MEASURES.length * 4,
    events: buildStageEvents(STAGE_3_MEASURES)
  },
  {
    stage: 4,
    tier: "basic",
    title: "4단계 · 마스터 종합",
    sub: "모든 음표·쉼표",
    bpm: 100,
    desc: "16분음표부터 온음표·온쉼표까지! 눈과 손의 박자 반사신경을 뽐내보세요.",
    measures: STAGE_4_MEASURES.length,
    totalBeats: STAGE_4_MEASURES.length * 4,
    events: buildStageEvents(STAGE_4_MEASURES)
  },
  {
    stage: 5,
    tier: "advanced",
    title: "5단계 · 점4분음표",
    sub: "점4분+8분",
    bpm: 100,
    desc: "점4분음표(1½박)는 '타-아' 하고 꾹~, 뒤따라오는 8분음표는 짧게 '티'!",
    measures: STAGE_5_MEASURES.length,
    totalBeats: STAGE_5_MEASURES.length * 4,
    events: buildStageEvents(STAGE_5_MEASURES)
  },
  {
    stage: 6,
    tier: "advanced",
    title: "6단계 · 8분쉼표 응용",
    sub: "8분쉼표·16분",
    bpm: 104,
    desc: "쉬는 자리(8분쉼표)가 중간중간 숨어 있어요. 쉬고 → 치고를 정확하게!",
    measures: STAGE_6_MEASURES.length,
    totalBeats: STAGE_6_MEASURES.length * 4,
    events: buildStageEvents(STAGE_6_MEASURES)
  },
  {
    stage: 7,
    tier: "advanced",
    title: "7단계 · 셋잇단음표",
    sub: "셋잇단음표",
    bpm: 80,
    desc: "1박을 셋으로 똑같이 나누는 셋잇단음표! '타-카-카'를 고르게 쳐요.",
    measures: STAGE_7_MEASURES.length,
    totalBeats: STAGE_7_MEASURES.length * 4,
    events: buildStageEvents(STAGE_7_MEASURES)
  },
  {
    stage: 8,
    tier: "advanced",
    title: "8단계 · 당김음",
    sub: "싱코페이션",
    bpm: 104,
    desc: "박과 박 사이(엇박)에서 치는 당김음 리듬! 쉬었다가 살짝 늦게 '톡'.",
    measures: STAGE_8_MEASURES.length,
    totalBeats: STAGE_8_MEASURES.length * 4,
    events: buildStageEvents(STAGE_8_MEASURES)
  },
  {
    stage: 9,
    tier: "advanced",
    title: "9단계 · 복합 쉼표",
    sub: "복합 쉼표",
    bpm: 108,
    desc: "짧은 쉼표가 콕콕 박혀 있는 까다로운 마디! 쉼표를 세며 정확히 쳐요.",
    measures: STAGE_9_MEASURES.length,
    totalBeats: STAGE_9_MEASURES.length * 4,
    events: buildStageEvents(STAGE_9_MEASURES)
  },
  {
    stage: 10,
    tier: "advanced",
    title: "10단계 · 스피드 마스터",
    sub: "124 BPM",
    bpm: 124,
    desc: "점4분·셋잇단·16분·당김음이 모두 나오는 빠른 무대! 11단계부터 테트리스 시작!",
    measures: STAGE_10_MEASURES.length,
    totalBeats: STAGE_10_MEASURES.length * 4,
    events: buildStageEvents(STAGE_10_MEASURES)
  },
  // 11–20단계: 테트리스 한계 돌파 코스
  {
    stage: 11,
    tier: "tetris",
    title: "11단계 · 16분 질주",
    sub: "128 BPM",
    bpm: 128,
    desc: "⚡ 테트리스 구간 진입! 16분 4연음과 2연음+8분 조합을 양손 번갈아 질주해요!",
    measures: STAGE_11_MEASURES.length,
    totalBeats: STAGE_11_MEASURES.length * 4,
    events: buildStageEvents(STAGE_11_MEASURES)
  },
  {
    stage: 12,
    tier: "tetris",
    title: "12단계 · 점음표 당김음",
    sub: "132 BPM",
    bpm: 132,
    desc: "점4분음표와 8분음표 엇박 당김음이 몰아쳐요! 리듬을 타며 정확히!",
    measures: STAGE_12_MEASURES.length,
    totalBeats: STAGE_12_MEASURES.length * 4,
    events: buildStageEvents(STAGE_12_MEASURES)
  },
  {
    stage: 13,
    tier: "tetris",
    title: "13단계 · 셋잇단 스윙",
    sub: "124 BPM",
    bpm: 124,
    desc: "3등분(셋잇단)과 4등분(16분음표)을 한 마디 안에서 빠르게 전환해요!",
    measures: STAGE_13_MEASURES.length,
    totalBeats: STAGE_13_MEASURES.length * 4,
    events: buildStageEvents(STAGE_13_MEASURES)
  },
  {
    stage: 14,
    tier: "tetris",
    title: "14단계 · 16분쉼표 함정",
    sub: "136 BPM",
    bpm: 136,
    desc: "16분쉼표와 8분쉼표가 함정처럼 숨어 있어요! 쉴 곳을 꼭 지켜요!",
    measures: STAGE_14_MEASURES.length,
    totalBeats: STAGE_14_MEASURES.length * 4,
    events: buildStageEvents(STAGE_14_MEASURES)
  },
  {
    stage: 15,
    tier: "tetris",
    title: "15단계 · 엇박 러시",
    sub: "144 BPM",
    bpm: 144,
    desc: "12마디 엇박 싱코페이션 + 16분 2연음 러시! 양손 균형을 유지해요!",
    measures: STAGE_15_MEASURES.length,
    totalBeats: STAGE_15_MEASURES.length * 4,
    events: buildStageEvents(STAGE_15_MEASURES)
  },
  {
    stage: 16,
    tier: "tetris",
    title: "16단계 · 연타 챌린지",
    sub: "152 BPM",
    bpm: 152,
    desc: "한 마디에 16분 4연음이 2~3번씩 연속! 손목 힘 빼고 가볍게 연타해요!",
    measures: STAGE_16_MEASURES.length,
    totalBeats: STAGE_16_MEASURES.length * 4,
    events: buildStageEvents(STAGE_16_MEASURES)
  },
  {
    stage: 17,
    tier: "tetris",
    title: "17단계 · 셋잇단×16분",
    sub: "156 BPM",
    bpm: 156,
    desc: "3등분과 4등분이 쉴 틈 없이 교차해요! 말하기(타카카·티카티카)가 필수!",
    measures: STAGE_17_MEASURES.length,
    totalBeats: STAGE_17_MEASURES.length * 4,
    events: buildStageEvents(STAGE_17_MEASURES)
  },
  {
    stage: 18,
    tier: "legend",
    title: "18단계 · 침묵의 지뢰밭",
    sub: "164 BPM",
    bpm: 164,
    desc: "🔥 고속 템포 속 4분·8분·16분 쉼표 급브레이크! 흥분하지 말고 침착하게!",
    measures: STAGE_18_MEASURES.length,
    totalBeats: STAGE_18_MEASURES.length * 4,
    events: buildStageEvents(STAGE_18_MEASURES)
  },
  {
    stage: 19,
    tier: "legend",
    title: "19단계 · 초음속 마라톤",
    sub: "174 BPM",
    bpm: 174,
    desc: "🔥 전 원소 총출동 14마디 고속 지구전! 눈과 귀와 손가락이 하나가 될 시간!",
    measures: STAGE_19_MEASURES.length,
    totalBeats: STAGE_19_MEASURES.length * 4,
    events: buildStageEvents(STAGE_19_MEASURES)
  },
  {
    stage: 20,
    tier: "legend",
    title: "20단계 · 👑 테트리스 갓모드",
    sub: "184 BPM",
    bpm: 184,
    desc: "👑 영원히 못 깰 것 같은 16마디 184 BPM 극한 풀코스! 도전하는 것만으로도 전설!",
    measures: STAGE_20_MEASURES.length,
    totalBeats: STAGE_20_MEASURES.length * 4,
    events: buildStageEvents(STAGE_20_MEASURES)
  }
];
