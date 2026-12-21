import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "../audio/bgmPlayer";
import { soundEngine } from "../audio/soundEngine";
import { MultiNoteStaffCard } from "../components/MusicNotation";
import {
  buildChordQuestions,
  buildIntervalQuestions,
  buildKeySigQuestions,
  buildSymbolQuestions,
  type ChordQuestion,
  type IntervalQuestion,
  type KeySigQuestion,
  type SymbolQuestion
} from "../data/challengeData";
import type { ChallengeKind } from "../types/music";

interface ChallengeGameProps {
  bestMap: Record<ChallengeKind, number>;
  onAddStars: (stars: number) => void;
  onRecordBest: (kind: ChallengeKind, score: number) => void;
  onQuestEvent: (questId: string) => void;
  onBurst: (el: HTMLElement | null) => void;
}

type AnyChallengeQ = IntervalQuestion | ChordQuestion | KeySigQuestion | SymbolQuestion;

const SUB_MODES: Array<{ id: ChallengeKind; emoji: string; label: string; sub: string }> = [
  { id: "interval", emoji: "🎵", label: "음정 탐정", sub: "2도 ~ 8도 간격" },
  { id: "chord", emoji: "🎹", label: "화음 탐정", sub: "장·단·감화음 · 코드" },
  { id: "keysig", emoji: "🎼", label: "조표 탐정", sub: "C ~ E · F ~ A♭장조" },
  { id: "symbols", emoji: "🎭", label: "음악기호 마스터", sub: "셈여림·빠르기·연주법" }
];

function makeQuestions(kind: ChallengeKind, tier: "basic" | "advanced"): AnyChallengeQ[] {
  if (kind === "interval") return buildIntervalQuestions(tier);
  if (kind === "chord") return buildChordQuestions(tier);
  if (kind === "keysig") return buildKeySigQuestions();
  return buildSymbolQuestions();
}

function playSymbolDemo(demoKind: SymbolQuestion["demoKind"]) {
  soundEngine.ensureAudio();
  const base = [60, 64, 67, 72];
  switch (demoKind) {
    case "pp":
      soundEngine.playMidi(64, 0, 0.9, 0.1);
      break;
    case "p":
      soundEngine.playMidi(64, 0, 0.9, 0.18);
      break;
    case "mp":
      soundEngine.playMidi(64, 0, 0.9, 0.28);
      break;
    case "mf":
      soundEngine.playMidi(64, 0, 0.9, 0.44);
      break;
    case "f":
      soundEngine.playMidi(64, 0, 0.9, 0.65);
      break;
    case "ff":
      soundEngine.playMidi(64, 0, 1.0, 0.85);
      break;
    case "cresc":
      base.forEach((m, i) => soundEngine.playMidi(m, i * 0.24, 0.4, 0.12 + i * 0.22));
      break;
    case "dim":
      base.forEach((m, i) => soundEngine.playMidi(m, i * 0.24, 0.4, 0.78 - i * 0.2));
      break;
    case "allegro":
      [60, 62, 64, 65, 67].forEach((m, i) => soundEngine.playMidi(m, i * 0.14, 0.22, 0.45));
      break;
    case "moderato":
      [60, 62, 64, 65, 67].forEach((m, i) => soundEngine.playMidi(m, i * 0.28, 0.35, 0.45));
      break;
    case "andante":
      [60, 62, 64, 65].forEach((m, i) => soundEngine.playMidi(m, i * 0.42, 0.48, 0.42));
      break;
    case "adagio":
      [60, 64, 67].forEach((m, i) => soundEngine.playMidi(m, i * 0.68, 0.9, 0.38));
      break;
    case "staccato":
      [60, 64, 67, 72].forEach((m, i) => soundEngine.playMidi(m, i * 0.26, 0.11, 0.5));
      break;
    case "legato":
      [60, 62, 64, 65, 67].forEach((m, i) => soundEngine.playMidi(m, i * 0.26, 0.55, 0.42));
      break;
    case "fermata":
      soundEngine.playMidi(60, 0, 0.35, 0.42);
      soundEngine.playMidi(64, 0.35, 0.35, 0.42);
      soundEngine.playMidi(67, 0.7, 1.9, 0.48);
      break;
    case "rit":
      [67, 65, 64, 62, 60].forEach((m, i) => {
        const starts = [0, 0.22, 0.49, 0.85, 1.32];
        soundEngine.playMidi(m, starts[i], 0.45 + i * 0.12, 0.42);
      });
      break;
  }
}

export function ChallengeGame({
  bestMap,
  onAddStars,
  onRecordBest,
  onQuestEvent,
  onBurst
}: ChallengeGameProps) {
  const [kind, setKind] = useState<ChallengeKind>("interval");
  const [tier, setTier] = useState<"basic" | "advanced">("basic");
  const [questions, setQuestions] = useState<AnyChallengeQ[]>(() => makeQuestions("interval", "basic"));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
    };
  }, [clearAdvanceTimer]);

  // BGM only in non-ear visual modes (keysig, symbols)
  useEffect(() => {
    if (kind === "interval" || kind === "chord" || done) {
      bgmPlayer.stop();
    } else {
      bgmPlayer.play("rhythm", 106);
    }
    return () => {
      bgmPlayer.stop();
    };
  }, [done, kind]);

  const playQuestionAudio = useCallback((q: AnyChallengeQ) => {
    soundEngine.ensureAudio();
    if (q.kind === "interval") {
      soundEngine.playMidi(q.notes[0].midi, 0, 0.75, 0.48);
      soundEngine.playMidi(q.notes[1].midi, 0.42, 0.85, 0.48);
      soundEngine.playMidi(q.notes[0].midi, 1.0, 1.0, 0.36);
      soundEngine.playMidi(q.notes[1].midi, 1.0, 1.0, 0.36);
    } else if (q.kind === "chord") {
      soundEngine.playChordMidis(q.notes.map((n) => n.midi));
    } else if (q.kind === "keysig") {
      bgmPlayer.duck(1.6);
      q.tonicMidis.forEach((m, i) => soundEngine.playMidi(m, i * 0.14, 0.85, 0.38));
    } else {
      bgmPlayer.duck(1.6);
      playSymbolDemo(q.demoKind);
    }
  }, []);

  const restart = useCallback(
    (nextKind: ChallengeKind, nextTier: "basic" | "advanced") => {
      clearAdvanceTimer();
      setKind(nextKind);
      setTier(nextTier);
      const nextQs = makeQuestions(nextKind, nextTier);
      setQuestions(nextQs);
      setIdx(0);
      setScore(0);
      setCombo(0);
      setPicked(null);
      setDone(false);
    },
    [clearAdvanceTimer]
  );

  const handlePick = (choice: string, el: HTMLButtonElement | null) => {
    if (picked !== null || done) return;
    clearAdvanceTimer();
    soundEngine.ensureAudio();
    const q = questions[idx];
    const ok = choice === q.answer;
    setPicked(choice);

    const nextScore = score + (ok ? 1 : 0);
    if (ok) {
      setScore(nextScore);
      setCombo((c) => c + 1);
      onAddStars(1);
      soundEngine.playWhiteNote(4, 0, 0.45);
      onBurst(el);
    } else {
      setCombo(0);
      soundEngine.playWrong();
    }

    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null;
      if (idx + 1 >= questions.length) {
        setDone(true);
        onRecordBest(kind, nextScore);
        onQuestEvent("challenge_finish");
        if (nextScore >= 8) {
          onAddStars(3);
          soundEngine.playFanfare();
        }
      } else {
        setIdx((p) => p + 1);
        setPicked(null);
      }
    }, 1300);
  };

  const current = questions[idx];
  const hasTier = kind === "interval" || kind === "chord";

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>⚡ 음악 챌린지 (심화)</h2>
          <p className="lead" style={{ margin: 0 }}>
            음정·화음·조표·연주기호까지! 한 단계 더 성장하는 피아노 이론 도전 코너예요.
          </p>
        </div>
        {hasTier && (
          <div className="seg" role="group" aria-label="난이도 고르기">
            <button
              type="button"
              className={tier === "basic" ? "active" : ""}
              onClick={() => restart(kind, "basic")}
            >
              기초
            </button>
            <button
              type="button"
              className={tier === "advanced" ? "active" : ""}
              onClick={() => restart(kind, "advanced")}
            >
              고급
            </button>
          </div>
        )}
      </div>

      <div className="challenge-tabs" role="tablist" aria-label="챌린지 종목 고르기">
        {SUB_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={kind === m.id}
            className={`chip challenge-tab${kind === m.id ? " active" : ""}`}
            onClick={() => {
              soundEngine.ensureAudio();
              restart(m.id, tier);
            }}
          >
            <span>
              {m.emoji} {m.label}
            </span>
            <small>{m.sub}</small>
          </button>
        ))}
      </div>

      <div className="row" style={{ marginTop: 10 }}>
        <span className="pill">
          문제 <b>{Math.min(idx + 1, questions.length)}</b> / {questions.length}
        </span>
        <span className="pill">
          점수 <b>{score}</b>
        </span>
        <span className="pill">
          연속 <b>{combo}</b>콤보
        </span>
        <span className="pill">
          최고 <b>{bestMap[kind] ?? 0}</b> / 10
        </span>
      </div>

      {done ? (
        <div className="quiz-done" style={{ marginTop: 16 }}>
          <h3>
            {SUB_MODES.find((m) => m.id === kind)?.emoji} 챌린지 완료! {score} / {questions.length}
          </h3>
          <p>
            {score >= 8
              ? "보너스 별 3개 추가! 음악 이론 실력이 정말 탄탄해요 ★"
              : "훌륭해요! 설명 팁을 기억하며 다시 도전하면 금방 마스터할 수 있어요."}
          </p>
          <button type="button" className="big-btn purple" onClick={() => restart(kind, tier)}>
            ↻ 새 문제로 다시 도전하기
          </button>
        </div>
      ) : (
        <div className="challenge-stage">
          {current.kind === "interval" && (
            <>
              <MultiNoteStaffCard
                notes={current.notes}
                mode="melodic"
                clef="treble"
                askText="두 음 사이의 음정(간격)은 몇 도일까요?"
              />
              <div style={{ textAlign: "center", marginTop: 8 }}>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => playQuestionAudio(current)}
                >
                  🔊 두 음 소리 듣기
                </button>
              </div>
            </>
          )}

          {current.kind === "chord" && (
            <>
              <MultiNoteStaffCard
                notes={current.notes}
                mode="harmonic"
                clef="treble"
                askText={
                  tier === "basic"
                    ? "이 화음의 느낌은 어떤가요?"
                    : "이 악보의 코드(화음) 이름은 무엇일까요?"
                }
              />
              <div style={{ textAlign: "center", marginTop: 8 }}>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => playQuestionAudio(current)}
                >
                  🔊 화음 소리 듣기
                </button>
              </div>
            </>
          )}

          {current.kind === "keysig" && (
            <>
              <MultiNoteStaffCard
                notes={[]}
                clef={current.clef}
                keySig={current.keySig}
                askText="이 조표는 무슨 장조일까요?"
              />
              <div style={{ textAlign: "center", marginTop: 8 }}>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => playQuestionAudio(current)}
                >
                  🔊 으뜸화음 소리 듣기
                </button>
              </div>
            </>
          )}

          {current.kind === "symbols" && (
            <div className="symbol-hero">
              <span className="symbol-cat">{current.category}</span>
              <div className="symbol-glyph">{current.symbolText}</div>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => playQuestionAudio(current)}
              >
                🔊 소리로 느끼기
              </button>
            </div>
          )}

          <div
            className="quiz-choices"
            style={{
              marginTop: 14,
              gridTemplateColumns:
                current.choices.length === 3 ? "repeat(3, 1fr)" : "repeat(2, 1fr)"
            }}
          >
            {current.choices.map((ch) => {
              const isPicked = picked === ch;
              const isCorrect = ch === current.answer;
              const cls =
                picked === null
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
                  disabled={picked !== null}
                  onClick={(e) => handlePick(ch, e.currentTarget)}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <p className="review-tip challenge-explain">
              💡 {picked === current.answer ? "정답! " : `정답은 '${current.answer}'이에요. `}
              {current.explain}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
