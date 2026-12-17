import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine";
import { BLACK_KEYS, WHITE_NOTES } from "../data/musicTheory";
import {
  chordNoteNames,
  computeEarAbility,
  EAR_HARMONY_STAGES,
  EAR_MELODY_STAGES,
  makeHarmonyQuestion,
  makeMelodyQuestion,
  midiLabel,
  pitchClass,
  type EarQuestion,
  type HarmonyStageDef,
  type MelodyStageDef
} from "../data/earTraining";
import type { EarSkill, EarTrack } from "../types/music";

interface EarGameProps {
  earSkill: EarSkill;
  initialTrack?: EarTrack;
  initialStage?: number;
  onAddStars: (n: number) => void;
  onRecordAnswer: (track: EarTrack, stageId: string, correct: boolean) => void;
  onRecordRound: (track: EarTrack, stageId: string, roundCorrect: number) => void;
  onQuestEvent?: (questId: string) => void;
  onFloatNote: (el: HTMLElement | null, color: string) => void;
  onBurst: (el: HTMLElement | null) => void;
}

const ROUND_SIZE = 10;

const PRAISE = [
  "정답이에요! 정말 잘 들었어요 ★",
  "와, 귀가 반짝반짝해요!",
  "맞혔어요! 대단해요 ♪",
  "정확해요! 음악가 귀예요!",
  "딩동댕! 정답이에요 ★"
];

type Phase = "idle" | "answering" | "solved" | "failed";

function isMelodyStage(stage: MelodyStageDef | HarmonyStageDef): stage is MelodyStageDef {
  return stage.track === "melody";
}

export function EarGame({
  earSkill,
  initialTrack,
  initialStage,
  onAddStars,
  onRecordAnswer,
  onRecordRound,
  onQuestEvent,
  onFloatNote,
  onBurst
}: EarGameProps) {
  const [track, setTrack] = useState<EarTrack>(initialTrack === "harmony" ? "harmony" : "melody");
  const [stageIdx, setStageIdx] = useState(() => {
    const list = initialTrack === "harmony" ? EAR_HARMONY_STAGES : EAR_MELODY_STAGES;
    const n = initialStage ?? 1;
    return n >= 1 && n <= list.length ? n - 1 : 0;
  });

  const stageList: Array<MelodyStageDef | HarmonyStageDef> =
    track === "melody" ? EAR_MELODY_STAGES : EAR_HARMONY_STAGES;
  const stage = stageList[Math.min(stageIdx, stageList.length - 1)];

  const [question, setQuestion] = useState<EarQuestion | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState(false);
  const [entered, setEntered] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [wrongKeys, setWrongKeys] = useState<number[]>([]);
  const [reveal, setReveal] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [pressed, setPressed] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<React.ReactNode>(
    "▶ 소리 듣기를 눌러 무엇이 들리는지 먼저 들어 보세요."
  );

  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const lastQuestionRef = useRef<number[] | string | null>(null);
  const sessionRef = useRef({ round: 1, score: 0 });

  const clearTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
    };
  }, [clearTimers]);

  const ability = useMemo(() => computeEarAbility(earSkill), [earSkill]);

  const newQuestion = useCallback(
    (target: MelodyStageDef | HarmonyStageDef) => {
      if (isMelodyStage(target)) {
        const q = makeMelodyQuestion(target, lastQuestionRef.current as number[] | undefined);
        lastQuestionRef.current = q.midis;
        setQuestion(q);
      } else {
        const q = makeHarmonyQuestion(target, lastQuestionRef.current as string | undefined);
        lastQuestionRef.current = q.chord.id;
        setQuestion(q);
      }
      setPhase("idle");
      setHeard(false);
      setEntered([]);
      setSelected([]);
      setWrongKeys([]);
      setReveal([]);
      setShowHint(false);
    },
    []
  );

  const startRound = useCallback(
    (target: MelodyStageDef | HarmonyStageDef) => {
      clearTimers();
      sessionRef.current = { round: 1, score: 0 };
      setRound(1);
      setScore(0);
      setStreak(0);
      setDone(false);
      newQuestion(target);
      setMsg(
        isMelodyStage(target)
          ? `▶ 소리 듣기를 눌러 ${target.noteCount}음${target.noteCount > 1 ? "을" : "을"} 들어 보세요.`
          : "▶ 소리 듣기를 눌러 화음을 들어 보세요."
      );
    },
    [clearTimers, newQuestion]
  );

  // 단계·트랙이 바뀌면 새 판으로
  useEffect(() => {
    startRound(stage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, stageIdx]);

  const playTarget = useCallback(() => {
    if (!question) return;
    soundEngine.ensureAudio();
    if (question.kind === "melody") {
      soundEngine.playSequence(question.midis, 0, 0.58);
    } else {
      soundEngine.playChord(question.chord.midis, 0, 1.9);
    }
  }, [question]);

  const handleListen = useCallback(() => {
    if (!question || done) return;
    if (phase === "solved" || phase === "failed") return;
    soundEngine.ensureAudio();
    playTarget();
    setHeard(true);
    setPhase("answering");
    if (question.kind === "melody") {
      setMsg(
        `지금 ${question.midis.length}음이 들려요. 화면 피아노에서 같은 소리를 순서대로 눌러 보세요.`
      );
    } else {
      setMsg(
        `${question.chord.midis.length}개의 음이 함께 울려요. 구성음(그 화음을 만드는 음)을 건반에서 찾아 눌러요.`
      );
    }
  }, [done, phase, playTarget, question]);

  const playArpeggio = useCallback(() => {
    if (!question || question.kind !== "harmony") return;
    soundEngine.ensureAudio();
    soundEngine.playArpeggio(question.chord.midis, 0, 0.36, 1.0);
    setMsg("한 음씩 차례로 들려줬어요. 하나씩 따라 눌러 보세요.");
  }, [question]);

  const finishQuestion = useCallback(
    (correct: boolean) => {
      if (!question) return;
      onRecordAnswer(
        track,
        stage.id,
        correct
      );
      const scoreNext = sessionRef.current.score + (correct ? 1 : 0);
      sessionRef.current.score = scoreNext;
      setScore(scoreNext);
      if (correct) {
        setStreak((prev) => prev + 1);
        setPhase("solved");
        setReveal(
          question.kind === "melody" ? question.midis : question.chord.midis
        );
        setMsg(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
        onAddStars(1);
        onBurst(bubbleRef.current);
      } else {
        setStreak(0);
        setPhase("failed");
        soundEngine.playWrong();
        const answerMidis = question.kind === "melody" ? question.midis : question.chord.midis;
        setReveal(answerMidis);
        setMsg(
          question.kind === "melody" ? (
            <>
              아쉬워요! 정답은 <b>{question.midis.map(midiLabel).join(" → ")}</b>예요. 지금 정답을
              다시 들려줄게요.
            </>
          ) : (
            <>
              아쉬워요! 정답 화음은 <b>{chordNoteNames(question.chord.midis)}</b> (
              {question.chord.short})예요.
            </>
          )
        );
        window.setTimeout(() => {
          soundEngine.ensureAudio();
          if (question.kind === "melody") soundEngine.playSequence(answerMidis, 0, 0.58);
          else soundEngine.playChord(answerMidis, 0, 1.8);
        }, 420);
      }

      clearTimers();
      nextTimerRef.current = window.setTimeout(() => {
        const cur = sessionRef.current.round;
        if (cur >= ROUND_SIZE) {
          setDone(true);
          onRecordRound(track, stage.id, sessionRef.current.score);
          onQuestEvent?.("ear_finish");
          if (sessionRef.current.score >= 8) {
            onAddStars(2);
            soundEngine.playFanfare();
            onBurst(bubbleRef.current);
          }
        } else {
          sessionRef.current.round = cur + 1;
          setRound(cur + 1);
          newQuestion(stage);
          setMsg("다음 소리! ▶ 소리 듣기를 눌러요.");
        }
      }, correct ? 1150 : 1850);
    },
    [
      clearTimers,
      newQuestion,
      onAddStars,
      onBurst,
      onQuestEvent,
      onRecordAnswer,
      onRecordRound,
      question,
      stage,
      track
    ]
  );

  const onKeyDown = useCallback(
    (midi: number, el: HTMLElement | null) => {
      soundEngine.ensureAudio();
      soundEngine.playMidi(midi, 0, 1.0, 0.5);
      setPressed(midi);
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = window.setTimeout(() => setPressed(null), 190);

      if (!question || done) return;
      if (!heard) {
        setMsg("먼저 ▶ 소리 듣기를 눌러 소리를 들어 보세요!");
        return;
      }
      if (phase !== "answering") return;

      if (question.kind === "melody") {
        const pos = entered.length;
        const expected = question.midis[pos];
        if (midi === expected) {
          const nextEntered = [...entered, midi];
          setEntered(nextEntered);
          onFloatNote(el, WHITE_NOTES.find((n) => n.midi === midi)?.color ?? "#4361ee");
          if (nextEntered.length >= question.midis.length) {
            finishQuestion(true);
          } else {
            setMsg(
              `${nextEntered.length} / ${question.midis.length}음 입력 중 — 좋아요, 다음 음을 눌러요!`
            );
          }
        } else {
          setWrongKeys([midi]);
          window.setTimeout(() => setWrongKeys([]), 480);
          finishQuestion(false);
        }
        return;
      }

      // 화음: 구성음을 골라 담는다(다시 누르면 빼기)
      const already = selected.some((m) => pitchClass(m) === pitchClass(midi));
      if (already) {
        setSelected((prev) => prev.filter((m) => pitchClass(m) !== pitchClass(midi)));
        setMsg("골랐던 음을 다시 뺐어요.");
        return;
      }
      if (selected.length >= question.chord.midis.length) {
        setMsg("이미 다 골랐어요. 하나를 빼고 다시 골라요.");
        return;
      }
      const nextSelected = [...selected, midi];
      setSelected(nextSelected);
      setMsg(
        `구성음 ${nextSelected.length} / ${question.chord.midis.length}개 선택 — 다 고르면 [확인]을 눌러요.`
      );
    },
    [done, entered, finishQuestion, heard, onFloatNote, phase, question, selected]
  );

  const checkChord = useCallback(() => {
    if (!question || question.kind !== "harmony") return;
    if (selected.length !== question.chord.midis.length) return;
    const target = new Set(question.chord.midis.map(pitchClass));
    const picked = new Set(selected.map(pitchClass));
    const same = target.size === picked.size && [...target].every((pc) => picked.has(pc));
    if (same) {
      finishQuestion(true);
    } else {
      const wrong = selected.filter((m) => !target.has(pitchClass(m)));
      setWrongKeys(wrong);
      window.setTimeout(() => setWrongKeys([]), 520);
      finishQuestion(false);
    }
  }, [finishQuestion, question, selected]);

  const switchTrack = (next: EarTrack) => {
    soundEngine.ensureAudio();
    setTrack(next);
    setStageIdx(0);
  };

  const switchStage = (idx: number) => {
    soundEngine.ensureAudio();
    setStageIdx(idx);
  };

  const jumpToRecommend = () => {
    const rec = ability.recommend;
    if (!rec) return;
    const list = rec.track === "melody" ? EAR_MELODY_STAGES : EAR_HARMONY_STAGES;
    const idx = list.findIndex((s) => s.id === rec.stageId);
    setTrack(rec.track);
    setStageIdx(idx >= 0 ? idx : 0);
    soundEngine.ensureAudio();
  };

  const isMelody = isMelodyStage(stage);
  const harmonyStage = isMelody ? null : (stage as HarmonyStageDef);
  const chordNow = question && question.kind === "harmony" ? question.chord : null;
  const voiceCount = harmonyStage?.voices ?? 2;
  const hintText = isMelody
    ? (stage as MelodyStageDef).tip
    : showHint && chordNow
      ? `${chordNow.short} — ${chordNow.tip}`
      : harmonyStage?.hint ?? "";

  const revealPcs = new Set(reveal.map(pitchClass));
  const selectedPcs = new Set(selected.map(pitchClass));

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>소리 듣기 · 청음 훈련</h2>
          <p className="lead" style={{ margin: 0 }}>
            단음은 <b>1음 → 4음</b>, 화음은 <b>2성부 → 4성부</b>까지 듣고 건반에서 짚어내요!
          </p>
        </div>
        <div className="seg" role="group" aria-label="청음 트랙 고르기">
          <button
            type="button"
            className={track === "melody" ? "active" : ""}
            onClick={() => switchTrack("melody")}
          >
            🎵 단음 (1~4음)
          </button>
          <button
            type="button"
            className={track === "harmony" ? "active" : ""}
            onClick={() => switchTrack("harmony")}
          >
            🎶 화음 (2~4성부)
          </button>
        </div>
      </div>

      <div className={`ear-track-banner ${track}`}>
        <strong>
          {track === "melody" ? "단음(선율) 트랙" : "화음(화성) 트랙"} · {stage.label}
        </strong>
        <span>{stage.desc}</span>
      </div>

      <div className="chips ear-stages" role="group" aria-label="청음 단계 고르기">
        {stageList.map((s, idx) => {
          const stat = earSkill[track][s.id];
          const best = stat?.bestRound ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              className={`chip${idx === stageIdx ? " active" : ""}`}
              onClick={() => switchStage(idx)}
            >
              {best > 0 ? `★ ${best} ` : ""}
              {s.label}
              <small>{s.sub}</small>
            </button>
          );
        })}
      </div>

      <div className="ear-console">
        <div
          ref={bubbleRef}
          className={`ear-bubble${phase === "solved" ? " solved" : ""}${phase === "failed" ? " failed" : ""}`}
          aria-hidden="true"
        >
          {done ? "★" : phase === "solved" ? "♪" : question ? "?" : "♪"}
        </div>
        <div className="ear-console-info">
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="big-btn" onClick={handleListen}>
              {phase === "idle" ? "▶ 소리 듣기" : "🔁 다시 듣기"}
            </button>
            {chordNow && (
              <button type="button" className="ghost-btn" onClick={playArpeggio}>
                🎹 아르페지오
              </button>
            )}
            <button
              type="button"
              className={`ghost-btn${showHint ? " active-pill" : ""}`}
              onClick={() => {
                setShowHint((prev) => !prev);
                soundEngine.ensureAudio();
              }}
            >
              💡 힌트
            </button>
          </div>
          <p className="ear-progress" aria-live="polite">
            {done
              ? "이번 판을 마쳤어요!"
              : isMelody
                ? `입력 ${entered.length} / ${(stage as MelodyStageDef).noteCount}음`
                : `구성음 ${selected.length} / ${voiceCount}개 선택`}
            {isMelody && entered.length > 0 && (
              <span className="ear-entered">{entered.map(midiLabel).join(" → ")}</span>
            )}
          </p>
          <p className="ear-hint">💡 {hintText}</p>
        </div>
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>

      {!isMelody && (
        <div className="row" style={{ justifyContent: "center", marginBottom: 8 }}>
          <button
            type="button"
            className="big-btn purple"
            disabled={phase !== "answering" || selected.length === 0}
            onClick={checkChord}
          >
            ✓ 확인 ({selected.length}/{voiceCount})
          </button>
          <button
            type="button"
            className="ghost-btn"
            disabled={selected.length === 0}
            onClick={() => {
              setSelected([]);
              setMsg("고른 음을 모두 지웠어요. 다시 골라 보세요.");
            }}
          >
            ✕ 지우기
          </button>
        </div>
      )}

      <div className="ear-keyboard" role="group" aria-label="청음 피아노 건반">
        {WHITE_NOTES.map((n) => {
          const cls = [
            "wkey",
            pressed === n.midi ? "pressed" : "",
            entered.includes(n.midi) ? "found" : "",
            revealPcs.has(pitchClass(n.midi)) ? "reveal" : "",
            wrongKeys.includes(n.midi) ? "shake" : ""
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={n.midi}
              type="button"
              className={cls}
              aria-label={`${n.name}${n.midi === 72 ? " 높은 도" : ""} 건반`}
              onPointerDown={(e) => {
                e.preventDefault();
                onKeyDown(n.midi, e.currentTarget);
              }}
            >
              <span className="dot" style={{ background: n.color }} />
              <span className="nm">{n.name}</span>
              <span className="en">{n.en}</span>
            </button>
          );
        })}
        {BLACK_KEYS.map((bk) => {
          const cls = [
            "bkey",
            pressed === bk.midi ? "pressed" : "",
            selectedPcs.has(pitchClass(bk.midi)) ? "found" : "",
            revealPcs.has(pitchClass(bk.midi)) ? "reveal" : "",
            wrongKeys.includes(bk.midi) ? "shake" : ""
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={bk.midi}
              type="button"
              className={cls}
              style={{ left: `${((bk.after + 1) / 8) * 100}%` }}
              aria-label={`${bk.name} 검은 건반`}
              onPointerDown={(e) => {
                e.preventDefault();
                onKeyDown(bk.midi, e.currentTarget);
              }}
            />
          );
        })}
      </div>

      <div className="dots" aria-hidden="true">
        {Array.from({ length: ROUND_SIZE }, (_, idx) => {
          const cls = done || idx < round - 1 ? "done" : idx === round - 1 ? "now" : "";
          return <i key={idx} className={cls} />;
        })}
      </div>

      <div className="row" style={{ justifyContent: "center", marginTop: 10 }}>
        <span className="pill">
          맞힌 개수 <b>{score}</b> / {ROUND_SIZE}
        </span>
        <span className="pill">
          연속 성공 <b>{streak}</b>번
        </span>
        <span className="pill">
          이 단계 최고 <b>{earSkill[track][stage.id]?.bestRound ?? 0}</b> / {ROUND_SIZE}
        </span>
        <span className="pill">
          정확도{" "}
          <b>
            {(() => {
              const st = earSkill[track][stage.id];
              if (!st || st.answered === 0) return "–";
              return `${Math.round((st.correct / st.answered) * 100)}%`;
            })()}
          </b>
        </span>
      </div>

      {done && (
        <div className="ear-round-done">
          <h3>
            이번 판 {score} / {ROUND_SIZE} ★
          </h3>
          <p>
            {score >= 9
              ? "완벽한 귀예요! 다음 단계로 올라가 볼까요?"
              : score >= 6
                ? "정말 잘했어요! 한 번 더 들으면 더 정확해져요."
                : "조금씩 귀가 열리고 있어요. 힌트와 아르페지오를 활용해 보세요."}
          </p>
          <button type="button" className="big-btn" onClick={() => startRound(stage)}>
            ↻ 한 판 더
          </button>
        </div>
      )}

      <section className="ear-ability" aria-label="청음 능력치 리포트">
        <div className="row spread">
          <h3 style={{ margin: 0 }}>
            {ability.grade.emoji} 청음 능력치 · {ability.grade.label}
          </h3>
          <span className="ear-score-pill">
            종합 <b>{ability.overall}</b>점
          </span>
        </div>
        <p className="ear-grade-comment">{ability.grade.comment}</p>

        <div className="ear-bars">
          {ability.sections.map((sec) => (
            <div key={sec.key} className="ear-bar-row">
              <span className="ear-bar-label">
                {sec.track === "melody" ? "🎵" : "🎶"} {sec.label}
              </span>
              <div className="ear-bar">
                <i style={{ width: `${sec.score}%` }} />
              </div>
              <span className="ear-bar-value">
                {sec.accuracyPct === null ? "미시작" : `${sec.score}%`}
              </span>
            </div>
          ))}
        </div>

        <div className="ear-ability-meta">
          <span>
            도달: 단음 <b>{ability.reach.melody}</b> · 화음 <b>{ability.reach.harmony}</b>
          </span>
          <span>
            지금까지 <b>{ability.totalAnswered}</b>문제 중 <b>{ability.totalCorrect}</b>개 정답 (
            {ability.totalAnswered > 0
              ? Math.round((ability.totalCorrect / ability.totalAnswered) * 100)
              : 0}
            %)
          </span>
        </div>

        {ability.strength && (
          <p className="ear-ability-tip">
            👍 강점: <b>{ability.strength.label}</b> {ability.strength.score}% — 아주 잘 듣고 있어요!
          </p>
        )}
        {ability.recommend && (
          <div className="ear-recommend">
            <span>🎯 추천 연습: {ability.recommend.text}</span>
            <button type="button" className="ghost-btn" onClick={jumpToRecommend}>
              바로 가기 ▶
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
