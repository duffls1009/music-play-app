import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "../audio/bgmPlayer";
import { soundEngine } from "../audio/soundEngine";
import { StaffCard } from "../components/MusicNotation";
import { makeStaffNoteKey } from "../data/learningMeta";
import { MOLE_LEVELS, NOTE_EN_NAMES, NOTE_NAMES } from "../data/musicTheory";
import type { MasteryEntry, StaffNote } from "../types/music";

interface MoleGameProps {
  clearedMap: Record<number, { bestScore: number; clears: number }>;
  noteMastery?: Record<string, MasteryEntry>;
  practiceMode: boolean;
  onTogglePractice: () => void;
  initialLevel?: number;
  onAddStars: (n: number) => void;
  onRecordClear: (level: number, score: number) => void;
  onNoteResult?: (noteKey: string, correct: boolean) => void;
  onQuestEvent?: (questId: string) => void;
  onBurst: (el: HTMLElement | null) => void;
}

interface HoleState {
  name: string;
  up: boolean;
  bonked: boolean;
  wrong: boolean;
}

const EMPTY_HOLES: HoleState[] = Array.from({ length: 9 }, () => ({
  name: "",
  up: false,
  bonked: false,
  wrong: false
}));

const CATCH_PRAISES = [
  "잡았다! 정답이에요 ★",
  "딩동댕! 잘 봤어요 ♪",
  "정확해요! 다음 음도 가볼까요?"
];

function getNoteLabel(note: StaffNote, lv: { labelMode?: "ko" | "en" }): string {
  return lv.labelMode === "en" ? (note.en ?? note.name) : note.name;
}

export function MoleGame({
  clearedMap,
  noteMastery,
  practiceMode,
  onTogglePractice,
  initialLevel,
  onAddStars,
  onRecordClear,
  onNoteResult,
  onQuestEvent,
  onBurst
}: MoleGameProps) {
  const startLevel =
    initialLevel && initialLevel >= 1 && initialLevel <= MOLE_LEVELS.length ? initialLevel : 1;
  const [levelNum, setLevelNum] = useState(startLevel);
  const [stagePage, setStagePage] = useState<0 | 1 | 2>(
    () => Math.floor((startLevel - 1) / 10) as 0 | 1 | 2
  );
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [caught, setCaught] = useState(0);
  const [combo, setCombo] = useState(0);
  const [target, setTarget] = useState<StaffNote>(() => MOLE_LEVELS[startLevel - 1].pool[0]);
  const [revealName, setRevealName] = useState<string | null>(null);
  const [holes, setHoles] = useState<HoleState[]>(EMPTY_HOLES);
  const [msg, setMsg] = useState(
    `레벨 ${startLevel} · ${MOLE_LEVELS[startLevel - 1].desc} · ${MOLE_LEVELS[startLevel - 1].goal}마리 잡으면 성공!`
  );
  const [showNextBtn, setShowNextBtn] = useState(false);

  const runningRef = useRef(false);
  const lockedRef = useRef(false);
  const lastNameRef = useRef<string | null>(null);
  const targetRef = useRef<StaffNote>(MOLE_LEVELS[startLevel - 1].pool[0]);
  const scoreRef = useRef(0);
  const caughtRef = useRef(0);
  const comboRef = useRef(0);
  const levelRef = useRef(startLevel);
  const timersRef = useRef<number[]>([]);

  const practiceRef = useRef(practiceMode);
  practiceRef.current = practiceMode;

  const skyRef = useRef<HTMLDivElement | null>(null);
  const noteMasteryRef = useRef(noteMastery);
  noteMasteryRef.current = noteMastery;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    if (running) {
      bgmPlayer.play("mole");
    } else {
      bgmPlayer.stop();
    }
  }, [running]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      clearAllTimers();
      bgmPlayer.stop();
    };
  }, [clearAllTimers]);

  const pickTarget = useCallback((lvNum: number): StaffNote => {
    const lv = MOLE_LEVELS[lvNum - 1];
    const masteryMap = noteMasteryRef.current ?? {};
    const candidates =
      lv.pool.length > 1
        ? lv.pool.filter((n) => getNoteLabel(n, lv) !== lastNameRef.current)
        : lv.pool;

    // Weighted spaced repetition: weak notes appear 2.6x more often
    const weights = candidates.map((n) => {
      const m = masteryMap[makeStaffNoteKey(n)];
      if (!m || m.correct + m.wrong === 0) return 1.4;
      const acc = m.correct / (m.correct + m.wrong);
      if (m.wrong > m.correct || acc < 0.7) return 2.6;
      if (m.correct >= 3 && acc >= 0.85) return 1.0;
      return 1.5;
    });
    const totalW = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * totalW;
    let note = candidates[0];
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        note = candidates[i];
        break;
      }
    }

    lastNameRef.current = getNoteLabel(note, lv);
    targetRef.current = note;
    setTarget(note);
    setRevealName(null);
    return note;
  }, []);

  const stopGame = useCallback(
    (pausedText?: string) => {
      runningRef.current = false;
      lockedRef.current = false;
      clearAllTimers();
      setRunning(false);
      setHoles(EMPTY_HOLES);
      if (pausedText) setMsg(pausedText);
    },
    [clearAllTimers]
  );

  const spawnMoles = useCallback(
    (lvNum: number) => {
      if (!runningRef.current) return;
      const lv = MOLE_LEVELS[lvNum - 1];
      lockedRef.current = false;
      const note = pickTarget(lvNum);

      const targetLabel = getNoteLabel(note, lv);
      const distinctNames: string[] = [];
      for (const item of lv.pool) {
        const lbl = getNoteLabel(item, lv);
        if (!distinctNames.includes(lbl)) distinctNames.push(lbl);
      }
      const labels = [targetLabel];
      const others = distinctNames.filter((n) => n !== targetLabel);
      if (note.accidental) {
        const naturalSibling =
          lv.labelMode === "en" ? NOTE_EN_NAMES[note.step] : NOTE_NAMES[note.step];
        const natIdx = others.indexOf(naturalSibling);
        if (natIdx >= 0 && labels.length < Math.min(lv.moles, distinctNames.length)) {
          labels.push(others.splice(natIdx, 1)[0]);
        }
      }
      while (labels.length < Math.min(lv.moles, distinctNames.length) && others.length > 0) {
        const pickIdx = Math.floor(Math.random() * others.length);
        labels.push(others.splice(pickIdx, 1)[0]);
      }

      const spots = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
      const initial = EMPTY_HOLES.map(() => ({ name: "", up: false, bonked: false, wrong: false }));
      labels.forEach((name, idx) => {
        const spot = spots[idx];
        initial[spot] = { name, up: false, bonked: false, wrong: false };
      });
      setHoles(initial);

      const baseShowMs =
        lv.minShowMs && lv.goal > 1
          ? Math.round(
              lv.showMs -
                (lv.showMs - lv.minShowMs) * Math.min(1, caughtRef.current / (lv.goal - 1))
            )
          : lv.showMs;
      const practice = practiceRef.current;
      const showMs = practice ? Math.max(baseShowMs * 2.2, baseShowMs + 2600) : baseShowMs;
      const staggerMs = showMs < 1350 ? 28 : 55;

      labels.forEach((name, idx) => {
        const spot = spots[idx];
        schedule(() => {
          if (!runningRef.current) return;
          setHoles((prev) =>
            prev.map((h, i) => (i === spot && h.name === name ? { ...h, up: true } : h))
          );
        }, staggerMs * idx);
      });

      setMsg(
        lv.labelMode === "en"
          ? "악보를 보고 같은 영문 음이름(C~B) 두더지를 잡아요!"
          : "악보를 보고 같은 계이름 두더지를 잡아요!"
      );

      schedule(() => {
        if (!runningRef.current || lockedRef.current) return;
        setRevealName(targetLabel);
        setHoles(EMPTY_HOLES);
        if (practice) {
          // 연습 모드: 시간 초과를 '틀림'으로 기록하지 않고 콤보도 그대로 둔다
          setMsg(`방금 음은 '${targetLabel}'였어요. 천천히 다시 찾아볼까요?`);
          schedule(() => spawnMoles(lvNum), 900);
        } else {
          onNoteResult?.(makeStaffNoteKey(note), false);
          comboRef.current = 0;
          setCombo(0);
          setMsg(`두더지가 숨었어요! 방금 음은 '${targetLabel}'였어요.`);
          schedule(() => spawnMoles(lvNum), 760);
        }
      }, showMs);
    },
    [pickTarget, schedule, onNoteResult]
  );

  const selectLevel = useCallback(
    (n: number) => {
      stopGame();
      levelRef.current = n;
      setLevelNum(n);
      setStagePage(Math.floor((n - 1) / 10) as 0 | 1 | 2);
      scoreRef.current = 0;
      caughtRef.current = 0;
      comboRef.current = 0;
      lastNameRef.current = null;
      setScore(0);
      setCaught(0);
      setCombo(0);
      setShowNextBtn(false);
      pickTarget(n);
      const lv = MOLE_LEVELS[n - 1];
      setMsg(`레벨 ${n} · ${lv.desc} · ${lv.goal}마리 잡으면 성공!`);
    },
    [pickTarget, stopGame]
  );

  const handleStartToggle = () => {
    soundEngine.ensureAudio();
    if (runningRef.current) {
      stopGame("잠깐 쉬어요. 준비되면 다시 시작해요!");
      return;
    }
    scoreRef.current = 0;
    caughtRef.current = 0;
    comboRef.current = 0;
    lastNameRef.current = null;
    setScore(0);
    setCaught(0);
    setCombo(0);
    setShowNextBtn(false);
    runningRef.current = true;
    setRunning(true);
    spawnMoles(levelRef.current);
    skyRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleTapMole = (idx: number, el: HTMLButtonElement | null) => {
    soundEngine.ensureAudio();
    const hole = holes[idx];
    if (!runningRef.current || lockedRef.current || !hole.up) return;

    const currentTarget = targetRef.current;
    const lv = MOLE_LEVELS[levelRef.current - 1];
    const targetLabel = getNoteLabel(currentTarget, lv);

    if (hole.name === targetLabel) {
      lockedRef.current = true;
      clearAllTimers();
      setHoles((prev) => prev.map((h, i) => (i === idx ? { ...h, bonked: true } : h)));
      setRevealName(targetLabel);

      const nextCombo = comboRef.current + 1;
      const nextCaught = caughtRef.current + 1;
      const nextScore = scoreRef.current + 100 + (nextCombo - 1) * 10;

      comboRef.current = nextCombo;
      caughtRef.current = nextCaught;
      scoreRef.current = nextScore;
      setCombo(nextCombo);
      setCaught(nextCaught);
      setScore(nextScore);

      soundEngine.playMidi(currentTarget.midi, 0, 1.25, 0.52);
      onNoteResult?.(makeStaffNoteKey(currentTarget), true);
      onBurst(el);

      if (nextCaught >= lv.goal) {
        runningRef.current = false;
        setRunning(false);
        onAddStars(3);
        onRecordClear(lv.level, nextScore);
        onQuestEvent?.("mole_clear");
        soundEngine.playFanfare();
        if (lv.level < MOLE_LEVELS.length) {
          setShowNextBtn(true);
          setMsg(`레벨 ${lv.level} 성공! 별 3개를 받았어요 ★`);
        } else {
          setShowNextBtn(false);
          setMsg("레벨 30 신화 그랜드 마스터 정복! 🌌👑★★★");
        }
        schedule(() => setHoles(EMPTY_HOLES), 900);
      } else {
        setMsg(CATCH_PRAISES[nextCaught % CATCH_PRAISES.length]);
        schedule(() => {
          setHoles(EMPTY_HOLES);
          spawnMoles(levelRef.current);
        }, 680);
      }
    } else if (practiceRef.current) {
      // 연습 모드: 점수·콤보·오답 기록 없이 다시 볼 기회를 준다
      soundEngine.playWrong();
      setHoles((prev) => prev.map((h, i) => (i === idx ? { ...h, wrong: true } : h)));
      setMsg(`앗, 그건 '${hole.name}'예요. 악보의 '${targetLabel}'를 천천히 찾아봐요.`);
      schedule(() => {
        setHoles((prev) =>
          prev.map((h, i) =>
            i === idx && h.wrong ? { ...h, wrong: false } : h
          )
        );
      }, 520);
    } else {
      comboRef.current = 0;
      const nextScore = Math.max(0, scoreRef.current - 20);
      scoreRef.current = nextScore;
      setCombo(0);
      setScore(nextScore);
      soundEngine.playWrong();
      onNoteResult?.(makeStaffNoteKey(currentTarget), false);
      setHoles((prev) => prev.map((h, i) => (i === idx ? { ...h, wrong: true } : h)));
      setMsg(`앗, 그건 '${hole.name}'예요. 악보의 '${targetLabel}' 자리를 봐요!`);
      schedule(() => {
        setHoles((prev) =>
          prev.map((h, i) => (i === idx ? { name: "", up: false, bonked: false, wrong: false } : h))
        );
      }, 380);
    }
  };

  const lv = MOLE_LEVELS[levelNum - 1];
  const pct = Math.min(100, Math.round((caught / lv.goal) * 100));

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>두더지 계이름 잡기</h2>
          <p className="lead" style={{ margin: 0 }}>
            높은음·낮은음·극한 덧줄·10종 ♯/♭ 임시표·영문 음이름(C~B)까지 도전하는 <b>30단계</b>!
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className={`ghost-btn${practiceMode ? " active-pill" : ""}`}
            aria-pressed={practiceMode}
            onClick={() => {
              soundEngine.ensureAudio();
              onTogglePractice();
            }}
          >
            {practiceMode ? "🌱 연습 모드 켜짐" : "🌱 연습 모드"}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              soundEngine.ensureAudio();
              bgmPlayer.duck(0.9);
              soundEngine.playMidi(target.midi, 0, 1.3, 0.52);
            }}
          >
            🔊 소리 힌트
          </button>
          <button type="button" className="big-btn" onClick={handleStartToggle}>
            {running ? "■ 그만하기" : "▶ 시작하기"}
          </button>
        </div>
      </div>

      {practiceMode && (
        <p className="msg" style={{ marginTop: 0 }}>
          🌱 연습 모드: 두더지가 훨씬 오래 머물고, 틀려도 점수가 줄지 않아요. 천천히 찾아보세요!
        </p>
      )}

      <div className="stage-page-tabs" role="tablist" aria-label="레벨 구간 고르기">
        {[
          { page: 0 as const, label: "1~10 기초·낮은음", mythic: false },
          { page: 1 as const, label: "11~20 임시표·마스터", mythic: false },
          { page: 2 as const, label: "21~30 🌌 신화·극한", mythic: true }
        ].map((p) => {
          const clearedCnt = MOLE_LEVELS.slice(p.page * 10, p.page * 10 + 10).filter(
            (item) => Boolean(clearedMap[item.level])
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

      <div className="level-grid" role="group" aria-label="레벨 고르기">
        {MOLE_LEVELS.slice(stagePage * 10, stagePage * 10 + 10).map((item) => {
          const cleared = Boolean(clearedMap[item.level]);
          return (
            <button
              key={item.level}
              type="button"
              className={`level-btn${item.tier ? ` tier-${item.tier}` : ""}${levelNum === item.level ? " active" : ""}${cleared ? " cleared" : ""}`}
              aria-label={`레벨 ${item.level} ${item.desc}`}
              onClick={() => selectLevel(item.level)}
            >
              <span className="lv">{item.level}</span>
              <span className="lvsub">{cleared ? "★ 성공" : item.badge}</span>
            </button>
          );
        })}
      </div>

      <div className="mole-sky" ref={skyRef}>
        <div className="mole-hud">
          <span className="score-chip">
            점수<b>{score}</b>
          </span>
          <div className="goal-wrap">
            <div className="goal-label">
              레벨 {levelNum} 목표 {caught} / {lv.goal}
            </div>
            <div className="goal-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>
          <span className="score-chip">
            연속<b>{combo}</b>
          </span>
        </div>

        <StaffCard
          note={target}
          askText={
            lv.labelMode === "en"
              ? "이 음의 영문 음이름(C~B)을 잡아라!"
              : "이 음의 계이름을 잡아라!"
          }
          revealName={revealName}
        />

        <div className="field">
          {holes.map((hole, idx) => (
            <button
              key={idx}
              type="button"
              className={[
                "hole",
                hole.up ? "up" : "",
                hole.bonked ? "bonked" : "",
                hole.wrong ? "wrong" : ""
              ]
                .filter(Boolean)
                .join(" ")}
              aria-label={hole.up ? `${hole.name} 두더지` : "두더지 구멍"}
              onPointerDown={(e) => {
                e.preventDefault();
                handleTapMole(idx, e.currentTarget);
              }}
            >
              <span className="mole">
                <span className={`sign${hole.name.length > 1 ? " wide" : ""}`}>{hole.name}</span>
                <span className="mole-head">
                  <span className="mole-face">
                    <span className="eye l" />
                    <span className="eye r" />
                    <span className="nose" />
                    <span className="tooth" />
                  </span>
                </span>
                <span className="mole-paws">
                  <i />
                  <i />
                </span>
              </span>
              <span className="mound" />
            </button>
          ))}
        </div>
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>

      {showNextBtn && levelNum < MOLE_LEVELS.length && (
        <div className="row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => selectLevel(levelNum + 1)}
          >
            레벨 {levelNum + 1}로 ▶
          </button>
        </div>
      )}
    </div>
  );
}
