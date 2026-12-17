import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { soundEngine } from "../audio/soundEngine";
import { WHITE_NOTES } from "../data/musicTheory";

export interface EarGameHandle {
  handleKeyPress: (index: number, el: HTMLButtonElement | null) => void;
}

interface EarGameProps {
  bestMap: Record<"5" | "7" | "8", number>;
  onAddStars: (n: number) => void;
  onRecordBest: (level: "5" | "7" | "8", score: number) => void;
  onQuestEvent?: (questId: string) => void;
  onFloatNote: (el: HTMLElement | null, color: string) => void;
  onBurst: (el: HTMLElement | null) => void;
  onLevelChange: (level: number) => void;
  onShakeKey: (index: number) => void;
}

const PRAISE = [
  "정답이에요! 정말 잘 들었어요 ★",
  "와, 귀가 반짝반짝해요!",
  "맞혔어요! 대단해요 ♪",
  "정확해요! 음악가 귀예요!",
  "딩동댕! 정답이에요 ★"
];

export const EarGame = forwardRef<EarGameHandle, EarGameProps>(function EarGame(
  { bestMap, onAddStars, onRecordBest, onQuestEvent, onFloatNote, onBurst, onLevelChange, onShakeKey },
  ref
) {
  const [level, setLevel] = useState<5 | 7 | 8>(5);
  const [target, setTarget] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const [heard, setHeard] = useState(false);
  const [bubbleState, setBubbleState] = useState<"idle" | "listening" | "solved">("idle");
  const [bubbleText, setBubbleText] = useState("?");
  const [msg, setMsg] = useState<React.ReactNode>("버튼을 눌러 소리를 들어보세요!");

  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onLevelChange(level);
  }, [level, onLevelChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const hearTarget = useCallback((noteIdx: number) => {
    setHeard(true);
    setBubbleState("listening");
    soundEngine.playWhiteNote(noteIdx);
    window.setTimeout(() => {
      setBubbleState((prev) => (prev === "listening" ? "idle" : prev));
    }, 900);
  }, []);

  const startNewRound = useCallback(
    (lv: number, nextRound: number, prevTarget: number | null, autoplay: boolean) => {
      let next = Math.floor(Math.random() * lv);
      if (lv > 1) {
        while (next === prevTarget) {
          next = Math.floor(Math.random() * lv);
        }
      }
      setTarget(next);
      setLocked(false);
      setHeard(false);
      setBubbleText("?");
      setBubbleState("idle");
      setRound(nextRound);
      setMsg(`${nextRound}번째 소리예요. 잘 들어보세요!`);
      if (autoplay) hearTarget(next);
    },
    [hearTarget]
  );

  const resetGame = useCallback(
    (lv: 5 | 7 | 8) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setScore(0);
      setStreak(0);
      setDone(false);
      startNewRound(lv, 1, null, true);
    },
    [startNewRound]
  );

  const handleListen = () => {
    soundEngine.ensureAudio();
    if (done) {
      resetGame(level);
      return;
    }
    if (locked) return;
    if (target === null) {
      startNewRound(level, 1, null, true);
      return;
    }
    hearTarget(target);
    setMsg("다시 들었어요. 어느 건반일까요?");
  };

  const handleKeyPress = useCallback(
    (i: number, el: HTMLButtonElement | null) => {
      soundEngine.playWhiteNote(i);
      if (done || locked) return;
      if (target === null || !heard) {
        setMsg("먼저 ▶ 소리 듣기 버튼을 눌러보세요!");
        return;
      }
      if (i === target) {
        const nextScore = score + 1;
        setLocked(true);
        setScore(nextScore);
        setStreak((prev) => prev + 1);
        onAddStars(1);
        setBubbleText(WHITE_NOTES[i].name);
        setBubbleState("solved");
        setMsg(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
        onBurst(bubbleRef.current);
        onFloatNote(el, WHITE_NOTES[i].color);

        timerRef.current = window.setTimeout(() => {
          if (round >= 10) {
            setDone(true);
            setLocked(false);
            setBubbleText("★");
            onRecordBest(String(level) as "5" | "7" | "8", nextScore);
            onQuestEvent?.("ear_finish");
            setMsg(
              `10개 중 ${nextScore}개를 맞혔어요! ` +
                (nextScore >= 9
                  ? "완벽한 귀예요!"
                  : nextScore >= 6
                    ? "정말 잘했어요!"
                    : "조금씩 귀가 열리고 있어요!")
            );
            soundEngine.playFanfare();
            onBurst(bubbleRef.current);
          } else {
            startNewRound(level, round + 1, target, true);
          }
        }, 1150);
      } else {
        setStreak(0);
        onShakeKey(i);
        soundEngine.playWrong();
        setMsg(
          i < target ? (
            <>
              아쉬워요! 정답은 <span className="hint-up">조금 더 높은 소리 ↑</span>예요.
            </>
          ) : (
            <>
              아쉬워요! 정답은 <span className="hint-down">조금 더 낮은 소리 ↓</span>예요.
            </>
          )
        );
      }
    },
    [
      done,
      heard,
      level,
      locked,
      onAddStars,
      onBurst,
      onFloatNote,
      onQuestEvent,
      onRecordBest,
      onShakeKey,
      round,
      score,
      startNewRound,
      target
    ]
  );

  useImperativeHandle(ref, () => ({ handleKeyPress }), [handleKeyPress]);

  const tierKey = String(level) as "5" | "7" | "8";

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>소리 맞히기</h2>
          <p className="lead" style={{ margin: 0 }}>
            소리를 잘 듣고, 같은 소리의 건반을 눌러보세요. 기준음 &apos;도&apos;와 비교하면 더 쉬워요!
          </p>
        </div>
        <div className="seg" role="group" aria-label="어려움 고르기">
          {[
            { lv: 5 as const, label: "쉬움 (5음)" },
            { lv: 7 as const, label: "보통 (7음)" },
            { lv: 8 as const, label: "어려움 (8음)" }
          ].map((opt) => (
            <button
              key={opt.lv}
              type="button"
              className={level === opt.lv ? "active" : ""}
              onClick={() => {
                soundEngine.ensureAudio();
                setLevel(opt.lv);
                resetGame(opt.lv);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mystery">
        <div
          ref={bubbleRef}
          className={`bubble${bubbleState === "listening" ? " listening" : ""}${bubbleState === "solved" ? " solved" : ""}`}
          aria-hidden="true"
        >
          {bubbleText}
        </div>
        <div className="row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              soundEngine.ensureAudio();
              soundEngine.playWhiteNote(0, 0, 1.3);
            }}
          >
            🎵 기준음 &apos;도&apos; 듣기
          </button>
          <button type="button" className="big-btn" onClick={handleListen}>
            {done ? "↻ 다시 하기" : "▶ 소리 듣기"}
          </button>
        </div>
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>

      <div className="dots" aria-hidden="true">
        {Array.from({ length: 10 }, (_, idx) => {
          const cls =
            done || idx < round - 1 ? "done" : idx === round - 1 ? "now" : "";
          return <i key={idx} className={cls} />;
        })}
      </div>

      <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
        <span className="pill">
          맞힌 개수 <b>{score}</b> / 10
        </span>
        <span className="pill">
          연속 성공 <b>{streak}</b>번
        </span>
        <span className="pill">
          최고 기록 <b>{bestMap[tierKey] ?? 0}</b> / 10
        </span>
      </div>
    </div>
  );
});
