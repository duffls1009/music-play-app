import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "../audio/bgmPlayer";
import { soundEngine } from "../audio/soundEngine";
import { drawSymbolCanvas, SymbolSvg } from "../components/MusicNotation";
import { getSymbolMeta } from "../data/musicTheory";
import { RHYTHM_STAGES, type RhythmEvent } from "../data/rhythmPatterns";
import type { MasteryEntry, NoteSymbolId } from "../types/music";

interface RhythmGameProps {
  rhythmBest: {
    challengeScore: number;
    challengeCombo: number;
    melodyClears: Record<string, number>;
    beatQuizBest: number;
    stageClears?: Record<number, { bestScore: number; bestAccuracy: number }>;
  };
  symbolMastery?: Record<string, MasteryEntry>;
  /** ?game=rhythm&stage=7 처럼 링크로 열었을 때의 시작 단계 */
  initialStage?: number;
  onAddStars: (n: number) => void;
  onRecordStage: (stage: number, score: number, accuracy: number, combo: number) => void;
  onRecordBeatQuizBest: (score: number) => void;
  onSymbolResult?: (id: NoteSymbolId, correct: boolean) => void;
  onQuestEvent?: (questId: string) => void;
  onBurst: (el: HTMLElement | null) => void;
}

type EventOutcome = "pending" | "activeHold" | "perfect" | "good" | "short" | "miss" | "restOk" | "restFail";

interface RuntimeEvent extends RhythmEvent {
  outcome: EventOutcome;
  holdProgress: number; // 0..1
  holdStartedAtBeat?: number;
}

interface HitSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  max: number;
  glyph: string;
}

interface BeatQuestion {
  kind: "identify" | "add";
  prompt: string;
  symbols: NoteSymbolId[];
  answerLabel: string;
  choices: string[];
  explain: string;
}

const SYMBOL_QUIZ_POOL: NoteSymbolId[] = [
  "whole",
  "dottedHalf",
  "half",
  "dottedQuarter",
  "quarter",
  "eighth",
  "sixteenth",
  "triplet",
  "tie",
  "wholeRest",
  "halfRest",
  "quarterRest",
  "eighthRest",
  "sixteenthRest"
];

const ADD_QUIZ_TEMPLATES: Array<{
  symbols: NoteSymbolId[];
  ansLabel: string;
  choices: string[];
}> = [
  { symbols: ["quarter", "quarter"], ansLabel: "2박", choices: ["1박", "2박", "3박", "4박"] },
  { symbols: ["quarter", "half"], ansLabel: "3박", choices: ["2박", "3박", "4박", "5박"] },
  { symbols: ["half", "half"], ansLabel: "4박", choices: ["2박", "3박", "4박", "6박"] },
  { symbols: ["dottedHalf", "quarter"], ansLabel: "4박", choices: ["2박", "3박", "4박", "5박"] },
  { symbols: ["eighth", "eighth"], ansLabel: "1박", choices: ["½박", "1박", "2박", "3박"] },
  { symbols: ["sixteenth", "sixteenth"], ansLabel: "½박", choices: ["¼박", "½박", "1박", "2박"] },
  {
    symbols: ["sixteenth", "sixteenth", "sixteenth", "sixteenth"],
    ansLabel: "1박",
    choices: ["½박", "1박", "2박", "4박"]
  },
  {
    symbols: ["sixteenth", "sixteenth", "eighth"],
    ansLabel: "1박",
    choices: ["½박", "1박", "1½박", "2박"]
  },
  { symbols: ["half", "quarterRest"], ansLabel: "3박", choices: ["1박", "2박", "3박", "4박"] },
  { symbols: ["quarter", "halfRest"], ansLabel: "3박", choices: ["1박", "2박", "3박", "4박"] },
  { symbols: ["eighthRest", "eighth"], ansLabel: "1박", choices: ["½박", "1박", "1½박", "2박"] },
  { symbols: ["dottedQuarter", "eighth"], ansLabel: "2박", choices: ["1박", "1½박", "2박", "3박"] },
  { symbols: ["dottedHalf", "dottedQuarter"], ansLabel: "4½박", choices: ["3박", "4박", "4½박", "5박"] },
  { symbols: ["dottedQuarter", "quarter"], ansLabel: "2½박", choices: ["1½박", "2박", "2½박", "3박"] }
];

function formatBeats(b: number): string {
  if (b === 0.5) return "½박";
  if (b === 0.25) return "¼박";
  if (b === 1.5) return "1½박";
  if (b === 2.5) return "2½박";
  if (b === 3.5) return "3½박";
  if (b === 4.5) return "4½박";
  return `${b}박`;
}

function pickWeightedSymbol(
  symbolMastery?: Record<string, MasteryEntry>,
  excludeId?: NoteSymbolId | null
): NoteSymbolId {
  const pool = excludeId ? SYMBOL_QUIZ_POOL.filter((id) => id !== excludeId) : SYMBOL_QUIZ_POOL;
  if (!symbolMastery) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const weights = pool.map((id) => {
    const m = symbolMastery[id];
    if (!m || m.correct + m.wrong === 0) return 1.5;
    const acc = m.correct / (m.correct + m.wrong);
    if (m.wrong > m.correct || acc < 0.75) return 2.8;
    if (m.correct >= 3 && acc >= 0.85) return 1.0;
    return 1.6;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

function buildBeatQuestions(symbolMastery?: Record<string, MasteryEntry>): BeatQuestion[] {
  const qs: BeatQuestion[] = [];
  const shuffledAdd = [...ADD_QUIZ_TEMPLATES].sort(() => Math.random() - 0.5);
  let addCursor = 0;
  let lastIdentifySym: NoteSymbolId | null = null;

  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) {
      const sym = pickWeightedSymbol(symbolMastery, lastIdentifySym);
      lastIdentifySym = sym;
      const meta = getSymbolMeta(sym);
      const askBeat = i % 4 === 0;
      if (askBeat) {
        const allBeats = ["4박", "3박", "2박", "1½박", "1박", "½박", "¼박"];
        const ans = formatBeats(meta.beats);
        const distractors = allBeats
          .filter((b) => b !== ans)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        qs.push({
          kind: "identify",
          prompt: `이 ${meta.kind === "note" ? "음표" : "쉼표"}(${meta.name})는 몇 박일까요?`,
          symbols: [sym],
          answerLabel: ans,
          choices: [ans, ...distractors].sort(() => Math.random() - 0.5),
          explain: `${meta.name} — ${meta.tip}`
        });
      } else {
        const sameKind = SYMBOL_QUIZ_POOL.filter(
          (id) => getSymbolMeta(id).kind === meta.kind && id !== sym
        );
        const distractors = sameKind
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map((id) => getSymbolMeta(id).name);
        qs.push({
          kind: "identify",
          prompt: `이 ${meta.kind === "note" ? "음표" : "쉼표"}의 이름은 무엇일까요?`,
          symbols: [sym],
          answerLabel: meta.name,
          choices: [meta.name, ...distractors].sort(() => Math.random() - 0.5),
          explain: `${meta.name} — ${meta.tip}`
        });
      }
    } else {
      const tpl = shuffledAdd[addCursor % shuffledAdd.length];
      addCursor++;
      const expr = tpl.symbols
        .map((id) => {
          const m = getSymbolMeta(id);
          return `${m.name}(${formatBeats(m.beats)})`;
        })
        .join(" + ");
      qs.push({
        kind: "add",
        prompt: "모두 더하면 몇 박일까요?",
        symbols: [...tpl.symbols],
        answerLabel: tpl.ansLabel,
        choices: [...tpl.choices],
        explain: `${expr} = ${tpl.ansLabel}!`
      });
    }
  }
  return qs;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function RhythmGame({
  rhythmBest,
  symbolMastery,
  initialStage,
  onAddStars,
  onRecordStage,
  onRecordBeatQuizBest,
  onSymbolResult,
  onQuestEvent,
  onBurst
}: RhythmGameProps) {
  const safeStart =
    initialStage && initialStage >= 1 && initialStage <= RHYTHM_STAGES.length ? initialStage : 1;
  const [subTab, setSubTab] = useState<"playalong" | "quiz">("playalong");
  const [stageNum, setStageNum] = useState(safeStart);
  const [stagePage, setStagePage] = useState<0 | 1 | 2>(
    () => Math.floor((safeStart - 1) / 10) as 0 | 1 | 2
  );
  const [tempoScale, setTempoScale] = useState<0.85 | 1 | 1.15>(1);
  const [showSyllables, setShowSyllables] = useState(true);

  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [measureNow, setMeasureNow] = useState(0);
  const [beatPulse, setBeatPulse] = useState(0);
  const [leftPressed, setLeftPressed] = useState(false);
  const [rightPressed, setRightPressed] = useState(false);
  const [overlay, setOverlay] = useState<{
    visible: boolean;
    title: string;
    sub: string;
  }>({
    visible: true,
    title: RHYTHM_STAGES[safeStart - 1].title,
    sub: RHYTHM_STAGES[safeStart - 1].desc
  });
  const [msg, setMsg] = useState("유튜브 리듬 따라치기처럼 박자 길이에 맞춰 톡! / 꾹~ / 쉿! 해보세요.");

  // Beat quiz state
  const [questions, setQuestions] = useState<BeatQuestion[]>(() => buildBeatQuestions(symbolMastery));
  const [qIdx, setQIdx] = useState(0);
  const [qScore, setQScore] = useState(0);
  const [qAnswered, setQAnswered] = useState<string | null>(null);
  const [qDone, setQDone] = useState(false);
  const [qMsg, setQMsg] = useState("16분음표부터 온음표·쉼표까지 이름과 박자를 맞혀보세요!");

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftPadRef = useRef<HTMLButtonElement | null>(null);
  const rightPadRef = useRef<HTMLButtonElement | null>(null);
  const quizStageRef = useRef<HTMLDivElement | null>(null);

  const activePointersRef = useRef<Set<string>>(new Set());
  const activeHoldStopRef = useRef<(() => void) | null>(null);
  const activeHoldIdRef = useRef<number | null>(null);
  const lastTapVisualUntilRef = useRef<number>(0);
  const quizTimerRef = useRef<number | null>(null);

  const clearQuizTimer = useCallback(() => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
  }, []);

  const showSyllablesRef = useRef(showSyllables);
  showSyllablesRef.current = showSyllables;
  const onSymbolResultRef = useRef(onSymbolResult);
  onSymbolResultRef.current = onSymbolResult;
  const onQuestEventRef = useRef(onQuestEvent);
  onQuestEventRef.current = onQuestEvent;

  const engRef = useRef({
    running: false,
    stage: safeStart,
    bpm: 92,
    beat0AudioTime: 0,
    totalBeats: 32,
    totalMeasures: 8,
    events: [] as RuntimeEvent[],
    sparks: [] as HitSpark[],
    score: 0,
    combo: 0,
    bestCombo: 0,
    judgedCount: 0,
    hitCount: 0,
    lastBeatPulse: -1,
    lastMeasure: -1,
    judgeText: "",
    judgeColor: "#ffffff",
    judgeUntil: 0,
    w: 620,
    h: 250
  });

  const stopHoldSound = useCallback(() => {
    if (activeHoldStopRef.current) {
      activeHoldStopRef.current();
      activeHoldStopRef.current = null;
    }
    activeHoldIdRef.current = null;
  }, []);

  const stopHighway = useCallback(
    (showOverlayBox: boolean, overlayTitle?: string, overlaySub?: string) => {
      engRef.current.running = false;
      activePointersRef.current.clear();
      setLeftPressed(false);
      setRightPressed(false);
      stopHoldSound();
      bgmPlayer.stop();
      setRunning(false);
      if (showOverlayBox) {
        const st = RHYTHM_STAGES[engRef.current.stage - 1];
        setOverlay({
          visible: true,
          title: overlayTitle ?? st.title,
          sub: overlaySub ?? st.desc
        });
      }
    },
    [stopHoldSound]
  );

  const resizeCanvas = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    engRef.current.w = w;
    engRef.current.h = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  const showJudge = useCallback((text: string, color: string) => {
    const eng = engRef.current;
    eng.judgeText = text;
    eng.judgeColor = color;
    eng.judgeUntil = performance.now() + 700;
  }, []);

  const spawnSparks = useCallback((x: number, y: number, color: string, count: number) => {
    const glyphs = ["★", "♪", "✦"];
    const eng = engRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 140;
      eng.sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        color: Math.random() < 0.65 ? color : "#ffd34d",
        life: 0,
        max: 0.45 + Math.random() * 0.25,
        glyph: glyphs[i % glyphs.length]
      });
    }
  }, []);

  const selectStage = useCallback(
    (num: number) => {
      stopHighway(true);
      engRef.current.stage = num;
      const st = RHYTHM_STAGES[num - 1];
      setStageNum(num);
      setStagePage(Math.floor((num - 1) / 10) as 0 | 1 | 2);
      setScore(0);
      setCombo(0);
      setAccuracy(100);
      setMeasureNow(0);
      setOverlay({
        visible: true,
        title: st.title,
        sub: st.desc
      });
      setMsg(`${st.title} · ${st.sub}`);
    },
    [stopHighway]
  );

  const finishStage = useCallback(() => {
    const eng = engRef.current;
    const finalScore = eng.score;
    const finalBest = eng.bestCombo;
    const acc =
      eng.judgedCount > 0 ? Math.round((eng.hitCount / eng.judgedCount) * 100) : 100;
    const stNum = eng.stage;

    stopHighway(false);
    setAccuracy(acc);

    const stars = acc >= 90 ? 4 : acc >= 75 ? 3 : acc >= 50 ? 2 : finalScore > 0 ? 1 : 0;
    if (stars > 0) onAddStars(stars);
    onRecordStage(stNum, finalScore, acc, finalBest);
    onQuestEventRef.current?.("rhythm_clear");
    soundEngine.playFanfare();
    onBurst(wrapRef.current);

    setOverlay({
      visible: true,
      title:
        stNum === RHYTHM_STAGES.length
          ? `30단계 리듬 신화 완주! ${finalScore}점 (${acc}%) 🌌👑`
          : `완주! ${finalScore}점 (${acc}%) ★`,
      sub: `최고 ${finalBest}콤보 · 별 ${stars}개를 받았어요! 다음 단계나 빠른 템포에도 도전해 보세요.`
    });
    setMsg(
      acc >= 85
        ? "박자 감각이 정말 정확해요! ★★★"
        : "잘했어요! 말하기(타·티·티카·쉿)를 따라 말하며 치면 더 정확해져요 ♪"
    );
  }, [onAddStars, onBurst, onRecordStage, stopHighway]);

  const startHighway = () => {
    soundEngine.ensureAudio();
    resizeCanvas();

    const st = RHYTHM_STAGES[stageNum - 1];
    const effectiveBpm = Math.round(st.bpm * tempoScale);
    const beatSec = 60 / effectiveBpm;
    const audioNow = soundEngine.getCurrentTime();
    // 4-beat count-in starts immediately after 0.12s buffer
    const countStart = audioNow + 0.12;
    const beat0 = countStart + beatSec * 4;

    for (let c = 0; c < 4; c++) {
      soundEngine.playMetronome(c === 0, countStart - audioNow + c * beatSec);
    }

    const eng = engRef.current;
    eng.running = true;
    eng.stage = stageNum;
    eng.bpm = effectiveBpm;
    eng.beat0AudioTime = beat0;
    eng.totalBeats = st.totalBeats;
    eng.totalMeasures = st.measures;
    eng.events = st.events.map((ev) => ({
      ...ev,
      outcome: "pending",
      holdProgress: 0
    }));
    eng.sparks = [];
    eng.score = 0;
    eng.combo = 0;
    eng.bestCombo = 0;
    eng.judgedCount = 0;
    eng.hitCount = 0;
    eng.lastBeatPulse = -1;
    eng.lastMeasure = -1;
    eng.judgeText = "";

    setScore(0);
    setCombo(0);
    setAccuracy(100);
    setMeasureNow(0);
    setBeatPulse(0);
    setOverlay((prev) => ({ ...prev, visible: false }));
    setMsg("하나·둘·셋·넷 구령 뒤에 시작해요! 톡! 꾹~ 쉿! 리듬을 타보세요.");
    setRunning(true);

    bgmPlayer.playSynced("rhythm", effectiveBpm, beat0);
    wrapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Trigger pad press / release
  const handlePadPress = useCallback(() => {
    soundEngine.ensureAudio();
    lastTapVisualUntilRef.current = performance.now() + 130;

    const eng = engRef.current;
    if (!eng.running) {
      soundEngine.playRhythmTap("quarter");
      return;
    }

    const beatSec = 60 / eng.bpm;
    const audioNow = soundEngine.getCurrentTime();
    const nowBeat = (audioNow - eng.beat0AudioTime) / beatSec;

    // 1. First find the earliest pending tap/hold note within the timing window
    //    (prevents fast 16th-note / triplet taps from skipping ahead and stealing the next note)
    let candidate: RuntimeEvent | null = null;
    let bestAbsSec = 999;
    for (const ev of eng.events) {
      if (ev.kind === "rest" || ev.outcome !== "pending") continue;
      const diffSec = (nowBeat - ev.startBeat) * beatSec;
      const earlySec = Math.min(0.15, beatSec * 0.42);
      const lateSec = Math.min(0.22, beatSec * 0.62);
      const inWindow =
        ev.symbol === "sixteenth" || ev.symbol === "triplet"
          ? diffSec >= -earlySec && diffSec <= lateSec
          : Math.abs(diffSec) <= 0.22;
      if (inWindow) {
        if (!candidate || ev.startBeat < candidate.startBeat) {
          candidate = ev;
          bestAbsSec = Math.abs(diffSec);
        }
      }
    }

    // 2. Only check active rest zone if no pending note matched
    if (!candidate) {
      const activeRest = eng.events.find((ev) => {
        if (ev.kind !== "rest" || ev.outcome !== "pending") return false;
        const padStart = ev.beats <= 0.25 ? 0.06 : ev.beats <= 0.5 ? 0.12 : 0.15;
        const padEnd = ev.beats <= 0.25 ? 0.06 : ev.beats <= 0.5 ? 0.14 : 0.18;
        return nowBeat >= ev.startBeat + padStart && nowBeat <= ev.startBeat + ev.beats - padEnd;
      });
      if (activeRest) {
        activeRest.outcome = "restFail";
        onSymbolResultRef.current?.(activeRest.symbol, false);
        eng.judgedCount++;
        eng.combo = 0;
        setCombo(0);
        setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));
        soundEngine.playRestFail();
        showJudge("앗! 쉼표예요, 쉬어요!", "#fb7185");
        return;
      }

      soundEngine.playTone(392, 0, 0.16, 0.14, "marimba");
      showJudge("조금만 기다려요", "#c9d2ff");
      return;
    }

    const hitX = Math.min(115, eng.w * 0.22);
    const laneY = eng.h * 0.56;
    const meta = getSymbolMeta(candidate.symbol);

    if (candidate.kind === "tap") {
      const perfect = bestAbsSec <= 0.11;
      candidate.outcome = perfect ? "perfect" : "good";
      eng.judgedCount++;
      eng.hitCount++;
      eng.combo++;
      eng.bestCombo = Math.max(eng.bestCombo, eng.combo);
      eng.score += perfect ? 100 : 60;
      setScore(eng.score);
      setCombo(eng.combo);
      setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));

      soundEngine.playRhythmTap(candidate.symbol);
      onSymbolResultRef.current?.(candidate.symbol, true);
      spawnSparks(hitX, laneY, meta.color, perfect ? 10 : 6);
      showJudge(perfect ? "완벽해요! ★" : "좋아요! ♪", perfect ? "#ffd34d" : "#ffffff");
    } else {
      // Hold note (half 2 beats or whole 4 beats)
      stopHoldSound();
      candidate.outcome = "activeHold";
      candidate.holdStartedAtBeat = nowBeat;
      activeHoldIdRef.current = candidate.id;
      activeHoldStopRef.current = soundEngine.startHoldTone(candidate.symbol);
      spawnSparks(hitX, laneY, meta.color, 7);
      showJudge(`꾹~ ${candidate.beats}박 누르고 있기!`, "#38bdf8");
    }
  }, [showJudge, spawnSparks, stopHoldSound]);

  const handlePadRelease = useCallback(() => {
    const eng = engRef.current;
    if (activeHoldIdRef.current === null) return;
    const holdId = activeHoldIdRef.current;
    const ev = eng.events.find((item) => item.id === holdId);
    stopHoldSound();

    if (!ev || ev.outcome !== "activeHold") return;

    const beatSec = 60 / eng.bpm;
    const nowBeat = (soundEngine.getCurrentTime() - eng.beat0AudioTime) / beatSec;
    const heldRatio = Math.max(0, Math.min(1, (nowBeat - ev.startBeat) / ev.beats));

    eng.judgedCount++;
    eng.hitCount++;
    eng.combo++;
    eng.bestCombo = Math.max(eng.bestCombo, eng.combo);

    if (heldRatio >= 0.65) {
      ev.outcome = "perfect";
      ev.holdProgress = 1;
      onSymbolResultRef.current?.(ev.symbol, true);
      const bonus = ev.symbol === "whole" ? 220 : 160;
      eng.score += bonus;
      soundEngine.playRestSuccess();
      showJudge("꾹~ 완벽! ★★", "#ffd34d");
    } else {
      ev.outcome = "short";
      ev.holdProgress = heldRatio;
      eng.score += 70;
      showJudge("조금 짧았어요 ♪", "#a5f3fc");
    }
    setScore(eng.score);
    setCombo(eng.combo);
    setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));
  }, [showJudge, stopHoldSound]);

  const acquireInput = useCallback(
    (key: string, side: "left" | "right") => {
      if (activePointersRef.current.has(key)) return;
      activePointersRef.current.add(key);
      if (side === "left") setLeftPressed(true);
      else setRightPressed(true);
      handlePadPress();
    },
    [handlePadPress]
  );

  const releaseInput = useCallback(
    (key: string, side: "left" | "right") => {
      if (!activePointersRef.current.has(key)) return;
      activePointersRef.current.delete(key);
      if (side === "left") setLeftPressed(false);
      else setRightPressed(false);
      if (activePointersRef.current.size === 0) {
        handlePadRelease();
      }
    },
    [handlePadRelease]
  );

  // Keyboard support (F / Space = left pad, J / Enter = right pad)
  useEffect(() => {
    if (subTab !== "playalong") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const code = e.code;
      if (code === "KeyF" || code === "Space" || code === "KeyD") {
        e.preventDefault();
        acquireInput(`key:${code}`, "left");
      } else if (code === "KeyJ" || code === "KeyK" || code === "Enter") {
        e.preventDefault();
        acquireInput(`key:${code}`, "right");
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === "KeyF" || code === "Space" || code === "KeyD") {
        releaseInput(`key:${code}`, "left");
      } else if (code === "KeyJ" || code === "KeyK" || code === "Enter") {
        releaseInput(`key:${code}`, "right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [acquireInput, releaseInput, subTab]);

  // Prevent browser long-press context menu / selection on drum pads and highway canvas
  useEffect(() => {
    if (subTab !== "playalong") return;
    const targets = [canvasRef.current, leftPadRef.current, rightPadRef.current].filter(
      (el): el is HTMLButtonElement | HTMLCanvasElement => el !== null
    );
    const prevent = (e: Event) => e.preventDefault();
    for (const el of targets) {
      el.addEventListener("touchstart", prevent, { passive: false });
      el.addEventListener("contextmenu", prevent);
    }
    return () => {
      for (const el of targets) {
        el.removeEventListener("touchstart", prevent);
        el.removeEventListener("contextmenu", prevent);
      }
    };
  }, [subTab]);

  // Visibility auto-pause & unmount cleanup
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && engRef.current.running) {
        stopHighway(true, "잠깐 멈췄어요", "다른 화면으로 이동해서 일시정지됐어요. 다시 시작해 주세요!");
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearQuizTimer();
      stopHighway(false);
    };
  }, [clearQuizTimer, stopHighway]);

  // BGM handling for quiz sub-tab
  useEffect(() => {
    if (subTab === "quiz") {
      stopHighway(false);
      if (!qDone) {
        bgmPlayer.play("rhythm", 104);
      } else {
        bgmPlayer.stop();
      }
    }
  }, [qDone, stopHighway, subTab]);

  // 60fps Canvas highway loop
  useEffect(() => {
    if (subTab !== "playalong") return;
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    let rafId = 0;

    const frame = (nowPerf: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const eng = engRef.current;

      if (canvas && ctx && eng.w > 0 && eng.h > 0) {
        const w = eng.w;
        const h = eng.h;
        const hitX = Math.min(115, w * 0.22);
        const laneY = h * 0.56;
        const pxPerBeat = Math.max(128, Math.min(168, w * 0.24));
        const beatSec = 60 / eng.bpm;

        let nowBeat = 0;
        if (eng.running) {
          const audioNow = soundEngine.getCurrentTime();
          nowBeat = (audioNow - eng.beat0AudioTime) / beatSec;

          // Update beat pulse lamps & measure counter
          if (nowBeat >= 0) {
            const pulseIdx = Math.floor(nowBeat) % 4;
            if (pulseIdx !== eng.lastBeatPulse) {
              eng.lastBeatPulse = pulseIdx;
              setBeatPulse(pulseIdx);
            }
            const curMeasure = Math.min(eng.totalMeasures, Math.floor(nowBeat / 4) + 1);
            if (curMeasure !== eng.lastMeasure) {
              eng.lastMeasure = curMeasure;
              setMeasureNow(curMeasure);
            }
          }

          // Judge automatic completions / misses
          for (const ev of eng.events) {
            const missWindowSec =
              ev.symbol === "sixteenth" || ev.symbol === "triplet"
                ? Math.min(0.22, beatSec * 0.64)
                : 0.23;
            if (ev.outcome === "pending") {
              if (ev.kind === "rest") {
                if (nowBeat > ev.startBeat + ev.beats - 0.1) {
                  ev.outcome = "restOk";
                  onSymbolResultRef.current?.(ev.symbol, true);
                  eng.judgedCount++;
                  eng.hitCount++;
                  eng.combo++;
                  eng.bestCombo = Math.max(eng.bestCombo, eng.combo);
                  eng.score += 50;
                  setScore(eng.score);
                  setCombo(eng.combo);
                  setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));
                  soundEngine.playRestSuccess();
                  showJudge("쉿! 잘 쉬었어요 ★", "#86efac");
                }
              } else if (nowBeat > ev.startBeat + missWindowSec / beatSec) {
                ev.outcome = "miss";
                onSymbolResultRef.current?.(ev.symbol, false);
                eng.judgedCount++;
                eng.combo = 0;
                setCombo(0);
                setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));
                showJudge("놓쳤어요!", "#fda4af");
              }
            } else if (ev.outcome === "activeHold") {
              const prog = Math.max(0, Math.min(1, (nowBeat - ev.startBeat) / ev.beats));
              ev.holdProgress = prog;
              if (nowBeat >= ev.startBeat + ev.beats - 0.08) {
                ev.outcome = "perfect";
                ev.holdProgress = 1;
                onSymbolResultRef.current?.(ev.symbol, true);
                stopHoldSound();
                eng.judgedCount++;
                eng.hitCount++;
                eng.combo++;
                eng.bestCombo = Math.max(eng.bestCombo, eng.combo);
                const bonus = ev.symbol === "whole" ? 220 : 160;
                eng.score += bonus;
                setScore(eng.score);
                setCombo(eng.combo);
                setAccuracy(Math.round((eng.hitCount / eng.judgedCount) * 100));
                soundEngine.playRestSuccess();
                spawnSparks(hitX, laneY, "#ffd34d", 14);
                showJudge("꾹~ 완벽! ★★", "#ffd34d");
              }
            }
          }

          if (nowBeat >= eng.totalBeats + 1.0) {
            finishStage();
          }
        }

        // Update hit sparks
        const dt = 0.016;
        eng.sparks = eng.sparks.filter((sp) => {
          sp.life += dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 240 * dt;
          return sp.life < sp.max;
        });

        // --- DRAW HIGHWAY ---
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, "#171c3d");
        bgGrad.addColorStop(1, "#272d5e");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Track ribbon behind notes
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fillRect(0, laneY - 46, w, 92);
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, laneY - 46);
        ctx.lineTo(w, laneY - 46);
        ctx.moveTo(0, laneY + 46);
        ctx.lineTo(w, laneY + 46);
        ctx.stroke();

        // Measure & beat grid lines
        const minBeatVisible = Math.floor(nowBeat - 2);
        const maxBeatVisible = Math.ceil(nowBeat + (w - hitX) / pxPerBeat + 2);
        for (let b = Math.max(0, minBeatVisible); b <= Math.min(eng.totalBeats, maxBeatVisible); b++) {
          const x = hitX + (b - nowBeat) * pxPerBeat;
          const isMeasure = b % 4 === 0;
          ctx.strokeStyle = isMeasure ? "rgba(255,211,77,0.55)" : "rgba(255,255,255,0.13)";
          ctx.lineWidth = isMeasure ? 3 : 1.5;
          ctx.beginPath();
          ctx.moveTo(x, 38);
          ctx.lineTo(x, h - 22);
          ctx.stroke();

          if (isMeasure && b < eng.totalBeats) {
            ctx.fillStyle = "rgba(255,211,77,0.85)";
            ctx.font = '700 12px "Noto Sans KR", sans-serif';
            ctx.textAlign = "left";
            ctx.fillText(`${Math.floor(b / 4) + 1}마디`, x + 6, 52);
          }
        }

        // Top bouncing beat ball (YouTube Rhythm Play-Along cue!)
        const activeBeatFrac = eng.running ? ((nowBeat % 1) + 1) % 1 : 0;
        const hopHeight = Math.sin(Math.PI * activeBeatFrac) * 20;
        const currentBeatNumber = eng.running ? (((Math.floor(nowBeat) % 4) + 4) % 4) + 1 : 1;
        const ballY = 32 - hopHeight;

        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        roundedRect(ctx, hitX - 46, 12, 92, 26, 13);
        ctx.fill();
        [1, 2, 3, 4].forEach((bn, idx) => {
          const bx = hitX - 30 + idx * 20;
          ctx.fillStyle = eng.running && bn === currentBeatNumber ? "#ffd34d" : "rgba(255,255,255,0.4)";
          ctx.font = '700 13px "Jua", "Noto Sans KR", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(bn), bx, 25);
        });
        ctx.fillStyle = "#ffd34d";
        ctx.shadowColor = "#ffd34d";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(hitX - 30 + (currentBeatNumber - 1) * 20, ballY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Hit zone target circle
        const isVisPressed =
          activePointersRef.current.size > 0 || nowPerf < lastTapVisualUntilRef.current;
        ctx.save();
        ctx.strokeStyle = isVisPressed ? "#ffd34d" : "rgba(255,255,255,0.85)";
        ctx.lineWidth = isVisPressed ? 5 : 3.5;
        ctx.fillStyle = isVisPressed ? "rgba(255,211,77,0.24)" : "rgba(255,255,255,0.08)";
        ctx.beginPath();
        ctx.arc(hitX, laneY, isVisPressed ? 31 : 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Draw proper beamed stems & bars for 8th pairs, 16th groups & triplets (no duplicate flags or triplet glyphs!)
        const beamTags = ["eighthPair", "sixteenthQuad", "sixteenthPair", "triplet"];
        for (let i = 0; i < eng.events.length; i++) {
          const ev = eng.events[i];
          if (ev.groupPos === 0 && ev.groupTag && beamTags.includes(ev.groupTag)) {
            const isSixteenthGroup =
              ev.groupTag === "sixteenthQuad" || ev.groupTag === "sixteenthPair";
            const count =
              ev.groupTag === "sixteenthQuad"
                ? 4
                : ev.groupTag === "triplet"
                  ? 3
                  : 2;
            const last = eng.events[i + count - 1];
            if (!last) continue;
            const firstX = hitX + (ev.startBeat - nowBeat) * pxPerBeat;
            const lastX = hitX + (last.startBeat - nowBeat) * pxPerBeat;
            if (lastX < -60 || firstX > w + 60) continue;

            const stemOff = isSixteenthGroup ? 6 : 8;
            const beamTopY = isSixteenthGroup ? laneY - 37 : laneY - 36;
            const meta = getSymbolMeta(ev.symbol);

            ctx.save();
            ctx.strokeStyle = meta.color;
            ctx.lineCap = "round";

            // Individual stems from noteheads up to the beam bar
            ctx.lineWidth = 2.8;
            for (let k = 0; k < count; k++) {
              const member = eng.events[i + k];
              if (!member) continue;
              const mx = hitX + (member.startBeat - nowBeat) * pxPerBeat;
              ctx.globalAlpha =
                member.outcome === "perfect" || member.outcome === "good"
                  ? 0.28
                  : member.outcome === "miss"
                    ? 0.45
                    : 1;
              ctx.beginPath();
              ctx.moveTo(mx + stemOff, laneY - 2);
              ctx.lineTo(mx + stemOff, beamTopY);
              ctx.stroke();
            }

            // Connecting beam bar(s)
            ctx.globalAlpha = 0.92;
            ctx.lineWidth = isSixteenthGroup ? 4.2 : 5;
            ctx.beginPath();
            ctx.moveTo(firstX + stemOff, beamTopY);
            ctx.lineTo(lastX + stemOff, beamTopY);
            ctx.stroke();
            if (isSixteenthGroup) {
              ctx.beginPath();
              ctx.moveTo(firstX + stemOff, laneY - 30);
              ctx.lineTo(lastX + stemOff, laneY - 30);
              ctx.stroke();
            }
            if (ev.groupTag === "triplet") {
              ctx.fillStyle = meta.color;
              ctx.font = '700 13px "Jua", "Noto Sans KR", sans-serif';
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("3", (firstX + lastX) / 2 + stemOff, laneY - 48);
            }
            ctx.restore();
          }
        }

        // Draw notes, hold ribbons, and rests
        for (const ev of eng.events) {
          const startX = hitX + (ev.startBeat - nowBeat) * pxPerBeat;
          const endX = hitX + (ev.startBeat + ev.beats - nowBeat) * pxPerBeat;
          if (endX < -80 || startX > w + 80) continue;

          const meta = getSymbolMeta(ev.symbol);
          const faded =
            ev.outcome === "perfect" ||
            ev.outcome === "good" ||
            ev.outcome === "short" ||
            ev.outcome === "restOk";
          const missed = ev.outcome === "miss" || ev.outcome === "restFail";

          ctx.save();
          if (faded) ctx.globalAlpha = 0.28;
          else if (missed) ctx.globalAlpha = 0.45;

          if (ev.kind === "rest") {
            const boxW = Math.max(38, ev.beats * pxPerBeat - 10);
            const boxX = startX + 2;
            const boxY = laneY - 32;
            const boxH = 64;
            roundedRect(ctx, boxX, boxY, boxW, boxH, 16);
            ctx.fillStyle =
              ev.outcome === "restFail" ? "rgba(251,113,133,0.3)" : "rgba(148,163,184,0.22)";
            ctx.fill();
            ctx.strokeStyle =
              ev.outcome === "restFail" ? "#fb7185" : "rgba(203,213,225,0.6)";
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 5]);
            ctx.stroke();
            ctx.setLineDash([]);

            drawSymbolCanvas(
              ctx,
              boxX + boxW / 2,
              laneY - 3,
              ev.symbol,
              0.68,
              ev.outcome === "restFail" ? "#fb7185" : "#e2e8f0",
              false
            );

            if (showSyllablesRef.current) {
              ctx.fillStyle = "#e2e8f0";
              ctx.font = '700 13px "Jua", "Noto Sans KR", sans-serif';
              ctx.textAlign = "center";
              ctx.fillText(ev.syllable, boxX + boxW / 2, laneY + 46);
            }
          } else if (ev.kind === "hold") {
            const ribbonW = Math.max(64, ev.beats * pxPerBeat - 14);
            const ribbonH = 44;
            // Sustain ribbon bar
            roundedRect(ctx, startX, laneY - ribbonH / 2, ribbonW, ribbonH, 22);
            ctx.fillStyle = "rgba(15,23,42,0.72)";
            ctx.fill();
            ctx.strokeStyle = meta.color;
            ctx.lineWidth = 3;
            ctx.stroke();

            // Active hold fill
            if (ev.holdProgress > 0) {
              const fillW = Math.max(24, ribbonW * ev.holdProgress);
              roundedRect(ctx, startX, laneY - ribbonH / 2, fillW, ribbonH, 22);
              ctx.fillStyle = "rgba(255,211,77,0.45)";
              ctx.fill();
            }

            // Label inside hold bar
            ctx.fillStyle = "#ffffff";
            ctx.font = '700 14px "Jua", "Noto Sans KR", sans-serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`꾹~ ${ev.beats}박`, startX + ribbonW * 0.56, laneY);

            // Note head circle
            ctx.fillStyle = "#11183c";
            ctx.beginPath();
            ctx.arc(startX, laneY, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = ev.outcome === "activeHold" ? "#ffd34d" : meta.color;
            ctx.lineWidth = 4;
            ctx.stroke();

            drawSymbolCanvas(ctx, startX - 2, laneY + 8, ev.symbol, 0.54, meta.color, false);

            if (showSyllablesRef.current) {
              ctx.fillStyle = "#ffd34d";
              ctx.font = '700 13.5px "Jua", "Noto Sans KR", sans-serif';
              ctx.textAlign = "center";
              ctx.fillText(ev.syllable, startX + ribbonW * 0.4, laneY + 46);
            }
          } else {
            // Tap note (quarter, eighth, sixteenth, triplet)
            const isBeamed = Boolean(ev.groupTag && beamTags.includes(ev.groupTag));
            const radius =
              ev.symbol === "sixteenth" ? 15 : ev.symbol === "eighth" || ev.symbol === "triplet" ? 20 : 25;
            ctx.fillStyle = "#11183c";
            ctx.beginPath();
            ctx.arc(startX, laneY, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = meta.color;
            ctx.lineWidth = ev.symbol === "sixteenth" ? 3 : 3.5;
            ctx.stroke();

            if (isBeamed) {
              // Beamed 8th/16th/triplet notes draw a clean notehead ellipse inside the circle (connected to upper beams)
              ctx.fillStyle = meta.color;
              ctx.beginPath();
              ctx.ellipse(
                startX,
                laneY + 1,
                ev.symbol === "sixteenth" ? 7 : 8.5,
                ev.symbol === "sixteenth" ? 5 : 6,
                -0.3,
                0,
                Math.PI * 2
              );
              ctx.fill();
            } else {
              drawSymbolCanvas(
                ctx,
                startX - 2,
                laneY + 7,
                ev.symbol,
                ev.symbol === "sixteenth" ? 0.42 : ev.symbol === "eighth" ? 0.46 : 0.5,
                meta.color,
                false
              );
            }

            if (showSyllablesRef.current) {
              ctx.fillStyle = "#ffffff";
              ctx.font =
                ev.symbol === "sixteenth"
                  ? '700 12px "Jua", "Noto Sans KR", sans-serif'
                  : '700 13.5px "Jua", "Noto Sans KR", sans-serif';
              ctx.textAlign = "center";
              ctx.fillText(ev.syllable, startX, laneY + 46);
            }
          }
          ctx.restore();
        }

        // Sparks
        for (const sp of eng.sparks) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - sp.life / sp.max);
          ctx.fillStyle = sp.color;
          ctx.font = '20px "Noto Sans KR", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(sp.glyph, sp.x, sp.y);
          ctx.restore();
        }

        // Count-in big cue
        if (eng.running && nowBeat < 0) {
          const countIdx = Math.max(0, Math.min(3, 4 + Math.floor(nowBeat)));
          const labels = ["하나!", "둘!", "셋!", "넷!"];
          ctx.save();
          ctx.fillStyle = "#ffd34d";
          ctx.font = '44px "Jua", "Noto Sans KR", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.shadowColor = "rgba(0,0,0,0.6)";
          ctx.shadowBlur = 12;
          ctx.fillText(labels[countIdx], w * 0.56, h * 0.5);
          ctx.restore();
        }

        // Judgement banner
        if (nowPerf < eng.judgeUntil && eng.judgeText) {
          ctx.save();
          ctx.fillStyle = eng.judgeColor;
          ctx.font = '26px "Jua", "Noto Sans KR", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.shadowColor = "rgba(0,0,0,0.65)";
          ctx.shadowBlur = 8;
          ctx.fillText(eng.judgeText, Math.min(w * 0.58, hitX + 145), 62);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [finishStage, resizeCanvas, showJudge, spawnSparks, stopHoldSound, subTab]);

  // Beat Quiz handlers
  const restartQuiz = () => {
    clearQuizTimer();
    soundEngine.ensureAudio();
    bgmPlayer.play("rhythm", 104);
    setQuestions(buildBeatQuestions(symbolMastery));
    setQIdx(0);
    setQScore(0);
    setQAnswered(null);
    setQDone(false);
    setQMsg("16분음표부터 온음표·쉼표까지 이름과 박자를 맞혀보세요!");
  };

  const handleQuizChoice = (choice: string) => {
    if (qAnswered !== null || qDone) return;
    clearQuizTimer();
    soundEngine.ensureAudio();
    bgmPlayer.play("rhythm", 104);
    const q = questions[qIdx];
    setQAnswered(choice);
    const correct = choice === q.answerLabel;

    let nextScore = qScore;
    for (const sym of q.symbols) {
      onSymbolResultRef.current?.(sym, correct);
    }
    if (correct) {
      nextScore = qScore + 1;
      setQScore(nextScore);
      onAddStars(1);
      soundEngine.playWhiteNote(4, 0, 0.6);
      setQMsg(`정답! ${q.explain}`);
    } else {
      soundEngine.playWrong();
      setQMsg(`아쉬워요! 정답은 '${q.answerLabel}'이에요. (${q.explain})`);
    }

    quizTimerRef.current = window.setTimeout(() => {
      quizTimerRef.current = null;
      if (qIdx + 1 >= questions.length) {
        setQDone(true);
        onRecordBeatQuizBest(nextScore);
        onQuestEventRef.current?.("quiz_finish");
        if (nextScore >= 8) {
          onAddStars(2);
          soundEngine.playFanfare();
          onBurst(quizStageRef.current);
        }
      } else {
        setQIdx((prev) => prev + 1);
        setQAnswered(null);
        setQMsg("다음 문제! 차근차근 세어보세요.");
      }
    }, 1200);
  };

  const currentQuestion = questions[qIdx];
  const currentStageDef = RHYTHM_STAGES[stageNum - 1];
  const stageClears = rhythmBest.stageClears ?? {};

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>리듬 &amp; 박자 트레이닝</h2>
          <p className="lead" style={{ margin: 0 }}>
            경쾌한 비트에 맞춰 <b>16분·8분·4분·2분·온음표, 점음표·셋잇단·당김음과 쉼표</b>를
            익히는 무한 신화급 <b>30단계</b>!
          </p>
        </div>
        <div className="seg" role="group" aria-label="리듬 놀이 고르기">
          <button
            type="button"
            className={subTab === "playalong" ? "active" : ""}
            onClick={() => {
              clearQuizTimer();
              setSubTab("playalong");
            }}
          >
            🥁 리듬 따라 치기
          </button>
          <button
            type="button"
            className={subTab === "quiz" ? "active" : ""}
            onClick={() => {
              stopHighway(true);
              setSubTab("quiz");
            }}
          >
            ⏱ 박자·쉼표 퀴즈
          </button>
        </div>
      </div>

      {subTab === "playalong" ? (
        <>
          <div className="stage-page-tabs" role="tablist" aria-label="리듬 단계 구간 고르기">
            {[
              { page: 0 as const, label: "1~10 기초·응용", mythic: false },
              { page: 1 as const, label: "11~20 테트리스", mythic: false },
              { page: 2 as const, label: "21~30 🌌 신화·무한", mythic: true }
            ].map((p) => {
              const clearedCnt = RHYTHM_STAGES.slice(p.page * 10, p.page * 10 + 10).filter((st) =>
                Boolean(stageClears[st.stage])
              ).length;
              return (
                <button
                  key={p.page}
                  type="button"
                  role="tab"
                  aria-selected={stagePage === p.page}
                  className={`stage-page-tab${p.mythic ? " page-mythic" : ""}${stagePage === p.page ? " active" : ""}`}
                  onClick={() => {
                    soundEngine.ensureAudio();
                    setStagePage(p.page);
                  }}
                >
                  <span>{p.label}</span>
                  <small>({clearedCnt}/10)</small>
                </button>
              );
            })}
          </div>

          <div className="chips rhythm-stages" role="group" aria-label="리듬 단계 고르기">
            {RHYTHM_STAGES.slice(stagePage * 10, stagePage * 10 + 10).map((st) => {
              const cleared = stageClears[st.stage];
              return (
                <button
                  key={st.stage}
                  type="button"
                  className={`chip${st.tier ? ` tier-${st.tier}` : ""}${stageNum === st.stage ? " active" : ""}`}
                  onClick={() => {
                    soundEngine.ensureAudio();
                    selectStage(st.stage);
                  }}
                >
                  {cleared ? "★ " : ""}
                  {st.stage}단계
                  <small>{st.sub}</small>
                </button>
              );
            })}
          </div>

          <div className="row spread" style={{ marginTop: 10 }}>
            <div className="row">
              <div className="seg" role="group" aria-label="템포 빠르기">
                {[
                  { val: 0.85 as const, label: "느리게" },
                  { val: 1 as const, label: "보통" },
                  { val: 1.15 as const, label: "빠르게" }
                ].map((t) => (
                  <button
                    key={t.val}
                    type="button"
                    className={tempoScale === t.val ? "active" : ""}
                    disabled={running}
                    onClick={() => setTempoScale(t.val)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`ghost-btn${showSyllables ? " active-pill" : ""}`}
                onClick={() => setShowSyllables((prev) => !prev)}
              >
                {showSyllables ? "말하기: 켜짐" : "말하기: 꺼짐"}
              </button>
            </div>

            <button
              type="button"
              className="big-btn sun"
              onClick={() => {
                if (running) {
                  stopHighway(true, "잠깐 쉬어요", "준비되면 다시 리듬을 타볼까요?");
                } else {
                  startHighway();
                }
              }}
            >
              {running ? "■ 그만하기" : "▶ 리듬 시작!"}
            </button>
          </div>

          <div className="rhythm-legend" aria-hidden="true">
            <span className="legend-pill tap">● 톡! (4분·8분·16분음표)</span>
            <span className="legend-pill hold">▬ 꾹~ (2분·온음표 누르기)</span>
            <span className="legend-pill rest">░ 쉿! (쉼표 쉬기)</span>
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <span className="pill">
              점수 <b>{score}</b>
            </span>
            <span className="pill">
              콤보 <b>{combo}</b>
            </span>
            <span className="pill">
              정확도 <b>{accuracy}%</b>
            </span>
            <span className="pill">
              마디 <b>{measureNow}</b> / {currentStageDef.measures}
            </span>
            <div className="beat-lamps" aria-hidden="true">
              {[0, 1, 2, 3].map((b) => (
                <span key={b} className={`beat-lamp${running && beatPulse === b ? " on" : ""}`} />
              ))}
            </div>
          </div>

          <div
            className="rhythm-highway-wrap"
            ref={wrapRef}
            onContextMenu={(e) => e.preventDefault()}
          >
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="오른쪽에서 왼쪽으로 흐르는 리듬 박자 훈련 화면"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                acquireInput(`canvas:${e.pointerId}`, "right");
              }}
              onPointerUp={(e) => releaseInput(`canvas:${e.pointerId}`, "right")}
              onPointerCancel={(e) => releaseInput(`canvas:${e.pointerId}`, "right")}
            />
            {overlay.visible && (
              <div className="shoot-overlay">
                <div className="box">
                  <div className="big-note" aria-hidden="true">
                    🥁
                  </div>
                  <h3>{overlay.title}</h3>
                  <p>{overlay.sub}</p>
                  <p style={{ fontSize: 13, opacity: 0.85 }}>
                    마디 {currentStageDef.measures}개 · 4분의 4박자 · {currentStageDef.sub}
                  </p>
                  <button type="button" className="big-btn sun" onClick={startHighway}>
                    ▶ 리듬 시작! ({Math.round(currentStageDef.bpm * tempoScale)} BPM)
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="drum-pads">
            <button
              ref={leftPadRef}
              type="button"
              className={`drum-pad left${leftPressed ? " pressed" : ""}`}
              aria-label="왼손 리듬 패드 (키보드 F 또는 Space)"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                if (e.currentTarget.setPointerCapture) {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }
                acquireInput(`ptr:${e.pointerId}`, "left");
              }}
              onPointerUp={(e) => releaseInput(`ptr:${e.pointerId}`, "left")}
              onPointerCancel={(e) => releaseInput(`ptr:${e.pointerId}`, "left")}
            >
              🥁 왼손 치기
              <small>톡! 치거나 꾹~ 누르기 (F / Space)</small>
            </button>

            <button
              ref={rightPadRef}
              type="button"
              className={`drum-pad right${rightPressed ? " pressed" : ""}`}
              aria-label="오른손 리듬 패드 (키보드 J 또는 Enter)"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                if (e.currentTarget.setPointerCapture) {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }
                acquireInput(`ptr:${e.pointerId}`, "right");
              }}
              onPointerUp={(e) => releaseInput(`ptr:${e.pointerId}`, "right")}
              onPointerCancel={(e) => releaseInput(`ptr:${e.pointerId}`, "right")}
            >
              🥁 오른손 치기
              <small>8분·16분음표는 양손 번갈아! (J / Enter)</small>
            </button>
          </div>

          <p className="msg" aria-live="polite">
            {msg}
          </p>
        </>
      ) : (
        <div className="quiz-box" ref={quizStageRef}>
          <div className="row spread" style={{ marginTop: 14 }}>
            <span className="pill">
              문제 <b>{qIdx + 1}</b> / {questions.length}
            </span>
            <span className="pill">
              맞힌 개수 <b>{qScore}</b> · 최고 <b>{rhythmBest.beatQuizBest}</b>/10
            </span>
          </div>

          {qDone ? (
            <div className="quiz-done">
              <h3>
                박자 퀴즈 완료! {qScore} / {questions.length} ★
              </h3>
              <p>
                {qScore >= 8
                  ? "보너스 별 2개 추가! 16분음표부터 온쉼표까지 박자를 정확히 알고 있어요."
                  : "아주 잘했어요! 다시 풀면서 박자 감각을 더 키워보세요."}
              </p>
              <button type="button" className="big-btn sun" onClick={restartQuiz}>
                ↻ 새 문제로 다시 풀기
              </button>
            </div>
          ) : (
            <>
              <div className="quiz-prompt">
                <p className="quiz-q">{currentQuestion.prompt}</p>
                <div className="quiz-symbols">
                  {currentQuestion.symbols.map((sym, idx) => {
                    const meta = getSymbolMeta(sym);
                    return (
                      <div key={idx} className="quiz-sym-wrap">
                        {idx > 0 && <span className="quiz-plus">+</span>}
                        <div
                          className="quiz-sym-card"
                          style={{ borderColor: meta.color, color: meta.color }}
                        >
                          <SymbolSvg id={sym} />
                        </div>
                      </div>
                    );
                  })}
                  {currentQuestion.kind === "add" && <span className="quiz-plus">= ?</span>}
                </div>
              </div>

              <div className="quiz-choices">
                {currentQuestion.choices.map((ch) => {
                  const isPicked = qAnswered === ch;
                  const isCorrect = ch === currentQuestion.answerLabel;
                  const cls =
                    qAnswered === null
                      ? "quiz-choice"
                      : isCorrect
                        ? "quiz-choice correct"
                        : isPicked
                          ? "quiz-choice wrong"
                          : "quiz-choice";
                  return (
                    <button
                      key={ch}
                      type="button"
                      className={cls}
                      disabled={qAnswered !== null}
                      onClick={() => handleQuizChoice(ch)}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              <p className="msg" aria-live="polite">
                {qMsg}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
