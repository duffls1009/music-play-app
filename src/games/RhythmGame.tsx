import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "../audio/bgmPlayer";
import { soundEngine } from "../audio/soundEngine";
import { SymbolSvg } from "../components/MusicNotation";
import { getSymbolMeta, WHITE_NOTES } from "../data/musicTheory";
import { SONGS } from "../data/songs";
import type { NoteSymbolId } from "../types/music";

interface RhythmGameProps {
  rhythmBest: {
    challengeScore: number;
    challengeCombo: number;
    melodyClears: Record<string, number>;
    beatQuizBest: number;
  };
  onAddStars: (n: number) => void;
  onRecordChallenge: (score: number, combo: number) => void;
  onRecordMelodyClear: (songId: string) => void;
  onRecordBeatQuizBest: (score: number) => void;
  onBurst: (el: HTMLElement | null) => void;
}

const LANES = [
  { name: "도", note: 0, color: "#ff5d73", keyHint: "D" },
  { name: "미", note: 2, color: "#f4b400", keyHint: "F" },
  { name: "솔", note: 4, color: "#4361ee", keyHint: "J" },
  { name: "높은 도", note: 7, color: "#06b6a4", keyHint: "K" }
];

const MELODY_SONGS = SONGS.slice(0, 3); // twinkle, schoolbell, butterfly

interface FallingStar {
  id: number;
  lane: number;
  pitchNote: number;
  born: number;
  hitAt: number;
  fallMs: number;
  y: number;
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
  "quarter",
  "eighth",
  "wholeRest",
  "halfRest",
  "quarterRest",
  "eighthRest"
];

const ADD_QUIZ_TEMPLATES: Array<{
  a: NoteSymbolId;
  b: NoteSymbolId;
  ans: number;
  choices: string[];
}> = [
  { a: "quarter", b: "quarter", ans: 2, choices: ["1박", "2박", "3박", "4박"] },
  { a: "quarter", b: "half", ans: 3, choices: ["2박", "3박", "4박", "5박"] },
  { a: "half", b: "half", ans: 4, choices: ["2박", "3박", "4박", "6박"] },
  { a: "dottedHalf", b: "quarter", ans: 4, choices: ["2박", "3박", "4박", "5박"] },
  { a: "eighth", b: "eighth", ans: 1, choices: ["½박", "1박", "2박", "3박"] },
  { a: "half", b: "quarterRest", ans: 3, choices: ["1박", "2박", "3박", "4박"] },
  { a: "quarter", b: "halfRest", ans: 3, choices: ["2박", "3박", "4박", "1박"] },
  { a: "dottedHalf", b: "quarterRest", ans: 4, choices: ["2박", "3박", "4박", "5박"] }
];

function formatBeats(b: number): string {
  if (b === 0.5) return "½박";
  if (b === 0.25) return "¼박";
  return `${b}박`;
}

function buildBeatQuestions(): BeatQuestion[] {
  const qs: BeatQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) {
      const sym = SYMBOL_QUIZ_POOL[Math.floor(Math.random() * SYMBOL_QUIZ_POOL.length)];
      const meta = getSymbolMeta(sym);
      const askBeat = i % 4 === 0;
      if (askBeat) {
        const allBeats = ["4박", "3박", "2박", "1박", "½박"];
        const ans = formatBeats(meta.beats);
        const distractors = allBeats.filter((b) => b !== ans).sort(() => Math.random() - 0.5).slice(0, 3);
        qs.push({
          kind: "identify",
          prompt: `이 ${meta.kind === "note" ? "음표" : "쉼표"}(${meta.name})는 몇 박일까요?`,
          symbols: [sym],
          answerLabel: ans,
          choices: [ans, ...distractors].sort(() => Math.random() - 0.5),
          explain: `${meta.name} — ${meta.tip}`
        });
      } else {
        const sameKind = SYMBOL_QUIZ_POOL.filter((id) => getSymbolMeta(id).kind === meta.kind && id !== sym);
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
      const tpl = ADD_QUIZ_TEMPLATES[Math.floor(Math.random() * ADD_QUIZ_TEMPLATES.length)];
      const ma = getSymbolMeta(tpl.a);
      const mb = getSymbolMeta(tpl.b);
      qs.push({
        kind: "add",
        prompt: "두 박자를 모두 더하면 몇 박일까요?",
        symbols: [tpl.a, tpl.b],
        answerLabel: `${tpl.ans}박`,
        choices: [...tpl.choices],
        explain: `${ma.name}(${formatBeats(ma.beats)}) + ${mb.name}(${formatBeats(mb.beats)}) = ${tpl.ans}박!`
      });
    }
  }
  return qs;
}

function mapNoteToLane(noteIdx: number): number {
  if (noteIdx <= 1) return 0; // 도, 레 -> lane 0
  if (noteIdx <= 3) return 1; // 미, 파 -> lane 1
  if (noteIdx <= 5) return 2; // 솔, 라 -> lane 2
  return 3; // 시, 높은 도 -> lane 3
}

export function RhythmGame({
  rhythmBest,
  onAddStars,
  onRecordChallenge,
  onRecordMelodyClear,
  onRecordBeatQuizBest,
  onBurst
}: RhythmGameProps) {
  const [subTab, setSubTab] = useState<"catch" | "quiz">("catch");
  const [catchMode, setCatchMode] = useState<"melody" | "challenge">("melody");
  const [melodyIdx, setMelodyIdx] = useState(0);

  // Catch game state
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [beatPulse, setBeatPulse] = useState(0);
  const [stars, setStars] = useState<FallingStar[]>([]);
  const [flashLane, setFlashLane] = useState<number | null>(null);
  const [judge, setJudge] = useState<{ text: string; color: string; seq: number } | null>(null);
  const [boardOverlay, setBoardOverlay] = useState<{
    visible: boolean;
    title: string;
    sub: string;
  }>({
    visible: true,
    title: "준비됐나요?",
    sub: "별이 점선에 닿을 때 같은 색 버튼을 톡! 키보드 D F J K 도 가능해요."
  });
  const [msg, setMsg] = useState("");

  // Beat quiz state
  const [questions, setQuestions] = useState<BeatQuestion[]>(() => buildBeatQuestions());
  const [qIdx, setQIdx] = useState(0);
  const [qScore, setQScore] = useState(0);
  const [qAnswered, setQAnswered] = useState<string | null>(null);
  const [qDone, setQDone] = useState(false);
  const [qMsg, setQMsg] = useState("음표와 쉼표의 이름·박자를 맞혀보세요!");

  const boardRef = useRef<HTMLDivElement | null>(null);
  const quizStageRef = useRef<HTMLDivElement | null>(null);

  const engineRef = useRef({
    running: false,
    mode: "melody" as "melody" | "challenge",
    melodyId: MELODY_SONGS[0].id,
    notes: [] as FallingStar[],
    nextId: 1,
    score: 0,
    combo: 0,
    best: 0,
    endAt: 0,
    lastLane: -1,
    sameCount: 0,
    rafId: 0,
    spawnTimer: 0,
    tickTimer: 0,
    melodyTimers: [] as number[],
    allSpawned: false
  });

  const showJudgeText = useCallback((text: string, color: string) => {
    setJudge((prev) => ({ text, color, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const stopCatch = useCallback((keepOverlay: boolean) => {
    const eng = engineRef.current;
    eng.running = false;
    if (eng.rafId) window.cancelAnimationFrame(eng.rafId);
    if (eng.spawnTimer) window.clearInterval(eng.spawnTimer);
    if (eng.tickTimer) window.clearInterval(eng.tickTimer);
    for (const id of eng.melodyTimers) window.clearTimeout(id);
    eng.melodyTimers = [];
    eng.rafId = 0;
    eng.spawnTimer = 0;
    eng.tickTimer = 0;
    eng.notes = [];
    setStars([]);
    setRunning(false);
    if (keepOverlay) {
      setBoardOverlay((prev) => ({ ...prev, visible: true }));
    }
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden && engineRef.current.running) {
        stopCatch(true);
        setBoardOverlay({
          visible: true,
          title: "잠깐 멈췄어요",
          sub: "다른 화면으로 이동해서 일시정지됐어요. 다시 시작해 주세요!"
        });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      stopCatch(false);
      bgmPlayer.stop();
    };
  }, [stopCatch]);

  useEffect(() => {
    if (subTab === "catch") {
      if (running) {
        if (catchMode === "challenge") {
          bgmPlayer.play("rhythm");
        } else {
          bgmPlayer.play("rhythmBeat", Math.min(96, MELODY_SONGS[melodyIdx].bpm));
        }
      } else {
        bgmPlayer.stop();
      }
    } else {
      if (!qDone) {
        bgmPlayer.play("rhythm", 104);
      } else {
        bgmPlayer.stop();
      }
    }
  }, [catchMode, melodyIdx, qDone, running, subTab]);

  const finishCatch = useCallback(() => {
    const eng = engineRef.current;
    const finalScore = eng.score;
    const finalBest = eng.best;
    const finishedMode = eng.mode;
    const melodyId = eng.melodyId;

    stopCatch(false);
    setTimeLeft(0);

    const earnedStars =
      finalScore >= 1800 ? 5 : finalScore >= 1300 ? 4 : finalScore >= 900 ? 3 : finalScore >= 450 ? 2 : finalScore > 0 ? 1 : 0;
    if (earnedStars > 0) onAddStars(earnedStars);

    if (finishedMode === "challenge") {
      onRecordChallenge(finalScore, finalBest);
    } else if (finalScore > 0) {
      onRecordMelodyClear(melodyId);
    }

    setBoardOverlay({
      visible: true,
      title: `끝! ${finalScore}점 ★`,
      sub: `최고 ${finalBest}콤보 · 별 ${earnedStars}개를 받았어요. 한 번 더 해볼까요?`
    });
    setMsg(
      finalScore >= 1300
        ? "박자 천재예요! 정말 대단해요 ★"
        : finalScore >= 650
          ? "리듬을 정말 잘 타요!"
          : "잘했어요! 한 번 더 하면 더 많이 잡을 수 있어요."
    );
    soundEngine.playFanfare();
  }, [onAddStars, onRecordChallenge, onRecordMelodyClear, stopCatch]);

  const startCatch = () => {
    soundEngine.ensureAudio();
    stopCatch(false);

    const eng = engineRef.current;
    eng.running = true;
    eng.mode = catchMode;
    eng.score = 0;
    eng.combo = 0;
    eng.best = 0;
    eng.lastLane = -1;
    eng.sameCount = 0;
    eng.notes = [];
    eng.allSpawned = false;

    setScore(0);
    setCombo(0);
    setBoardOverlay((prev) => ({ ...prev, visible: false }));
    setMsg("별이 점선에 닿을 때 눌러요!");
    setRunning(true);

    const fallMsFixed = 1950;

    if (catchMode === "challenge") {
      const DURATION = 30;
      eng.endAt = performance.now() + DURATION * 1000;
      setTimeLeft(DURATION);

      const spawnRandom = () => {
        if (!eng.running) return;
        let li = 0;
        do {
          li = Math.floor(Math.random() * 4);
        } while (li === eng.lastLane && eng.sameCount >= 2);
        eng.sameCount = li === eng.lastLane ? eng.sameCount + 1 : 0;
        eng.lastLane = li;
        const elapsed = DURATION - Math.max(0, (eng.endAt - performance.now()) / 1000);
        const fallMs = Math.max(1450, 2250 - elapsed * 25);
        const now = performance.now();
        eng.notes.push({
          id: eng.nextId++,
          lane: li,
          pitchNote: LANES[li].note,
          born: now,
          hitAt: now + fallMs,
          fallMs,
          y: -56
        });
      };

      spawnRandom();
      eng.spawnTimer = window.setInterval(spawnRandom, 760);
      eng.tickTimer = window.setInterval(() => {
        const left = Math.ceil((eng.endAt - performance.now()) / 1000);
        if (left <= 0) {
          finishCatch();
          return;
        }
        setTimeLeft(left);
        setBeatPulse((p) => (p + 1) % 4);
      }, 480);
    } else {
      // Melody rhythm mode: schedule stars according to actual song note beats
      const song = MELODY_SONGS[melodyIdx];
      eng.melodyId = song.id;
      const beatMs = 60000 / Math.min(96, song.bpm); // gentle tempo for kids
      let offsetMs = 250;
      song.notes.forEach((sn, idx) => {
        const spawnAt = offsetMs;
        const tid = window.setTimeout(() => {
          if (!eng.running) return;
          const now = performance.now();
          eng.notes.push({
            id: eng.nextId++,
            lane: mapNoteToLane(sn.note),
            pitchNote: sn.note,
            born: now,
            hitAt: now + fallMsFixed,
            fallMs: fallMsFixed,
            y: -56
          });
          if (idx === song.notes.length - 1) {
            eng.allSpawned = true;
          }
        }, spawnAt);
        eng.melodyTimers.push(tid);
        offsetMs += sn.beat * beatMs;
      });

      const totalSec = Math.ceil((offsetMs + fallMsFixed + 800) / 1000);
      eng.endAt = performance.now() + totalSec * 1000;
      setTimeLeft(totalSec);

      eng.tickTimer = window.setInterval(() => {
        const left = Math.max(0, Math.ceil((eng.endAt - performance.now()) / 1000));
        setTimeLeft(left);
        setBeatPulse((p) => (p + 1) % 4);
        if (eng.allSpawned && eng.notes.length === 0 && left <= 1) {
          finishCatch();
        }
      }, 300);
    }

    const frame = (now: number) => {
      if (!eng.running) return;
      const h = boardRef.current?.clientHeight ?? 330;
      const targetY = h - 62;
      const nextNotes: FallingStar[] = [];

      for (const n of eng.notes) {
        const prog = (now - n.born) / n.fallMs;
        n.y = -56 + prog * (targetY + 56);
        if (n.y > h + 10) {
          if (eng.combo >= 5) showJudgeText("아쉬워요!", "#ffd6dd");
          eng.combo = 0;
          setCombo(0);
        } else {
          nextNotes.push(n);
        }
      }
      eng.notes = nextNotes;
      setStars([...nextNotes]);

      if (eng.mode === "melody" && eng.allSpawned && eng.notes.length === 0) {
        finishCatch();
        return;
      }

      eng.rafId = window.requestAnimationFrame(frame);
    };

    eng.rafId = window.requestAnimationFrame(frame);
  };

  const tapLane = useCallback(
    (li: number) => {
      soundEngine.ensureAudio();
      setFlashLane(li);
      window.setTimeout(() => setFlashLane((prev) => (prev === li ? null : prev)), 140);

      const eng = engineRef.current;
      if (!eng.running) {
        soundEngine.playWhiteNote(LANES[li].note);
        return;
      }

      const h = boardRef.current?.clientHeight ?? 330;
      const targetY = h - 62;
      let bestIdx = -1;
      let bestDist = 1e9;

      eng.notes.forEach((n, idx) => {
        if (n.lane !== li) return;
        const dist = Math.abs(n.y + 26 - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      if (bestIdx >= 0 && bestDist <= 68) {
        const hit = eng.notes[bestIdx];
        eng.notes.splice(bestIdx, 1);
        setStars([...eng.notes]);

        eng.combo++;
        eng.best = Math.max(eng.best, eng.combo);
        const perfect = bestDist <= 32;
        eng.score += perfect ? 100 : 60;
        setScore(eng.score);
        setCombo(eng.combo);

        soundEngine.playWhiteNote(hit.pitchNote);
        showJudgeText(perfect ? "완벽해요! ★" : "좋아요! ♪", perfect ? "#ffd34d" : "#ffffff");
        if (eng.combo > 0 && eng.combo % 10 === 0) {
          setMsg(`${eng.combo}콤보! 박자 감각이 대단해요!`);
        }
      } else {
        soundEngine.playTone(WHITE_NOTES[LANES[li].note].freq, 0, 0.45, 0.2);
        eng.combo = 0;
        setCombo(0);
        showJudgeText("조금만 기다려요", "#c9d2ff");
      }
    },
    [showJudgeText]
  );

  // Keyboard support D F J K for lanes 0..3
  useEffect(() => {
    if (subTab !== "catch") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const idx = "dfjk".indexOf(e.key.toLowerCase());
      if (idx >= 0) {
        e.preventDefault();
        tapLane(idx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [subTab, tapLane]);

  // Beat Quiz handlers
  const restartQuiz = () => {
    soundEngine.ensureAudio();
    bgmPlayer.play("rhythm", 104);
    setQuestions(buildBeatQuestions());
    setQIdx(0);
    setQScore(0);
    setQAnswered(null);
    setQDone(false);
    setQMsg("음표와 쉼표의 이름·박자를 맞혀보세요!");
  };

  const handleQuizChoice = (choice: string) => {
    if (qAnswered !== null || qDone) return;
    soundEngine.ensureAudio();
    bgmPlayer.play("rhythm", 104);
    const q = questions[qIdx];
    setQAnswered(choice);
    const correct = choice === q.answerLabel;

    let nextScore = qScore;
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

    window.setTimeout(() => {
      if (qIdx + 1 >= questions.length) {
        setQDone(true);
        onRecordBeatQuizBest(nextScore);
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

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>리듬 &amp; 박자</h2>
          <p className="lead" style={{ margin: 0 }}>
            떨어지는 별을 박자에 맞춰 잡거나, 음표·쉼표 박자 퀴즈를 풀어보세요!
          </p>
        </div>
        <div className="seg" role="group" aria-label="리듬 놀이 고르기">
          <button
            type="button"
            className={subTab === "catch" ? "active" : ""}
            onClick={() => setSubTab("catch")}
          >
            ★ 별 리듬 잡기
          </button>
          <button
            type="button"
            className={subTab === "quiz" ? "active" : ""}
            onClick={() => {
              stopCatch(true);
              setSubTab("quiz");
            }}
          >
            ⏱ 박자·쉼표 퀴즈
          </button>
        </div>
      </div>

      {subTab === "catch" ? (
        <>
          <div className="row spread" style={{ marginTop: 12 }}>
            <div className="row">
              <div className="seg" role="group" aria-label="리듬 모드">
                <button
                  type="button"
                  className={catchMode === "melody" ? "active" : ""}
                  onClick={() => {
                    stopCatch(true);
                    setCatchMode("melody");
                  }}
                >
                  멜로디 리듬
                </button>
                <button
                  type="button"
                  className={catchMode === "challenge" ? "active" : ""}
                  onClick={() => {
                    stopCatch(true);
                    setCatchMode("challenge");
                  }}
                >
                  30초 챌린지
                </button>
              </div>
              {catchMode === "melody" && (
                <div className="chips" role="group" aria-label="멜로디 곡 고르기">
                  {MELODY_SONGS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`chip${melodyIdx === idx ? " active" : ""}`}
                      onClick={() => {
                        stopCatch(true);
                        setMelodyIdx(idx);
                      }}
                    >
                      {(rhythmBest.melodyClears[s.id] ?? 0) > 0 ? "★ " : ""}
                      {s.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              className="big-btn sun"
              onClick={() => {
                if (running) {
                  stopCatch(true);
                  setBoardOverlay({
                    visible: true,
                    title: "준비됐나요?",
                    sub: "시작하기를 누르면 별이 떨어져요."
                  });
                  setTimeLeft(30);
                  setMsg("");
                } else {
                  startCatch();
                }
              }}
            >
              {running ? "■ 그만하기" : "▶ 시작하기"}
            </button>
          </div>

          <div className="row" style={{ marginTop: 12 }}>
            <span className="pill">
              점수 <b>{score}</b>
            </span>
            <span className="pill">
              연속 <b>{combo}</b>콤보
            </span>
            <span className="pill">
              남은 시간 <b>{timeLeft}</b>초
            </span>
            <span className="pill">
              최고 <b>{rhythmBest.challengeScore}</b>점
            </span>
            <div className="beat-lamps" aria-hidden="true">
              {[0, 1, 2, 3].map((b) => (
                <span key={b} className={`beat-lamp${running && beatPulse === b ? " on" : ""}`} />
              ))}
            </div>
          </div>

          <div className="board" ref={boardRef}>
            <div className="lanes">
              {LANES.map((_, li) => (
                <div key={li} className={`lane${flashLane === li ? " flash" : ""}`}>
                  {stars
                    .filter((s) => s.lane === li)
                    .map((s) => (
                      <div
                        key={s.id}
                        className="falling"
                        style={{
                          background: LANES[li].color,
                          top: "-56px",
                          transform: `translateY(${s.y + 56}px)`
                        }}
                      >
                        ★
                      </div>
                    ))}
                </div>
              ))}
            </div>
            <div className="hit-line" />
            {judge && (
              <div key={judge.seq} className="judge show" style={{ color: judge.color }}>
                {judge.text}
              </div>
            )}
            {boardOverlay.visible && (
              <div className="board-msg">
                <div>
                  {boardOverlay.title}
                  <small>{boardOverlay.sub}</small>
                </div>
              </div>
            )}
          </div>

          <div className="pads">
            {LANES.map((lane, li) => (
              <button
                key={lane.name}
                type="button"
                className="pad"
                style={{ background: lane.color }}
                aria-label={`${lane.name} 버튼 (키보드 ${lane.keyHint})`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tapLane(li);
                }}
              >
                {lane.name}
                <small style={{ display: "block", fontSize: 11, opacity: 0.85 }}>{lane.keyHint}</small>
              </button>
            ))}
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
                  ? "보너스 별 2개 추가! 음표와 쉼표 박자를 정확히 알고 있어요."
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
