import { useEffect, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine";
import { StaffCard, SymbolSvg } from "./MusicNotation";
import { computeEarAbility } from "../data/earTraining";
import {
  getDailyQuests,
  getMasteryStatus,
  getRankInfo,
  getTodayKey,
  MUSIC_BADGES,
  STAFF_KNOWLEDGE_ITEMS,
  type StaffKnowledgeItem
} from "../data/learningMeta";
import { NOTE_NAMES, NOTE_SYMBOLS } from "../data/musicTheory";
import type { AppProgress, GameMode, MasteryEntry, NoteSymbolId, NoteSymbolMeta } from "../types/music";

export type GrowthTab = "missions" | "review" | "codex" | "badges";

interface GrowthHubModalProps {
  open: boolean;
  initialTab: GrowthTab;
  progress: AppProgress;
  onClose: () => void;
  onNavigateMode: (mode: GameMode) => void;
  onClaimQuest: (questId: string, reward: number) => void;
  onNoteResult: (noteKey: string, correct: boolean) => void;
  onSymbolResult: (id: NoteSymbolId, correct: boolean) => void;
  onQuestEvent: (questId: string) => void;
  onAddStars: (stars: number) => void;
}

type ReviewQuestion =
  | {
      kind: "staff";
      item: StaffKnowledgeItem;
      prompt: string;
      answer: string;
      choices: string[];
      tip: string;
    }
  | {
      kind: "symbol";
      item: NoteSymbolMeta;
      prompt: string;
      answer: string;
      choices: string[];
      tip: string;
    };

function weaknessScore(entry?: MasteryEntry): number {
  if (!entry || entry.correct + entry.wrong === 0) return 0.5; // unseen gets gentle priority
  const total = entry.correct + entry.wrong;
  const acc = entry.correct / total;
  return (1 - acc) * 3 + (entry.wrong - entry.correct * 0.35);
}

function buildSmartReviewQuestions(progress: AppProgress): ReviewQuestion[] {
  const rankedNotes = [...STAFF_KNOWLEDGE_ITEMS].sort(
    (a, b) => weaknessScore(progress.mastery.notes[b.key]) - weaknessScore(progress.mastery.notes[a.key])
  );
  const rankedSymbols = [...NOTE_SYMBOLS].sort(
    (a, b) => weaknessScore(progress.mastery.symbols[b.id]) - weaknessScore(progress.mastery.symbols[a.id])
  );

  const selectedNotes = rankedNotes.slice(0, 3);
  const selectedSymbols = rankedSymbols.slice(0, 2);
  const questions: ReviewQuestion[] = [];

  for (const nItem of selectedNotes) {
    const others = NOTE_NAMES.filter((name) => name !== nItem.note.name)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    questions.push({
      kind: "staff",
      item: nItem,
      prompt: `${nItem.note.clef === "treble" ? "높은음자리표" : "낮은음자리표"}의 이 음은 무엇일까요?`,
      answer: nItem.note.name,
      choices: [nItem.note.name, ...others].sort(() => Math.random() - 0.5),
      tip: `${nItem.label} — ${nItem.tip}`
    });
  }

  for (let i = 0; i < selectedSymbols.length; i++) {
    const sItem = selectedSymbols[i];
    const askBeat = i % 2 === 1;
    if (askBeat) {
      const beatPool = [
        "4박",
        "3박",
        "2박",
        "1½박",
        "1박",
        "½박",
        "¼박",
        "4박 쉬기",
        "2박 쉬기",
        "1박 쉬기",
        "½박 쉬기",
        "¼박 쉬기"
      ].filter((b) => b !== sItem.beatLabel && (sItem.kind === "rest") === b.includes("쉬기"));
      const others = beatPool.sort(() => Math.random() - 0.5).slice(0, 3);
      questions.push({
        kind: "symbol",
        item: sItem,
        prompt: `'${sItem.name}'은(는) 몇 박일까요?`,
        answer: sItem.beatLabel,
        choices: [sItem.beatLabel, ...others].sort(() => Math.random() - 0.5),
        tip: `${sItem.name} — ${sItem.tip}`
      });
    } else {
      const sameKind = NOTE_SYMBOLS.filter((s) => s.kind === sItem.kind && s.id !== sItem.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((s) => s.name);
      questions.push({
        kind: "symbol",
        item: sItem,
        prompt: `이 ${sItem.kind === "note" ? "음표" : "쉼표"}의 이름은 무엇일까요?`,
        answer: sItem.name,
        choices: [sItem.name, ...sameKind].sort(() => Math.random() - 0.5),
        tip: `${sItem.name} — ${sItem.tip}`
      });
    }
  }

  return questions.sort(() => Math.random() - 0.5);
}

export function GrowthHubModal({
  open,
  initialTab,
  progress,
  onClose,
  onNavigateMode,
  onClaimQuest,
  onNoteResult,
  onSymbolResult,
  onQuestEvent,
  onAddStars
}: GrowthHubModalProps) {
  const [tab, setTab] = useState<GrowthTab>(initialTab);

  // Smart Review state
  const [reviewQs, setReviewQs] = useState<ReviewQuestion[]>(() => buildSmartReviewQuestions(progress));
  const [revIdx, setRevIdx] = useState(0);
  const [revCorrect, setRevCorrect] = useState(0);
  const [revPicked, setRevPicked] = useState<string | null>(null);
  const [revDone, setRevDone] = useState(false);

  // Codex selected knowledge card
  const [selectedStaff, setSelectedStaff] = useState<StaffKnowledgeItem | null>(STAFF_KNOWLEDGE_ITEMS[0]);
  const [selectedSym, setSelectedSym] = useState<NoteSymbolMeta | null>(null);
  const reviewTimerRef = useRef<number | null>(null);

  const clearReviewTimer = () => {
    if (reviewTimerRef.current !== null) {
      window.clearTimeout(reviewTimerRef.current);
      reviewTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearReviewTimer();
    };
  }, []);

  useEffect(() => {
    clearReviewTimer();
    if (open) {
      setTab(initialTab);
      if (initialTab === "review") {
        setReviewQs(buildSmartReviewQuestions(progress));
        setRevIdx(0);
        setRevCorrect(0);
        setRevPicked(null);
        setRevDone(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, open]);

  if (!open) return null;

  const today = getTodayKey();
  const quests = getDailyQuests(today);
  const dailyCounts = progress.daily.date === today ? progress.daily.counts : {};
  const dailyClaimed = progress.daily.date === today ? progress.daily.claimed : {};
  const rank = getRankInfo(progress.totalStars);
  const earAbility = computeEarAbility(progress.earSkill);

  const startNewReview = () => {
    clearReviewTimer();
    soundEngine.ensureAudio();
    setReviewQs(buildSmartReviewQuestions(progress));
    setRevIdx(0);
    setRevCorrect(0);
    setRevPicked(null);
    setRevDone(false);
  };

  const handleReviewPick = (choice: string) => {
    if (revPicked !== null || revDone) return;
    clearReviewTimer();
    soundEngine.ensureAudio();
    const q = reviewQs[revIdx];
    const ok = choice === q.answer;
    setRevPicked(choice);

    if (q.kind === "staff") {
      onNoteResult(q.item.key, ok);
      if (ok) soundEngine.playMidi(q.item.note.midi, 0, 0.85, 0.45);
      else soundEngine.playWrong();
    } else {
      onSymbolResult(q.item.id, ok);
      if (ok) soundEngine.playTone(q.item.freq, 0, 0.65, 0.4);
      else soundEngine.playWrong();
    }

    const nextCorrect = revCorrect + (ok ? 1 : 0);
    if (ok) setRevCorrect(nextCorrect);

    reviewTimerRef.current = window.setTimeout(() => {
      reviewTimerRef.current = null;
      if (revIdx + 1 >= reviewQs.length) {
        setRevDone(true);
        onAddStars(2);
        onQuestEvent("review_done");
        soundEngine.playFanfare();
      } else {
        setRevIdx((p) => p + 1);
        setRevPicked(null);
      }
    }, 1150);
  };

  const currentRev = reviewQs[revIdx];
  const trebleItems = STAFF_KNOWLEDGE_ITEMS.filter((i) => i.note.clef === "treble");
  const bassItems = STAFF_KNOWLEDGE_ITEMS.filter((i) => i.note.clef === "bass");
  const unlockedSet = new Set(progress.unlockedBadges);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="growth-hub-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card growth-modal">
        <div className="row spread">
          <h2 id="growth-hub-title" style={{ margin: 0 }}>
            {rank.current.emoji} 음악 성장 수첩
          </h2>
          <button type="button" className="ghost-btn" onClick={onClose} aria-label="닫기">
            닫기 ✕
          </button>
        </div>

        <div className="hub-tabs" role="tablist" aria-label="성장 수첩 메뉴">
          {[
            { id: "missions" as GrowthTab, label: "🎯 오늘의 미션" },
            { id: "review" as GrowthTab, label: "🧠 약점 복습" },
            { id: "codex" as GrowthTab, label: "📚 지식 도감" },
            { id: "badges" as GrowthTab, label: `🏅 배지 (${unlockedSet.size}/${MUSIC_BADGES.length})` }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`hub-tab${tab === item.id ? " active" : ""}`}
              onClick={() => {
                clearReviewTimer();
                if (item.id === "review") startNewReview();
                setTab(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "missions" && (
          <div className="hub-body">
            <div className="mascot-hero">
              <div className="mascot-avatar" aria-hidden="true">
                {rank.current.emoji}
              </div>
              <div className="mascot-info">
                <div className="row spread">
                  <strong>
                    Lv.{rank.current.level} {rank.current.title}
                  </strong>
                  <span className="streak-pill">
                    🔥 {progress.streak.current}일 연속 (최고 {progress.streak.best}일)
                  </span>
                </div>
                <p>{rank.current.message}</p>
                <div className="xp-bar">
                  <i style={{ width: `${rank.pctToNext}%` }} />
                </div>
                <small>
                  {rank.next
                    ? `다음 단계 '${rank.next.emoji} ${rank.next.title}'까지 별 ${rank.starsNeeded}개 남았어요!`
                    : "최고 등급 '피아노 마에스트로'를 달성했어요! ★"}
                </small>
              </div>
            </div>

            <h3 className="hub-subtitle">🎧 청음 능력치</h3>
            <div className="hub-ear-card">
              <div className="row spread">
                <strong>
                  {earAbility.grade.emoji} {earAbility.grade.label} · 종합 {earAbility.overall}점
                </strong>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => {
                    onNavigateMode("ear");
                    onClose();
                  }}
                >
                  청음 연습 ▶
                </button>
              </div>
              <div className="ear-bars">
                {earAbility.sections.map((sec) => (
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
              <small>
                도달: 단음 {earAbility.reach.melody} · 화음 {earAbility.reach.harmony}
              </small>
            </div>

            <h3 className="hub-subtitle">오늘의 음악 미션 (매일 새로워져요!)</h3>
            <div className="quest-list">
              {quests.map((q) => {
                const count = dailyCounts[q.id] ?? 0;
                const done = count >= q.target;
                const claimed = Boolean(dailyClaimed[q.id]);
                return (
                  <div key={q.id} className={`quest-row${done ? " done" : ""}`}>
                    <div>
                      <strong>{q.title}</strong>
                      <small>
                        보상: ★ +{q.reward} · 진행 {Math.min(count, q.target)} / {q.target}
                      </small>
                    </div>
                    {claimed ? (
                      <span className="quest-done-tag">✓ 받음</span>
                    ) : done ? (
                      <button
                        type="button"
                        className="quest-claim-btn"
                        onClick={() => {
                          soundEngine.ensureAudio();
                          soundEngine.playFanfare();
                          onClaimQuest(q.id, q.reward);
                        }}
                      >
                        ★ +{q.reward} 받기!
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ghost-btn"
                        onClick={() => {
                          if (q.isReview) {
                            startNewReview();
                            setTab("review");
                          } else {
                            onNavigateMode(q.mode);
                            onClose();
                          }
                        }}
                      >
                        바로 가기 ▶
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "review" && (
          <div className="hub-body">
            <div className="row spread">
              <span className="pill">
                약점 집중 복습 <b>{Math.min(revIdx + 1, reviewQs.length)}</b> / {reviewQs.length}
              </span>
              <span className="pill">
                맞힌 개수 <b>{revCorrect}</b>
              </span>
            </div>

            {revDone ? (
              <div className="quiz-done" style={{ marginTop: 14 }}>
                <h3>복습 완료! ★ +2개 획득!</h3>
                <p>
                  {reviewQs.length}문제 중 {revCorrect}문제를 맞혔어요. 자주 틀리던 음표가 머리에 쏙 들어왔어요!
                </p>
                <button type="button" className="big-btn blue" onClick={startNewReview}>
                  ↻ 다른 약점 문제 더 풀기
                </button>
              </div>
            ) : (
              <div className="review-card">
                <p className="quiz-q">{currentRev.prompt}</p>

                {currentRev.kind === "staff" ? (
                  <div>
                    <StaffCard
                      note={currentRev.item.note}
                      compact
                      revealName={revPicked !== null ? currentRev.answer : null}
                    />
                    <div style={{ textAlign: "center", marginTop: 8 }}>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => {
                          soundEngine.ensureAudio();
                          soundEngine.playMidi(currentRev.item.note.midi, 0, 1.1, 0.5);
                        }}
                      >
                        🔊 음 소리 듣기
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="quiz-symbols">
                    <div
                      className="quiz-sym-card"
                      style={{ borderColor: currentRev.item.color, color: currentRev.item.color }}
                    >
                      <SymbolSvg id={currentRev.item.id} />
                    </div>
                  </div>
                )}

                <div className="quiz-choices" style={{ marginTop: 14 }}>
                  {currentRev.choices.map((ch) => {
                    const isPicked = revPicked === ch;
                    const isCorrect = ch === currentRev.answer;
                    const cls =
                      revPicked === null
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
                        disabled={revPicked !== null}
                        onClick={() => handleReviewPick(ch)}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>

                {revPicked !== null && (
                  <p className="review-tip">
                    💡 {revPicked === currentRev.answer ? "정답! " : "기억 팁: "}
                    {currentRev.tip}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {tab === "codex" && (
          <div className="hub-body">
            <p className="lead" style={{ margin: "4px 0 10px" }}>
              각 카드를 누르면 소리와 기억 팁을 볼 수 있어요! 많이 맞힐수록 <b>마스터 ⭐</b>로 바뀝니다.
            </p>

            {(selectedStaff || selectedSym) && (
              <div className="codex-preview">
                {selectedStaff ? (
                  <>
                    <StaffCard
                      note={selectedStaff.note}
                      compact
                      revealName={selectedStaff.note.name}
                    />
                    <div className="codex-preview-text">
                      <strong>
                        {selectedStaff.note.clef === "treble" ? "높은음자리표" : "낮은음자리표"} ·{" "}
                        {selectedStaff.label}
                      </strong>
                      <p>{selectedStaff.tip}</p>
                    </div>
                  </>
                ) : selectedSym ? (
                  <>
                    <div
                      className="quiz-sym-card"
                      style={{ borderColor: selectedSym.color, color: selectedSym.color }}
                    >
                      <SymbolSvg id={selectedSym.id} />
                    </div>
                    <div className="codex-preview-text">
                      <strong>
                        {selectedSym.name} ({selectedSym.beatLabel})
                      </strong>
                      <p>{selectedSym.tip}</p>
                    </div>
                  </>
                ) : null}
              </div>
            )}

            <h3 className="hub-subtitle">높은음자리표 계이름</h3>
            <div className="mastery-grid">
              {trebleItems.map((item) => {
                const st = getMasteryStatus(progress.mastery.notes[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`mastery-card ${st.status}${selectedStaff?.key === item.key ? " picked" : ""}`}
                    onClick={() => {
                      soundEngine.ensureAudio();
                      soundEngine.playMidi(item.note.midi, 0, 1.0, 0.48);
                      setSelectedSym(null);
                      setSelectedStaff(item);
                    }}
                  >
                    <strong>{item.label}</strong>
                    <small>{st.pct !== null ? `${st.label} (${st.pct}%)` : st.label}</small>
                  </button>
                );
              })}
            </div>

            <h3 className="hub-subtitle">낮은음자리표 계이름</h3>
            <div className="mastery-grid">
              {bassItems.map((item) => {
                const st = getMasteryStatus(progress.mastery.notes[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`mastery-card ${st.status}${selectedStaff?.key === item.key ? " picked" : ""}`}
                    onClick={() => {
                      soundEngine.ensureAudio();
                      soundEngine.playMidi(item.note.midi, 0, 1.0, 0.48);
                      setSelectedSym(null);
                      setSelectedStaff(item);
                    }}
                  >
                    <strong>{item.label}</strong>
                    <small>{st.pct !== null ? `${st.label} (${st.pct}%)` : st.label}</small>
                  </button>
                );
              })}
            </div>

            <h3 className="hub-subtitle">음표 &amp; 쉼표 도감</h3>
            <div className="mastery-grid">
              {NOTE_SYMBOLS.map((sym) => {
                const st = getMasteryStatus(progress.mastery.symbols[sym.id]);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    className={`mastery-card ${st.status}${selectedSym?.id === sym.id ? " picked" : ""}`}
                    onClick={() => {
                      soundEngine.ensureAudio();
                      soundEngine.playTone(sym.freq, 0, 0.6, 0.35);
                      setSelectedStaff(null);
                      setSelectedSym(sym);
                    }}
                  >
                    <strong>{sym.name}</strong>
                    <small>{st.pct !== null ? `${st.label} (${st.pct}%)` : `${sym.beatLabel}`}</small>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "badges" && (
          <div className="hub-body">
            <p className="lead" style={{ margin: "4px 0 12px" }}>
              놀이를 즐기면서 {MUSIC_BADGES.length}개의 음악 스티커 배지를 모두 모아보세요!
            </p>
            <div className="badge-grid">
              {MUSIC_BADGES.map((b) => {
                const unlocked = unlockedSet.has(b.id);
                return (
                  <div key={b.id} className={`badge-card${unlocked ? " unlocked" : " locked"}`}>
                    <div className="badge-emoji" aria-hidden="true">
                      {unlocked ? b.emoji : "🔒"}
                    </div>
                    <strong>{b.title}</strong>
                    <small>{b.desc}</small>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
